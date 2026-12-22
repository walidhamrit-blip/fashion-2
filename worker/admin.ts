/* Owner-only API (/api/admin/*), behind Cloudflare Access. */
import {
  CATEGORIES,
  ORDER_STATUSES,
  TAGS,
  type AdminOrder,
  type AdminOrders,
  type OrderStatus,
} from "../shared/store";
import { assertSameOrigin, requireAdmin } from "./auth";
import { HttpError, allow, freeDeliveryOver, int, json, list, oneOf, readJson, record, str, type Env } from "./http";
import { toAdminCity, toAdminProduct, type CityRow, type ProductRow } from "./store";

export async function handleAdmin(request: Request, env: Env, ctx: ExecutionContext, url: URL): Promise<Response> {
  assertSameOrigin(request, url);
  const user = await requireAdmin(request, env);

  const [resource, ...rest] = url.pathname.slice("/api/admin/".length).split("/");
  const id = rest.length ? decodeURIComponent(rest.join("/")) : null;

  switch (resource) {
    case "me":
      allow(request, "GET");
      return json({ email: user.email });
    case "orders":
      if (!id) {
        allow(request, "GET");
        return listOrders(env, url);
      }
      allow(request, "PATCH");
      return updateOrder(request, env, toId(id));
    case "products":
      if (!id) {
        allow(request, "GET", "POST");
        return request.method === "GET" ? listProducts(env) : createProduct(request, env);
      }
      allow(request, "PUT", "DELETE");
      return request.method === "PUT" ? updateProduct(request, env, ctx, id) : deleteProduct(env, ctx, id);
    case "uploads":
      allow(request, "POST");
      return upload(request, env);
    case "cities":
      if (!id) {
        allow(request, "GET", "POST");
        return request.method === "GET" ? listCities(env) : createCity(request, env);
      }
      allow(request, "PUT", "DELETE");
      return request.method === "PUT" ? updateCity(request, env, toId(id)) : deleteCity(env, toId(id));
    case "settings":
      allow(request, "GET", "PUT");
      return request.method === "GET" ? getSettings(env) : saveSettings(request, env);
    case "subscribers":
      allow(request, "GET", "DELETE");
      if (request.method === "DELETE" && id) return deleteSubscriber(env, id);
      if (id) throw new HttpError(404, "not_found");
      return listSubscribers(env);
    default:
      throw new HttpError(404, "not_found");
  }
}

function toId(value: string) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, "not_found");
  return n;
}

const found = (changes: number) => {
  if (!changes) throw new HttpError(404, "not_found");
};

/* --------------------------------- orders --------------------------------- */
type OrderRow = {
  id: number;
  code: string;
  status: OrderStatus;
  customer_name: string;
  phone: string;
  city_name_en: string;
  city_name_ar: string;
  address: string;
  note: string;
  lang: "en" | "ar";
  subtotal_cents: number;
  delivery_cents: number;
  total_cents: number;
  created_at: string;
};

type ItemRow = {
  order_id: number;
  product_id: string;
  name_en: string;
  name_ar: string;
  size: string;
  qty: number;
  unit_price_cents: number;
};

const PAGE = 30;

async function listOrders(env: Env, url: URL) {
  const status = oneOf(url.searchParams.get("status") ?? "all", ["all", ...ORDER_STATUSES] as const, "status");
  const before = Number(url.searchParams.get("before")) || 0;

  const [page, totals] = await env.DB.batch([
    env.DB.prepare(
      `SELECT * FROM orders WHERE (?1 = 'all' OR status = ?1) AND (?2 = 0 OR id < ?2)
       ORDER BY id DESC LIMIT ${PAGE + 1}`
    ).bind(status, before),
    env.DB.prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status"),
  ]);
  const all = page.results as OrderRow[];
  const rows = all.slice(0, PAGE);

  const items = rows.length
    ? (
        await env.DB.prepare(
          `SELECT * FROM order_items WHERE order_id IN (${rows.map(() => "?").join(",")}) ORDER BY id`
        )
          .bind(...rows.map((r) => r.id))
          .all<ItemRow>()
      ).results
    : [];

  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as AdminOrders["counts"];
  for (const row of totals.results as { status: OrderStatus; n: number }[]) counts[row.status] = row.n;

  const orders: AdminOrder[] = rows.map((o) => ({
    id: o.id,
    code: o.code,
    status: o.status,
    name: o.customer_name,
    phone: o.phone,
    city: { en: o.city_name_en, ar: o.city_name_ar },
    address: o.address,
    note: o.note,
    lang: o.lang,
    subtotal: o.subtotal_cents,
    delivery: o.delivery_cents,
    total: o.total_cents,
    createdAt: o.created_at,
    items: items
      .filter((i) => i.order_id === o.id)
      .map((i) => ({
        productId: i.product_id,
        name: { en: i.name_en, ar: i.name_ar },
        size: i.size,
        qty: i.qty,
        unitPrice: i.unit_price_cents,
      })),
  }));

  return json({ orders, counts, hasMore: all.length > PAGE } satisfies AdminOrders);
}

