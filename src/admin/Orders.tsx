import { useCallback, useEffect, useState } from "react";
import { MessageCircle, Phone, RefreshCw } from "lucide-react";
import { ORDER_STATUSES, type AdminOrder, type AdminOrders, type Lang, type OrderStatus } from "../../shared/store";
import type { Copy } from "../i18n";
import type { AdminCopy } from "./copy";
import { adminApi, Button, Card, errorText, inputClass, Message, send } from "./lib";

type Props = { a: AdminCopy; t: Copy; lang: Lang };

/** Libyan local numbers (09x…) become international for WhatsApp links. */
const whatsappNumber = (phone: string) =>
  phone.startsWith("+") ? phone.slice(1) : phone.startsWith("00") ? phone.slice(2) : phone.startsWith("0") ? `218${phone.slice(1)}` : phone;

export default function Orders({ a, t, lang }: Props) {
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [counts, setCounts] = useState<AdminOrders["counts"] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    async (before?: number) => {
      setError("");
      try {
        const page = await adminApi<AdminOrders>(`orders?status=${status}${before ? `&before=${before}` : ""}`);
        setOrders((prev) => (before && prev ? [...prev, ...page.orders] : page.orders));
        setCounts(page.counts);
        setHasMore(page.hasMore);
      } catch (e) {
        setError(errorText(a, e));
      }
    },
    [status, a]
  );

  useEffect(() => {
    setOrders(null);
    load();
  }, [load]);

  async function changeStatus(order: AdminOrder, next: OrderStatus) {
    setError("");
    try {
      await send("PATCH", `orders/${order.id}`, { status: next });
      setOrders((list) => list?.map((o) => (o.id === order.id ? { ...o, status: next } : o)) ?? null);
      setCounts((c) => c && { ...c, [order.status]: c[order.status] - 1, [next]: c[next] + 1 });
    } catch (e) {
      setError(errorText(a, e));
    }
  }

  const total = counts ? ORDER_STATUSES.reduce((n, s) => n + counts[s], 0) : 0;
  const date = new Intl.DateTimeFormat(lang === "ar" ? "ar-LY-u-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["all", ...ORDER_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            aria-pressed={status === s}
            className={`rounded-full border px-4 py-2 font-sans text-[12px] font-semibold ${status === s ? "lux-fill border-ink bg-ink text-page" : "border-line/20 text-ink/70 hover:border-line/50"}`}
          >
            {s === "all" ? a.orders.all : a.orders.status[s]}
            {counts && <span className="ms-2 opacity-60">{s === "all" ? total : counts[s]}</span>}
          </button>
        ))}
        <Button className="ms-auto" onClick={() => load()} aria-label={a.refresh}>
          <RefreshCw className="h-4 w-4" />
          <span className="hidden sm:inline">{a.refresh}</span>
        </Button>
      </div>

      {error && <Message tone="error">{error}</Message>}
      {!orders && !error && <Message>{a.loading}</Message>}
      {orders?.length === 0 && <Message>{a.orders.empty}</Message>}

      <div className="grid gap-4 lg:grid-cols-2">
        {orders?.map((o) => (
          <Card key={o.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p dir="ltr" className="font-sans text-[16px] font-bold tracking-wider rtl:text-right">{o.code}</p>
                <p className="font-sans text-[12px] text-ink/50">{date.format(new Date(o.createdAt))}</p>
              </div>
              <select
                value={o.status}
                onChange={(e) => changeStatus(o, e.target.value as OrderStatus)}
                aria-label={a.orders.statusLabel}
                className={`${inputClass} !w-auto rounded-full font-semibold`}
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{a.orders.status[s]}</option>
                ))}
              </select>
            </div>

            <div className="mt-4 border-t border-line/10 pt-4 font-sans text-[14px]">
              <p className="font-bold">{o.name}</p>
              <p dir="ltr" className="mt-1 rtl:text-right">{o.phone}</p>
              <p className="mt-1 text-ink/70">{o.city[lang]} — {o.address}</p>
              {o.note && <p className="mt-1 text-ink/70"><span className="font-semibold">{a.orders.note}:</span> {o.note}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`tel:${o.phone}`} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line/25 px-4 text-[12px] font-semibold hover:bg-ink hover:text-page">
                  <Phone className="h-3.5 w-3.5" /> {a.orders.call}
                </a>
                <a href={`https://wa.me/${whatsappNumber(o.phone)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line/25 px-4 text-[12px] font-semibold hover:bg-ink hover:text-page">
                  <MessageCircle className="h-3.5 w-3.5" /> {a.orders.whatsapp}
                </a>
              </div>
            </div>

            <ul className="mt-4 space-y-2 border-t border-line/10 pt-4 font-sans text-[13px]">
              {o.items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span>
                    <span className="font-bold">{item.qty} ×</span> {item.name[lang]}
                    {item.size && <span className="text-ink/60"> · {a.orders.size(item.size)}</span>}
                  </span>
                  <span className="shrink-0">{t.money(item.unitPrice * item.qty)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 space-y-1 border-t border-line/10 pt-3 font-sans text-[13px]">
              <p className="flex justify-between text-ink/60"><span>{a.orders.subtotal}</span><span>{t.money(o.subtotal)}</span></p>
              <p className="flex justify-between text-ink/60"><span>{a.orders.delivery}</span><span>{t.money(o.delivery)}</span></p>
              <p className="flex justify-between text-[15px] font-bold"><span>{a.orders.total}</span><span>{t.money(o.total)}</span></p>
            </div>
          </Card>
        ))}
      </div>

      {hasMore && orders && (
        <div className="flex justify-center">
          <Button onClick={() => load(orders[orders.length - 1].id)}>{a.orders.more}</Button>
        </div>
      )}
    </div>
  );
}
