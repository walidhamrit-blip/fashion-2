/* Small helpers shared by the Worker routes. */

export interface Env {
  DB: D1Database;
  IMAGES: R2Bucket;
  ASSETS: Fetcher;
  /** https://<team>.cloudflareaccess.com — secret */
  TEAM_DOMAIN?: string;
  /** Application Audience tag of the Access application — secret */
  POLICY_AUD?: string;
  /** local development only (.dev.vars): opens the admin without Access */
  ADMIN_DEV_EMAIL?: string;
}

export class HttpError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;
  constructor(status: number, code: string, details: Record<string, unknown> = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

export function allow(request: Request, ...methods: string[]) {
  if (!methods.includes(request.method)) throw new HttpError(405, "method_not_allowed");
}

export async function readJson(request: Request, maxBytes = 32_000): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new HttpError(415, "expected_json");
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "too_large");
  try {
    const value = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {
    /* reported below */
  }
  throw new HttpError(400, "invalid_json");
}

/* ------------------------------- validation ------------------------------- */
const invalid = (field: string) => new HttpError(400, "invalid", { field });

export function str(value: unknown, field: string, { min = 0, max = 200 } = {}): string {
  if (value === undefined || value === null) value = "";
  if (typeof value !== "string") throw invalid(field);
  const s = value.trim();
  if (s.length < min || s.length > max) throw invalid(field);
  return s;
}

export function int(value: unknown, field: string, { min = 0, max = 1_000_000_000 } = {}): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw invalid(field);
  return value;
}

export function oneOf<T extends string>(value: unknown, list: readonly T[], field: string): T {
  if (typeof value !== "string" || !(list as readonly string[]).includes(value)) throw invalid(field);
  return value as T;
}

export function list(value: unknown, field: string, { min = 0, max = 100 } = {}): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) throw invalid(field);
  return value;
}

export function record(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw invalid(field);
  return value as Record<string, unknown>;
}

/** Visitor IPs are only kept as salted hashes, for the spam limits. */
export async function ipHash(request: Request, env: Env) {
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const salt = await env.DB.prepare("SELECT value FROM settings WHERE key = 'ip_salt'").first<string>("value");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function freeDeliveryOver(env: Env): Promise<number | null> {
  const v = await env.DB.prepare("SELECT value FROM settings WHERE key = 'free_delivery_over_cents'").first<string>(
    "value"
  );
  const n = Number(v);
  return v && Number.isInteger(n) && n > 0 ? n : null;
}