async function updateOrder(request: Request, env: Env, id: number) {
  const body = await readJson(request);
  const status = oneOf(body.status, ORDER_STATUSES, "status");
  const result = await env.DB.prepare("UPDATE orders SET status = ? WHERE id = ?").bind(status, id).run();
  found(result.meta.changes);
  return json({ ok: true });
}

/* -------------------------------- products -------------------------------- */
function imageUrl(value: unknown, field: string, required: boolean) {
  const url = str(value, field, { min: required ? 1 : 0, max: 600 });
  if (url && !/^(\/images\/|\/media\/products\/|https:\/\/)[^\s"'<>\\]+$/.test(url))
    throw new HttpError(400, "invalid", { field });
  return url;
}

function localized(value: unknown, field: string, max: number, required: boolean) {
  const v = record(value, field);
  let en = str(v.en, field, { max });
  let ar = str(v.ar, field, { max });
  if (required && !en && !ar) throw new HttpError(400, "invalid", { field });
  // an owner may fill only one language: show it in both
  return { en: en || ar, ar: ar || en };
}

function readProduct(body: Record<string, unknown>) {
  const sizes = list(body.sizes, "sizes", { max: 15 }).map((s) => str(s, "sizes", { min: 1, max: 12 }));
  return {
    category: oneOf(body.category, CATEGORIES, "category"),
    name: localized(body.name, "name", 120, true),
    desc: localized(body.desc, "desc", 600, false),
    price: int(body.price, "price", { max: 100_000_000 }),
    sizes: JSON.stringify([...new Set(sizes)]),
    tag: body.tag ? oneOf(body.tag, TAGS, "tag") : null,
    front: imageUrl(body.front, "front", true),
    detail: imageUrl(body.detail, "detail", false),
    position: int(body.position, "position", { max: 100_000 }),
    active: body.active === false ? 0 : 1,
    soldOut: body.soldOut === true ? 1 : 0,
  };
}

async function listProducts(env: Env) {
  const { results } = await env.DB.prepare("SELECT * FROM products ORDER BY position, name_en").all<ProductRow>();
  return json(results.map(toAdminProduct));
}

async function createProduct(request: Request, env: Env) {
  const p = readProduct(await readJson(request));
  const base =
    p.name.en
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "product";
  const { results } = await env.DB.prepare("SELECT id FROM products WHERE id = ?1 OR id LIKE ?1 || '-%'")
    .bind(base)
    .all<{ id: string }>();
  const taken = new Set(results.map((r) => r.id));
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;

  await env.DB.prepare(
    `INSERT INTO products (id, category, name_en, name_ar, desc_en, desc_ar, price_cents, sizes, tag,
       image_front, image_detail, position, active, sold_out)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, p.category, p.name.en, p.name.ar, p.desc.en, p.desc.ar, p.price, p.sizes, p.tag, p.front, p.detail, p.position, p.active, p.soldOut)
    .run();
  return json({ id }, 201);
}

const productImages = (env: Env, id: string) =>
  env.DB.prepare("SELECT image_front, image_detail FROM products WHERE id = ?")
    .bind(id)
    .first<Pick<ProductRow, "image_front" | "image_detail">>();

/** Deletes uploaded photos that no product uses any more. */
async function removeUnusedImages(env: Env, urls: string[]) {
  for (const url of new Set(urls)) {
    if (!url.startsWith("/media/")) continue;
    const used = await env.DB.prepare("SELECT 1 AS used FROM products WHERE image_front = ?1 OR image_detail = ?1")
      .bind(url)
      .first();
    if (!used) await env.IMAGES.delete(url.slice("/media/".length));
  }
}

async function updateProduct(request: Request, env: Env, ctx: ExecutionContext, id: string) {
  const p = readProduct(await readJson(request));
  const before = await productImages(env, id);
  if (!before) throw new HttpError(404, "not_found");
  await env.DB.prepare(
    `UPDATE products SET category = ?, name_en = ?, name_ar = ?, desc_en = ?, desc_ar = ?, price_cents = ?,
       sizes = ?, tag = ?, image_front = ?, image_detail = ?, position = ?, active = ?, sold_out = ?,
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
     WHERE id = ?`
  )
    .bind(p.category, p.name.en, p.name.ar, p.desc.en, p.desc.ar, p.price, p.sizes, p.tag, p.front, p.detail, p.position, p.active, p.soldOut, id)
    .run();
  ctx.waitUntil(removeUnusedImages(env, [before.image_front, before.image_detail]));
  return json({ id });
}

async function deleteProduct(env: Env, ctx: ExecutionContext, id: string) {
  const before = await productImages(env, id);
  if (!before) throw new HttpError(404, "not_found");
  await env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id).run();
  ctx.waitUntil(removeUnusedImages(env, [before.image_front, before.image_detail]));
  return json({ ok: true });
}

/* --------------------------------- photos --------------------------------- */
const MAX_UPLOAD = 5 * 1024 * 1024;

const IMAGE_TYPES: Record<string, { ext: string; match: (b: Uint8Array) => boolean }> = {
  "image/jpeg": { ext: "jpg", match: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", match: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/webp": {
    ext: "webp",
    match: (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
};

async function upload(request: Request, env: Env) {
  const type = request.headers.get("content-type") ?? "";
  const kind = IMAGE_TYPES[type];
  if (!kind) throw new HttpError(415, "unsupported_image");
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD) throw new HttpError(413, "too_large");
  const data = await request.arrayBuffer();
  if (data.byteLength > MAX_UPLOAD) throw new HttpError(413, "too_large");
  if (!kind.match(new Uint8Array(data, 0, Math.min(12, data.byteLength)))) throw new HttpError(415, "unsupported_image");

  const key = `products/${crypto.randomUUID()}.${kind.ext}`;
  await env.IMAGES.put(key, data, { httpMetadata: { contentType: type } });
  return json({ url: `/media/${key}` }, 201);
}

/* --------------------------- cities and settings -------------------------- */
function readCity(body: Record<string, unknown>) {
  return {
    name: localized(body.name, "name", 60, true),
    fee: int(body.fee, "fee", { max: 1_000_000 }),
    active: body.active === false ? 0 : 1,
    position: int(body.position, "position", { max: 100_000 }),
  };
}

async function listCities(env: Env) {
  const { results } = await env.DB.prepare("SELECT * FROM cities ORDER BY position, name_en").all<CityRow>();
  return json(results.map(toAdminCity));
}

async function createCity(request: Request, env: Env) {
  const c = readCity(await readJson(request));
  const result = await env.DB.prepare(
    "INSERT INTO cities (name_ar, name_en, fee_cents, active, position) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(c.name.ar, c.name.en, c.fee, c.active, c.position)
    .run();
  return json({ id: result.meta.last_row_id }, 201);
}

async function updateCity(request: Request, env: Env, id: number) {
  const c = readCity(await readJson(request));
  const result = await env.DB.prepare(
    "UPDATE cities SET name_ar = ?, name_en = ?, fee_cents = ?, active = ?, position = ? WHERE id = ?"
  )
    .bind(c.name.ar, c.name.en, c.fee, c.active, c.position, id)
    .run();
  found(result.meta.changes);
  return json({ ok: true });
}

async function deleteCity(env: Env, id: number) {
  const result = await env.DB.prepare("DELETE FROM cities WHERE id = ?").bind(id).run();
  found(result.meta.changes);
  return json({ ok: true });
}

async function getSettings(env: Env) {
  return json({ freeDeliveryOver: await freeDeliveryOver(env) });
}

async function saveSettings(request: Request, env: Env) {
  const body = await readJson(request);
  const value =
    body.freeDeliveryOver === null ? null : int(body.freeDeliveryOver, "freeDeliveryOver", { min: 1, max: 100_000_000 });
  if (value === null) await env.DB.prepare("DELETE FROM settings WHERE key = 'free_delivery_over_cents'").run();
  else
    await env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES ('free_delivery_over_cents', ?1) ON CONFLICT (key) DO UPDATE SET value = ?1"
    )
      .bind(String(value))
      .run();
  return json({ freeDeliveryOver: value });
}

/* ------------------------------- newsletter ------------------------------- */
async function listSubscribers(env: Env) {
  const { results } = await env.DB.prepare(
    "SELECT email, created_at AS createdAt FROM subscribers ORDER BY created_at DESC LIMIT 2000"
  ).all();
  return json(results);
}

async function deleteSubscriber(env: Env, email: string) {
  const result = await env.DB.prepare("DELETE FROM subscribers WHERE email = ?").bind(email).run();
  found(result.meta.changes);
  return json({ ok: true });
}
