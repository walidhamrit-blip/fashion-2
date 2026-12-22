/* Storefront state: the catalogue from the API and the shopping bag. */
import { useCallback, useEffect, useMemo, useState } from "react";
import { MAX_LINES, MAX_QTY, type Catalog, type CatalogProduct } from "../shared/store";
import { getCatalog } from "./api";

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setCatalog(await getCatalog());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { catalog, failed, reload };
}

export type CartLine = { id: string; size: string; qty: number };
export type CartItem = CartLine & { key: string; product: CatalogProduct };
export type Cart = ReturnType<typeof useCart>;

const STORAGE_KEY = "vera-bag";
const lineKey = (id: string, size: string) => `${id}|${size}`;

function readBag(): CartLine[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((l) => typeof l?.id === "string" && typeof l.size === "string" && l.qty > 0)
      : [];
  } catch {
    return [];
  }
}

const available = (p: CatalogProduct | undefined, size: string) =>
  !!p && !p.soldOut && (p.sizes.length ? p.sizes.includes(size) : size === "");

export function useCart(catalog: Catalog | null) {
  const [lines, setLines] = useState<CartLine[]>(readBag);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* storage blocked: the bag lasts for this visit */
    }
  }, [lines]);

  // drop pieces that were sold out or removed since they were added
  useEffect(() => {
    if (!catalog) return;
    setLines((prev) => {
      const next = prev.filter((l) => available(catalog.products.find((p) => p.id === l.id), l.size));
      return next.length === prev.length ? prev : next;
    });
  }, [catalog]);

  const items = useMemo<CartItem[]>(
    () =>
      lines.flatMap((line) => {
        const product = catalog?.products.find((p) => p.id === line.id);
        return product ? [{ ...line, key: lineKey(line.id, line.size), product }] : [];
      }),
    [lines, catalog]
  );

  const add = (id: string, size: string) =>
    setLines((prev) => {
      const key = lineKey(id, size);
      if (prev.some((l) => lineKey(l.id, l.size) === key))
        return prev.map((l) => (lineKey(l.id, l.size) === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
      return prev.length >= MAX_LINES ? prev : [...prev, { id, size, qty: 1 }];
    });

  const changeQty = (key: string, delta: number) =>
    setLines((prev) =>
      prev
        .map((l) => (lineKey(l.id, l.size) === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + delta) } : l))
        .filter((l) => l.qty > 0)
    );

  const remove = (key: string) => setLines((prev) => prev.filter((l) => lineKey(l.id, l.size) !== key));
  const clear = () => setLines([]);

  const count = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = items.reduce((sum, i) => sum + i.qty * i.product.price, 0);

  return { items, count, subtotal, add, changeQty, remove, clear };
}
