/* Types and rules shared by the storefront, the admin and the Worker.
   All money is in US cents. */

export type Lang = "en" | "ar";
export type Localized = { en: string; ar: string };

export const CATEGORIES = [
  "Outerwear",
  "Abayas",
  "Dresses",
  "Knitwear",
  "Hijabs",
  "Leather",
  "Accessories",
  "Skirts",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const TAGS = ["Icon", "New", "AW26", "Limited"] as const;
export type Tag = (typeof TAGS)[number];

export const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const MAX_QTY = 10;
export const MAX_LINES = 30;

export type CatalogProduct = {
  id: string;
  category: Category;
  price: number;
  /** empty: one size only */
  sizes: string[];
  tag: Tag | null;
  name: Localized;
  desc: Localized;
  front: string;
  detail: string;
  soldOut: boolean;
};

export type City = { id: number; name: Localized; fee: number };

export type Catalog = {
  products: CatalogProduct[];
  cities: City[];
  /** orders from this subtotal ship for free; null = never */
  freeDeliveryOver: number | null;
};

export type OrderRequest = {
  requestId: string;
  lang: Lang;
  items: { id: string; size: string; qty: number }[];
  customer: { name: string; phone: string; cityId: number; address: string; note: string };
  /** the total the customer saw; the order is refused if prices changed meanwhile */
  expectedTotal: number;
};

export type OrderReceipt = {
  code: string;
  subtotal: number;
  delivery: number;
  total: number;
  city: Localized;
  phone: string;
};

export type AdminProduct = CatalogProduct & { active: boolean; position: number };
export type AdminCity = City & { active: boolean; position: number };

export type AdminOrder = {
  id: number;
  code: string;
  status: OrderStatus;
  name: string;
  phone: string;
  city: Localized;
  address: string;
  note: string;
  lang: Lang;
  subtotal: number;
  delivery: number;
  total: number;
  createdAt: string;
  items: { productId: string; name: Localized; size: string; qty: number; unitPrice: number }[];
};

export type AdminOrders = { orders: AdminOrder[]; counts: Record<OrderStatus, number>; hasMore: boolean };
export type Subscriber = { email: string; createdAt: string };

export const deliveryFee = (subtotal: number, cityFee: number, freeOver: number | null) =>
  freeOver !== null && subtotal >= freeOver ? 0 : cityFee;

/** Accepts Arabic-Indic (٠-٩) and Persian (۰-۹) digits, spaces, dashes and brackets.
    Returns null when it cannot be a phone number. */
export function normalizePhone(raw: string): string | null {
  const latin = raw
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s\-().\u200e\u200f\u2066-\u2069]/g, "");
  return /^\+?\d{8,15}$/.test(latin) ? latin : null;
}
