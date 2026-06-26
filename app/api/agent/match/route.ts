import {
  bearerFromRequest,
  createInsforgeServer,
  verifyUser,
} from "@/lib/insforge-server";
import { scoreJobs } from "@/lib/job-matcher";
import { trackJobFound } from "@/lib/posthog-server";
import type { DiscoveredJob } from "@/lib/adzuna";
import type { ProfileFormState } from "@/types";

export const runtime = "nodejs";

// ── POST /api/agent/match — opt-in scoring + persist-on-action (feature 10b) ──
// The job board's WRITE path and the GPT cost surface. AUTHENTICATED + rate-
// limited. Takes a set of discovered (ephemeral) jobs + the profile, scores them
// in ONE batched GPT-4o call, and UPSERTS just those jobs into `jobs` (keyed by
// (user_id, adzuna_id) so re-matching never duplicates). Returns the persisted
// scored rows so the client can merge scores into the board.
//
// This is the only place GPT runs for Find Jobs, so the hourly rate limit lives
// here (discovery is cheap + unmetered). The same endpoint backs the future
// select-&-bulk-match (#7) — it already accepts an arbitrary subset of jobs.

const MAX_BODY_BYTES = 200 * 1024;
const MAX_MATCH_JOBS = 20; // one batched GPT call
const MAX_MATCHES_PER_HOUR = 15;
const RATE_WINDOW_MS = 60 * 60 * 1000;

function bad(error: string, status: number): Response {
  return Response.json({ data: null, error }, { status });
}

export async function POST(request: Request): Promise<Response> {
  const token = bearerFromRequest(request);
  if (!token) return bad("You must be signed in to match jobs.", 401);

  const user = await verifyUser(token);
  if (!user) return bad("Your session has expired. Please sign in again.", 401);

  const db = createInsforgeServer(token);

  // Rate limit the GPT cost surface (count this user's recent runs).
  const since = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
  const { data: recent, error: recentError } = await db.database
    .from("agent_runs")
    .select("id")
    .eq("user_id", user.id)
    .gte("started_at", since);
  if (recentError) {
    console.error("[api/agent/match/rate-limit]", recentError);
    return bad("Could not match jobs right now. Please try again.", 500);
  }
  if ((recent?.length ?? 0) >= MAX_MATCHES_PER_HOUR) {
    return bad(
      "You've reached the hourly match limit. Please try again later.",
      429,
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return bad("That request is too large.", 413);
    body = JSON.parse(raw);
  } catch {
    return bad("Invalid request.", 400);
  }

  if (!body || typeof body !== "object") return bad("Invalid request.", 400);
  const { jobs, profile, context } = body as {
    jobs?: unknown;
    profile?: unknown;
    context?: unknown;
  };

  if (!Array.isArray(jobs) || jobs.length === 0) {
    return bad("No jobs to match.", 400);
  }
  if (jobs.length > MAX_MATCH_JOBS) {
    return bad(`Too many jobs to match at once (max ${MAX_MATCH_JOBS}).`, 400);
  }
  const discovered = jobs as DiscoveredJob[];
  if (discovered.some((j) => !j || typeof j.adzunaId !== "string")) {
    return bad("Invalid jobs payload.", 400);
  }

  if (
    !profile ||
    typeof profile !== "object" ||
    !Array.isArray((profile as ProfileFormState).workExperience) ||
    !Array.isArray((profile as ProfileFormState).education) ||
    !Array.isArray((profile as ProfileFormState).projects) ||
    !Array.isArray((profile as ProfileFormState).leadership) ||
    !Array.isArray((profile as ProfileFormState).skills)
  ) {
    return bad("Complete your profile before matching jobs.", 400);
  }
  const userProfile = profile as ProfileFormState;

  const ctx = (context ?? {}) as { jobTitle?: string; location?: string };

  // Open the agent run (so even a failure is recorded).
  const startedAt = new Date().toISOString();
  const { data: runRow, error: runError } = await db.database
    .from("agent_runs")
    .insert([
      {
        user_id: user.id,
        status: "running",
        job_title_searched: ctx.jobTitle?.trim() || "Resume match",
        location_searched: ctx.location?.trim() || "",
        started_at: startedAt,
      },
    ])
    .select()
    .single();

  if (runError || !runRow) {
    console.error("[api/agent/match/run-create]", runError);
    return bad("Could not start matching. Please try again.", 500);
  }
  const runId = (runRow as { id: string }).id;

  try {
    const scored = await scoreJobs(
      discovered.map((j) => ({
        title: j.title,
        company: j.company,
        location: j.location,
        description: j.aboutRole,
      })),
      userProfile,
    );

    const foundAt = new Date().toISOString();
    const rows = discovered.map((j, i) => ({
      user_id: user.id,
      run_id: runId,
      adzuna_id: j.adzunaId,
      source: "search",
      source_url: j.sourceUrl || null,
      external_apply_url: j.sourceUrl || null,
      title: j.title,
      company: j.company,
      location: j.location,
      salary: j.salary,
      job_type: j.jobType || "fulltime",
      about_role: j.aboutRole,
      posted_at: j.createdAt,
      match_score: scored[i].matchScore,
      match_reason: scored[i].matchReason,
      matched_skills: scored[i].matchedSkills,
      missing_skills: scored[i].missingSkills,
      found_at: foundAt,
    }));

    // Persist-on-action: upsert by (user_id, adzuna_id) so re-matching the same
    // job updates its score instead of creating a duplicate.
    const { data: saved, error: upsertError } = await db.database
      .from("jobs")
      .upsert(rows, { onConflict: "user_id,adzuna_id" })
      .select("id,adzuna_id,match_score,match_reason");
    if (upsertError) throw upsertError;

    await db.database
      .from("agent_runs")
      .update({
        status: "completed",
        jobs_found: rows.length,
        completed_at: new Date().toISOString(),
      })
      .eq("id", runId);

    await db.database.from("agent_logs").insert([
      {
        run_id: runId,
        user_id: user.id,
        level: "success",
        message: `Matched ${rows.length} job${rows.length === 1 ? "" : "s"} against your profile.`,
        created_at: new Date().toISOString(),
      },
    ]);

    await Promise.all(
      scored.map((s) => trackJobFound(user.id, "search", s.matchScore)),
    );

    return Response.json(
      { data: { jobs: saved ?? [] }, error: null },
      { status: 200 },
    );
  } catch (err: unknown) {
    console.error("[api/agent/match]", err);
    await db.database
      .from("agent_runs")
      .update({ status: "failed", completed_at: new Date().toISOString() })
      .eq("id", runId);
    await db.database
      .from("agent_logs")
      .insert([
        {
          run_id: runId,
          user_id: user.id,
          level: "error",
          message: "Job matching failed while scoring against the profile.",
          created_at: new Date().toISOString(),
        },
      ])
      .then(undefined, () => undefined);
    return bad("Could not match these jobs. Please try again.", 502);
  }
}
