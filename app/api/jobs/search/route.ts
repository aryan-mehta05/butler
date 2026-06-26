import { bearerFromRequest, verifyUser } from "@/lib/insforge-server";
import {
  detectCountry,
  searchJobs,
  type AdzunaSort,
} from "@/lib/adzuna";

export const runtime = "nodejs";

// ── POST /api/jobs/search — ephemeral job discovery (feature 10b) ─────────────
// The job board's read path. AUTHENTICATED but cheap: it calls Adzuna and returns
// a page of results + the total count. NO GPT, NO DB writes — results are
// ephemeral (persistence happens on-action in /api/agent/match). Auth-gated so
// it's not an anonymous surface; bounded by input caps + Adzuna's own quota.
// (GPT cost — the real $ surface — is rate-limited on the match route instead.)

const MAX_BODY_BYTES = 16 * 1024;
const PER_PAGE = 20;
const MAX_PAGE = 50; // Adzuna practical paging ceiling for this UI

const SORTS = new Set<AdzunaSort>(["relevance", "date", "salary"]);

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
  const {
    jobTitle,
    location,
    page,
    maxDaysOld,
    sortBy,
  } = body as {
    jobTitle?: unknown;
    location?: unknown;
    page?: unknown;
    maxDaysOld?: unknown;
    sortBy?: unknown;
  };

  if (typeof jobTitle !== "string" || !jobTitle.trim()) {
    return bad("Enter a job title to search for.", 400);
  }
  const loc = typeof location === "string" ? location : "";
  const safePage =
    typeof page === "number" && Number.isFinite(page)
      ? Math.min(MAX_PAGE, Math.max(1, Math.floor(page)))
      : 1;
  const days =
    typeof maxDaysOld === "number" && maxDaysOld > 0
      ? Math.floor(maxDaysOld)
      : undefined;
  const sort = SORTS.has(sortBy as AdzunaSort)
    ? (sortBy as AdzunaSort)
    : undefined;

  try {
    const { jobs, count } = await searchJobs({
      jobTitle: jobTitle.trim(),
      location: loc,
      country: detectCountry(loc),
      page: safePage,
      resultsPerPage: PER_PAGE,
      maxDaysOld: days,
      sortBy: sort,
    });

    return Response.json(
      { data: { jobs, count, page: safePage, perPage: PER_PAGE }, error: null },
      { status: 200 },
    );
  } catch (err: unknown) {
    console.error("[api/jobs/search]", err);
    return bad("Could not fetch jobs right now. Please try again.", 502);
  }
}
