/* Cloudflare Worker: the store API (D1), uploaded photos (R2), and the site. */
import { handleAdmin } from "./admin";
import { HttpError, json, type Env } from "./http";
import { handleStore } from "./store";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/media/")) return await media(request, env, url);
      if (url.pathname.startsWith("/api/admin/")) return await handleAdmin(request, env, ctx, url);
      if (url.pathname.startsWith("/api/")) return await handleStore(request, env, url);
      return env.ASSETS.fetch(request);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.code, ...error.details }, error.status);
      console.error(error);
      return json({ error: "server_error" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;

/** Product photos uploaded from the admin. Each upload gets a new name, so they cache forever. */
async function media(request: Request, env: Env, url: URL) {
  const key = url.pathname.slice("/media/".length);
  if (!/^products\/[0-9a-f-]+\.(jpg|png|webp)$/.test(key) || !["GET", "HEAD"].includes(request.method))
    throw new HttpError(404, "not_found");

  const object = await env.IMAGES.get(key, { onlyIf: request.headers });
  if (!object) throw new HttpError(404, "not_found");

  const headers = new Headers({
    etag: object.httpEtag,
    "cache-control": "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff",
  });
  object.writeHttpMetadata(headers);
  if (!("body" in object)) return new Response(null, { status: 304, headers });
  return new Response(request.method === "HEAD" ? null : object.body, { headers });
}
