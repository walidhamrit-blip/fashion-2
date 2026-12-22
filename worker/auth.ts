import { createRemoteJWKSet, jwtVerify } from "jose";
import { HttpError, type Env } from "./http";

/* The admin is protected twice: Cloudflare Access asks for a login in front of
   /admin and /api/admin, and the Worker checks the token Access adds to each
   request. If Access is not configured, the admin stays closed. */

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function teamUrl(value: string | undefined) {
  const v = value?.trim().replace(/\/+$/, "");
  if (!v) return null;
  return /^https?:\/\//.test(v) ? v : `https://${v}`;
}

export async function requireAdmin(request: Request, env: Env): Promise<{ email: string }> {
  const team = teamUrl(env.TEAM_DOMAIN);
  const audience = env.POLICY_AUD?.trim();

  if (!team || !audience) {
    if (env.ADMIN_DEV_EMAIL) return { email: env.ADMIN_DEV_EMAIL };
    throw new HttpError(403, "access_not_configured");
  }

  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) throw new HttpError(403, "access_denied");

  let keys = keySets.get(team);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`${team}/cdn-cgi/access/certs`));
    keySets.set(team, keys);
  }
  try {
    const { payload } = await jwtVerify(token, keys, { issuer: team, audience });
    return { email: String(payload.email ?? payload.common_name ?? "admin") };
  } catch (error) {
    console.warn("Access token rejected:", error instanceof Error ? error.message : error);
    throw new HttpError(403, "access_denied");
  }
}

/** The Access cookie is sent cross-site, so changes must come from our own pages. */
export function assertSameOrigin(request: Request, url: URL) {
  if (request.method === "GET" || request.method === "HEAD") return;
  // set by the browser itself (scripts cannot forge it), and right even behind a proxy
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin") return;
  if (site === "cross-site") throw new HttpError(403, "cross_origin");
  const origin = request.headers.get("origin");
  if (!origin) return;
  let host: string | null = null;
  try {
    host = new URL(origin).host;
  } catch {
    /* "null" origin */
  }
  if (host !== url.host) throw new HttpError(403, "cross_origin");
}
