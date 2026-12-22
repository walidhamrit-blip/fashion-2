/* Public API used by the storefront: catalogue, orders, newsletter. */
import {
  MAX_LINES,
  MAX_QTY,
  deliveryFee,
  normalizePhone,
  type AdminCity,
  type AdminProduct,
  type CatalogProduct,
  type City,
  type OrderReceipt,
} from "../shared/store";
import { HttpError, allow, freeDeliveryOver, int, ipHash, json, list, oneOf, readJson, record, str, type Env } from "./http";

/* ------------------------------- rows → API ------------------------------- */
export type ProductRow = {
  id: string;
  category: CatalogProduct["category"];
  name_en: string;
  name_ar: string;
  desc_en: string;
  desc_ar: string;
  price_cents: number;
  sizes: string;
  tag: CatalogProduct["tag"];
  image_front: string;
  image_detail: string;
  position: number;
  active: number;
  sold_out: number;
};

export type CityRow = {
  id: number;
  name_ar: string;
  name_en: string;
  fee_cents: number;
  active: number;
  position: number;
};

export function parseSizes(value: string): string[] {
  try {
    const sizes = JSON.parse(value);
    return Array.isArray(sizes) ? sizes.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export const toProduct = (r: ProductRow): CatalogProduct => ({
  id: r.id,
  category: r.category,
  price: r.price_cents,
  sizes: parseSizes(r.sizes),
  tag: r.tag,
  name: { en: r.name_en, ar: r.name_ar },
  desc: { en: r.desc_en, ar: r.desc_ar },
  front: r.image_front,
  detail: r.image_detail || r.image_front,
  soldOut: r.sold_out === 1,
});

export const toAdminProduct = (r: ProductRow): AdminProduct => ({
  ...toProduct(r),
  detail: r.image_detail,
  active: r.active === 1,
  position: r.position,
});

export const toCity = (r: CityRow): City => ({ id: r.id, name: { en: r.name_en, ar: r.name_ar }, fee: r.fee_cents });

export const toAdminCity = (r: CityRow): AdminCity => ({
  ...toCity(r),
  active: r.active === 1,
  position: r.position,
});

/* --------------------------------- routes --------------------------------- */
export async function handleStore(request: Request, env: Env, url: URL): Promise<Response> {
  switch (url.pathname) {
    case "/api/catalog":
      allow(request, "GET");
      return catalog(env);
    case "/api/orders":
      allow(request, "POST");
      return createOrder(request, env);
    case "/api/subscribe":
      allow(request, "POST");
      return subscribe(request, env);
    default:
      throw new HttpError(404, "not_found");
  }
}

async function catalog(env: Env) {
  const [products, cities] = await env.DB.batch([
    env.DB.prepare("SELECT * FROM products WHERE active = 1 ORDER BY position, name_en"),
    env.DB.prepare("SELECT * FROM cities WHERE active = 1 ORDER BY position, name_en"),
  ]);
  return json({
    products: (products.results as ProductRow[]).map(toProduct),
    cities: (cities.results as CityRow[]).map(toCity),
    freeDeliveryOver: await freeDeliveryOver(env),
  });
}

/* --------------------------------- orders --------------------------------- */
type OrderRow = {
  code: string;
  phone: string;
  city_name_en: string;
  city_name_ar: string;
  subtotal_cents: number;
  delivery_cents: number;
  total_cents: number;
};

const receipt = (o: OrderRow): OrderReceipt => ({
  code: o.code,
  subtotal: o.subtotal_cents,
  delivery: o.delivery_cents,
  total: o.total_cents,
  city: { en: o.city_name_en, ar: o.city_name_ar },
  phone: o.phone,
});

const findByRequest = (env: Env, requestId: string) =>
  env.DB.prepare("SELECT * FROM orders WHERE request_id = ?").bind(requestId).first<OrderRow>();

/** e.g. AV-7KQ3MD — no 0/O or 1/I, easy to read out on the phone. */
function orderCode() {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  return "AV-" + [...crypto.getRandomValues(new Uint8Array(6))].map((b) => alphabet[b % 32]).join("");
}

async function createOrder(request: Request, env: Env) {
  const body = await readJson(request);
  const requestId = str(body.requestId, "requestId", { min: 8, max: 64 });
  if (!/^[A-Za-z0-9-]+$/.test(requestId)) throw new HttpError(400, "invalid", { field: "requestId" });
  const lang = oneOf(body.lang, ["en", "ar"] as const, "lang");
  const expectedTotal = int(body.expectedTotal, "expectedTotal");

  const customer = record(body.customer, "customer");
  const name = str(customer.name, "name", { min: 2, max: 80 });
  const phone = normalizePhone(str(customer.phone, "phone", { min: 1, max: 40 }));
  if (!phone) throw new HttpError(400, "invalid", { field: "phone" });
  const cityId = int(customer.cityId, "city", { min: 1 });
  const address = str(customer.address, "address", { min: 3, max: 300 });
  const note = str(customer.note, "note", { max: 500 });

  const lines = new Map<string, { id: string; size: string; qty: number }>();
  for (const raw of list(body.items, "items", { min: 1, max: MAX_LINES })) {
    const item = record(raw, "items");
    const id = str(item.id, "items", { min: 1, max: 80 });
    const size = str(item.size, "items", { max: 12 });
    const qty = int(item.qty, "items", { min: 1, max: MAX_QTY });
    const key = JSON.stringify([id, size]);
    lines.set(key, { id, size, qty: Math.min(MAX_QTY, qty + (lines.get(key)?.qty ?? 0)) });
  }

  // a retried or double-clicked submission returns the order already placed
  const earlier = await findByRequest(env, requestId);
  if (earlier) return json(receipt(earlier));

  // spam limits (cash on delivery attracts fake orders)
  const hash = await ipHash(request, env);
  const since = (offset: string) => `strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '${offset}')`;
  const [byPhone, byIp] = await env.DB.batch<{ n: number }>([
    env.DB.prepare(`SELECT COUNT(*) AS n FROM orders WHERE phone = ? AND created_at > ${since("-1 day")}`).bind(phone),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM orders WHERE ip_hash = ? AND created_at > ${since("-1 hour")}`).bind(hash),
  ]);
  if (byPhone.results[0].n >= 5 || byIp.results[0].n >= 20) throw new HttpError(429, "too_many");

  const ids = [...new Set([...lines.values()].map((l) => l.id))];
  const { results } = await env.DB.prepare(
    `SELECT * FROM products WHERE active = 1 AND id IN (${ids.map(() => "?").join(",")})`
  )
    .bind(...ids)
    .all<ProductRow>();
  const products = new Map(results.map((p) => [p.id, p]));

  const unavailable = [...lines.values()].filter((line) => {
    const p = products.get(line.id);
    if (!p || p.sold_out) return true;
    const sizes = parseSizes(p.sizes);
    return sizes.length ? !sizes.includes(line.size) : line.size !== "";
  });
  if (unavailable.length)
    throw new HttpError(409, "unavailable", { items: unavailable.map(({ id, size }) => ({ id, size })) });

  const city = await env.DB.prepare("SELECT * FROM cities WHERE id = ? AND active = 1").bind(cityId).first<CityRow>();
  if (!city) throw new HttpError(409, "city_unavailable");

  // prices always come from the database, never from the browser
  const priced = [...lines.values()].map((line) => ({ ...line, product: products.get(line.id)! }));
  const subtotal = priced.reduce((sum, l) => sum + l.product.price_cents * l.qty, 0);
  const delivery = deliveryFee(subtotal, city.fee_cents, await freeDeliveryOver(env));
  const total = subtotal + delivery;
  if (total !== expectedTotal) throw new HttpError(409, "price_changed", { total });

  for (let attempt = 0; ; attempt++) {
    const code = orderCode();
    try {
      // a batch is one transaction: the order and its lines are saved together
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO orders (code, request_id, customer_name, phone, city_name_ar, city_name_en, address, note,
             lang, subtotal_cents, delivery_cents, total_cents, ip_hash)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(code, requestId, name, phone, city.name_ar, city.name_en, address, note, lang, subtotal, delivery, total, hash),
        ...priced.map((l) =>
          env.DB.prepare(
            `INSERT INTO order_items (order_id, product_id, name_en, name_ar, size, qty, unit_price_cents)
             VALUES ((SELECT id FROM orders WHERE code = ?), ?, ?, ?, ?, ?, ?)`
          ).bind(code, l.id, l.product.name_en, l.product.name_ar, l.size, l.qty, l.product.price_cents)
        ),
      ]);
      return json(
        { code, subtotal, delivery, total, city: { en: city.name_en, ar: city.name_ar }, phone } satisfies OrderReceipt,
        201
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes("orders.request_id")) {
        const saved = await findByRequest(env, requestId);
        if (saved) return json(receipt(saved));
      }
      if (attempt >= 2 || !message.includes("orders.code")) throw error;
    }
  }
}

/* ------------------------------- newsletter ------------------------------- */
async function subscribe(request: Request, env: Env) {
  const body = await readJson(request, 1_000);
  const email = str(body.email, "email", { min: 5, max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "invalid", { field: "email" });

  const hash = await ipHash(request, env);
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM subscribers WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 hour')"
  )
    .bind(hash)
    .first<number>("n");
  if ((recent ?? 0) >= 10) throw new HttpError(429, "too_many");

  await env.DB.prepare("INSERT OR IGNORE INTO subscribers (email, ip_hash) VALUES (?, ?)").bind(email, hash).run();
  return json({ ok: true });
}
