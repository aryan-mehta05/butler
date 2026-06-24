import { DENSITIES, countPages, renderResumePdf, type Density } from "@/lib/resume-pdf";
import type { ResumeContent } from "@/types";

// @react-pdf/renderer (pdfkit/fontkit) needs the Node runtime — not edge-safe.
export const runtime = "nodejs";

// Bounded payload — this (client-session: unauthenticated) endpoint renders the
// caller's own edited resume content. Cost is mitigated by the size cap; route
// auth waits on the Phase-3 server-cookie migration (see architecture.md).
const MAX_BODY_BYTES = 200 * 1024;

function bad(error: string, status: number): Response {
  return Response.json({ error }, { status });
}

function isDensity(value: unknown): value is Density {
  return typeof value === "string" && (DENSITIES as string[]).includes(value);
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return bad("That resume is too large to render.", 413);
    }
    body = JSON.parse(raw);
  } catch {
    return bad("Invalid request.", 400);
  }

  if (!body || typeof body !== "object") {
    return bad("Invalid request.", 400);
  }
  const { content, density, autoFit } = body as {
    content?: unknown;
    density?: unknown;
    autoFit?: unknown;
  };

  // Structural check — the renderer iterates these arrays + reads header.
  if (
    !content ||
    typeof content !== "object" ||
    typeof (content as ResumeContent).header !== "object" ||
    !Array.isArray((content as ResumeContent).experience) ||
    !Array.isArray((content as ResumeContent).education) ||
    !Array.isArray((content as ResumeContent).skills)
  ) {
    return bad("No resume content was provided.", 400);
  }

  const resume = content as ResumeContent;

  try {
    let buffer: Buffer;
    let pages: number;
    let used: Density;

    if (autoFit === true) {
      // Try each density from normal → tightest; stop at the first that fits one
      // page, else keep the tightest. Renders are cheap + free (no GPT call).
      let chosen: { buffer: Buffer; pages: number; density: Density } | undefined;
      for (const d of DENSITIES) {
        const b = await renderResumePdf(resume, { density: d });
        const p = await countPages(b);
        chosen = { buffer: b, pages: p, density: d };
        if (p <= 1) break;
      }
      if (!chosen) {
        return bad("Could not generate your resume. Please try again.", 500);
      }
      buffer = chosen.buffer;
      pages = chosen.pages;
      used = chosen.density;
    } else {
      used = isDensity(density) ? density : "normal";
      buffer = await renderResumePdf(resume, { density: used });
      pages = await countPages(buffer);
    }

    // Return the raw PDF bytes — the browser previews them and (on finalize)
    // uploads them to Storage (the route can't write Storage under client-
    // session auth). Page count + chosen density ride along as headers.
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="resume.pdf"',
        "X-Resume-Pages": String(pages),
        "X-Resume-Density": used,
      },
    });
  } catch (err: unknown) {
    console.error("[api/resume/generate]", err);
    return bad("Could not generate your resume. Please try again.", 500);
  }
}
