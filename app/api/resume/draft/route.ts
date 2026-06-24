import { draftResume } from "@/lib/resume-drafter";
import type { ProfileFormState } from "@/types";

// GPT-4o runs in the Node runtime (consistent with the rest of resume/*).
export const runtime = "nodejs";

// Hard input ceiling so this (client-session: unauthenticated) endpoint has a
// bounded cost per call. Like the extract route, the data is safe — it only
// processes the caller's own profile — but the OpenAI call is a cost surface,
// so we cap payload size here. Route auth waits on the Phase-3 server-cookie
// migration (see architecture.md), which the agent routes need too.
const MAX_BODY_BYTES = 100 * 1024;

function bad(error: string, status: number): Response {
  return Response.json({ data: null, error }, { status });
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return bad("That profile is too large to process.", 413);
    }
    body = JSON.parse(raw);
  } catch {
    return bad("Invalid request.", 400);
  }

  if (!body || typeof body !== "object") {
    return bad("Invalid request.", 400);
  }
  const { profile, rewrite } = body as {
    profile?: unknown;
    rewrite?: unknown;
  };

  // Minimal structural check — the entry sections must be arrays for the
  // serializer/merge to iterate them safely.
  if (
    !profile ||
    typeof profile !== "object" ||
    !Array.isArray((profile as ProfileFormState).workExperience) ||
    !Array.isArray((profile as ProfileFormState).education) ||
    !Array.isArray((profile as ProfileFormState).projects) ||
    !Array.isArray((profile as ProfileFormState).leadership) ||
    !Array.isArray((profile as ProfileFormState).skills)
  ) {
    return bad("No profile data was provided.", 400);
  }

  const result = await draftResume(profile as ProfileFormState, {
    rewrite: rewrite === true,
  });

  if (result.error) {
    // 422: request was well-formed but the model couldn't produce a draft.
    return Response.json(result, { status: 422 });
  }
  return Response.json(result, { status: 200 });
}
