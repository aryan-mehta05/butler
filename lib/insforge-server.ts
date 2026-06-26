import "server-only";

import { createServerClient } from "@insforge/sdk/ssr";

// ── Server-side InsForge access, authenticated per request (feature 10) ───────
// The app is client-session: there is no server-owned session cookie. For
// genuinely server-side work (the agent routes), the browser sends its access
// token as `Authorization: Bearer <jwt>` and we build a short-lived server
// client around THAT token. The token is the real user JWT (not the anon key),
// so InsForge resolves auth.uid() from it and RLS treats every read/write as the
// authenticated user — exactly like the browser client, but on the server.
//
// This is a per-request bearer token, NOT the server-owned-cookie + proxy.ts
// migration (see context/architecture.md): no persistent server session, no
// SSR route-gating change. Use it only inside authenticated API routes.

const baseUrl = process.env.NEXT_PUBLIC_INSFORGE_URL;
const anonKey = process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY;

if (!baseUrl || !anonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_INSFORGE_URL or NEXT_PUBLIC_INSFORGE_ANON_KEY environment variables",
  );
}

// A server client scoped to one user's access token. Every DB call it makes
// carries that JWT, so RLS writes/reads run as that user.
export function createInsforgeServer(accessToken: string) {
  return createServerClient({ baseUrl, anonKey, accessToken });
}

// The verified user (the fields we use). InsForge returns more, but the id is
// the authoritative identity for all writes + analytics — never trust a userId
// from the request body.
export type VerifiedUser = { id: string; email?: string | null };

// Validate a bearer token against InsForge (hits /api/auth/sessions/current via
// the SDK) and return the user, or null for a missing/invalid/expired token.
// This is the auth gate: callers reject with 401 on null BEFORE spending on any
// third-party (Adzuna / OpenAI) call.
export async function verifyUser(
  accessToken: string,
): Promise<VerifiedUser | null> {
  try {
    const client = createInsforgeServer(accessToken);
    const { data, error } = await client.auth.getCurrentUser();
    if (error || !data?.user) return null;
    return { id: data.user.id, email: data.user.email };
  } catch (err: unknown) {
    console.error("[lib/insforge-server/verifyUser]", err);
    return null;
  }
}

// Pull the raw bearer token out of an incoming request's Authorization header.
// Returns null when absent or malformed.
export function bearerFromRequest(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}
