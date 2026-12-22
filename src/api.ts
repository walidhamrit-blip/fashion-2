import type { Catalog, OrderReceipt, OrderRequest } from "../shared/store";

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;
  constructor(status: number, body: Record<string, unknown>) {
    super(String(body.error ?? status));
    this.status = status;
    this.code = String(body.error ?? "server_error");
    this.details = body;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (typeof init.body === "string") headers["content-type"] = "application/json";
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(0, { error: "network" });
  }
  // Cloudflare Access answers an expired session with a redirect to its login page
  if (res.type === "opaqueredirect") throw new ApiError(401, { error: "session" });
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) throw new ApiError(res.status, data ?? { error: "server_error" });
  return data as T;
}

export const getCatalog = () => api<Catalog>("/api/catalog");

export const placeOrder = (order: OrderRequest) =>
  api<OrderReceipt>("/api/orders", { method: "POST", body: JSON.stringify(order) });

export const subscribe = (email: string) =>
  api<{ ok: true }>("/api/subscribe", { method: "POST", body: JSON.stringify({ email }) });
