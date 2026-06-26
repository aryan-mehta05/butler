import { createClient } from "@insforge/sdk";

const baseUrl = process.env.NEXT_PUBLIC_INSFORGE_URL;
const anonKey = process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY;

if (!baseUrl || !anonKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_INSFORGE_URL or NEXT_PUBLIC_INSFORGE_ANON_KEY environment variables",
  );
}

export const insforge = createClient({ baseUrl, anonKey });

// Get the current session's access token for authenticating our own server
// routes (feature 10 agent routes). We first call getCurrentUser() — that
// refreshes the in-memory token via the httpOnly refresh cookie if needed — then
// read the bearer the SDK would attach to its own requests. Returns null when
// there is no live user session (so callers fail closed and prompt sign-in).
//
// The SDK exposes no dedicated token getter; getHttpClient().getHeaders() is the
// public surface that yields the Authorization header. It falls back to the anon
// key when no user token is set, so we treat an anon-key match as "not signed
// in".
export async function getSessionToken(): Promise<string | null> {
  try {
    const { data } = await insforge.auth.getCurrentUser();
    if (!data?.user) return null;
    const header = insforge.getHttpClient().getHeaders()["Authorization"];
    if (!header) return null;
    const token = header.replace(/^Bearer\s+/i, "").trim();
    if (!token || token === anonKey) return null;
    return token;
  } catch (err: unknown) {
    console.error("[lib/insforge-client/getSessionToken]", err);
    return null;
  }
}
