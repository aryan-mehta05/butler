import { extractProfileFromPdf } from "@/lib/resume-extractor";

// pdf-parse (via pdfjs-dist) needs the Node runtime — it is not edge-safe.
export const runtime = "nodejs";

// Hard input ceilings so this (client-session: unauthenticated) endpoint has a
// fixed cost per call. The data is safe — the route only processes bytes the
// caller already holds (their own resume, fetched client-side under RLS) and
// reads no stored data — but the open AI call is a cost/abuse surface, so we
// cap content type and size here. Proper route auth waits on the Phase-3
// server-cookie migration (see architecture.md), which the agent routes need too.
const MAX_BYTES = 5 * 1024 * 1024;

function bad(error: string, status: number): Response {
  return Response.json({ data: null, error }, { status });
}

export async function POST(request: Request): Promise<Response> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return bad("Invalid request.", 400);
  }

  const file = form.get("resume");
  if (!(file instanceof File)) {
    return bad("No resume file was provided.", 400);
  }
  if (file.type !== "application/pdf") {
    return bad("Please upload a PDF file.", 400);
  }
  if (file.size === 0) {
    return bad("That file is empty. Please try a different file.", 400);
  }
  if (file.size > MAX_BYTES) {
    return bad("That file is over 5MB. Please choose a smaller PDF.", 413);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const result = await extractProfileFromPdf(buffer);

  if (result.error) {
    // 422: the request was well-formed but the PDF/text couldn't be used.
    return Response.json(result, { status: 422 });
  }
  return Response.json(result, { status: 200 });
}
