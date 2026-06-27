import { bearerFromRequest, verifyUser } from "@/lib/insforge-server";
import { detectCountry, searchJobsPool } from "@/lib/adzuna";

export const runtime = "nodejs";

// ── POST /api/jobs/search — ephemeral job discovery (feature 10b / 11c) ───────
// The job board's read path. AUTHENTICATED but cheap: it fetches a POOL of jobs
// from Adzuna using ONLY the job title(s) + location, and returns it. NO GPT, NO
// DB writes — results are ephemeral (persistence happens on-action in
// /api/agent/match). Auth-gated so it's not an anonymous surface; bounded by the
// pool's call budget + Adzuna's own quota. (GPT cost — the real $ surface — is
// rate-limited on the match route instead.)
//
// FILTER MODEL (11c): the Adzuna URL carries only title + location. Every
// user-facing filter/sort is applied CLIENT-SIDE over the returned pool.

const MAX_BODY_BYTES = 16 * 1024;
const MAX_TITLES = 3;

function bad(error: string, status: number): Response {
  return Response.json({ data: null, error }, { status });
}

export async function POST(request: Request): Promise<Response> {
  const token = bearerFromRequest(request);
  if (!token) return bad("You must be signed in to search for jobs.", 401);

  const user = await verifyUser(token);
  if (!user) return bad("Your session has expired. Please sign in again.", 401);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return bad("That request is too large.", 413);
    body = JSON.parse(raw);
  } catch {
    return bad("Invalid request.", 400);
  }

  if (!body || typeof body !== "object") return bad("Invalid request.", 400);
  const { titles, jobTitle, location } = body as {
    titles?: unknown;
    jobTitle?: unknown;
    location?: unknown;
  };

  // Accept either a `titles` array (multi-role initial load) or a single
  // `jobTitle` string (manual search). Normalize to a trimmed, capped list.
  const rawTitles: unknown[] = Array.isArray(titles)
    ? titles
    : typeof jobTitle === "string"
      ? [jobTitle]
      : [];
  const cleanTitles = rawTitles
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, MAX_TITLES);

  if (cleanTitles.length === 0) {
    return bad("Enter a job title to search for.", 400);
  }
  const loc = typeof location === "string" ? location : "";

  try {
    const { jobs, count } = await searchJobsPool(
      cleanTitles,
      loc,
      detectCountry(loc),
    );

    return Response.json({ data: { jobs, count }, error: null }, { status: 200 });
  } catch (err: unknown) {
    console.error("[api/jobs/search]", err);
    return bad("Could not fetch jobs right now. Please try again.", 502);
  }
}
