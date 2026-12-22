/* Slide-over bag, then checkout (cash on delivery), then confirmation. */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Banknote, Check, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import {
  deliveryFee,
  normalizePhone,
  type Catalog,
  type Lang,
  type OrderReceipt,
  type OrderRequest,
} from "../../shared/store";
import { ApiError, placeOrder } from "../api";
import type { Copy } from "../i18n";
import type { Cart } from "../shop";

type Props = {
  open: boolean;
  onClose: () => void;
  t: Copy;
  lang: Lang;
  cart: Cart;
  catalog: Catalog | null;
  reloadCatalog: () => Promise<void>;
};

type ErrorKey = keyof Copy["checkout"]["errors"];

const emptyForm = { name: "", phone: "", cityId: "", address: "", note: "" };

const newRequestId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

const ltr = (s: string) => `\u2066${s}\u2069`;

const inputClass =
  "w-full border border-line/20 bg-page px-4 py-3 font-sans text-[13px] tracking-wide outline-none transition-colors focus:border-ink aria-[invalid=true]:border-accent dark:bg-surface dark:focus:border-accent";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/60">{label}</span>
      {children}
      {hint && <span className="mt-1 block font-sans text-[11px] font-light text-ink/50">{hint}</span>}
    </label>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${strong ? "border-t border-line/10 pt-3 text-[14px]" : ""}`}>
      <span className={`uppercase tracking-[0.18em] ${strong ? "text-[12px] font-bold text-ink" : "text-[11px]"}`}>{label}</span>
      <span className="font-bold text-ink">{value}</span>
    </div>
  );
}

const primaryButton =
  "lux-fill group mt-4 flex w-full items-center justify-center gap-2 bg-ink py-4 text-contrast transition-all duration-500 hover:bg-accent disabled:cursor-wait disabled:opacity-60";

export default function CartDrawer({ open, onClose, t, lang, cart, catalog, reloadCatalog }: Props) {
  const [step, setStep] = useState<"bag" | "checkout" | "done">("bag");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState<(OrderReceipt & { name: string }) | null>(null);
  // the same id is reused when the same order is retried, so it is never saved twice
  const attempt = useRef<{ payload: string; id: string } | null>(null);

  const freeOver = catalog?.freeDeliveryOver ?? null;
  const subtotal = cart.subtotal;
  const city = catalog?.cities.find((c) => String(c.id) === form.cityId);
  const delivery = city ? deliveryFee(subtotal, city.fee, freeOver) : null;
  const free = freeOver !== null && subtotal >= freeOver;

  useEffect(() => {
    if (step === "checkout" && cart.count === 0 && !sending) setStep("bag");
  }, [step, cart.count, sending]);

  useEffect(() => {
    if (step === "done" && cart.count > 0) setStep("bag");
  }, [step, cart.count]);

  useEffect(() => {
    if (open || step !== "done") return;
    const id = window.setTimeout(() => setStep("bag"), 500);
    return () => window.clearTimeout(id);
  }, [open, step]);

  const update = (key: keyof typeof emptyForm, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setError(null);
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!catalog || sending) return;
    const invalid: ErrorKey | null =
      form.name.trim().length < 2
        ? "name"
        : !normalizePhone(form.phone)
          ? "phone"
          : !city
            ? "city"
            : form.address.trim().length < 3
              ? "address"
              : null;
    if (invalid || !city || delivery === null) {
      setError(invalid);
      (e.currentTarget.elements.namedItem(invalid ?? "city") as HTMLElement | null)?.focus();
      return;
    }

    const order: Omit<OrderRequest, "requestId"> = {
      lang,
      items: cart.items.map(({ id, size, qty }) => ({ id, size, qty })),
      customer: {
        name: form.name.trim(),
        phone: form.phone,
        cityId: city.id,
        address: form.address.trim(),
        note: form.note.trim(),
      },
      expectedTotal: subtotal + delivery,
    };
    const payload = JSON.stringify(order);
    if (attempt.current?.payload !== payload) attempt.current = { payload, id: newRequestId() };

    setSending(true);
    setError(null);
    try {
      const placed = await placeOrder({ ...order, requestId: attempt.current.id });
      attempt.current = null;
      setReceipt({ ...placed, name: order.customer.name });
      setStep("done");
      cart.clear();
      update("note", "");
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "other";
      const field = err instanceof ApiError && err.code === "invalid" ? String(err.details.field) : "";
      if (["unavailable", "price_changed", "city_unavailable"].includes(code)) await reloadCatalog();
      setError(
        field in t.checkout.errors ? (field as ErrorKey) : code in t.checkout.errors ? (code as ErrorKey) : "other"
      );
    } finally {
      setSending(false);
    }
  }

  const errorMessage = error && (
    <p role="alert" className="border border-accent/40 bg-accent/10 px-4 py-3 font-sans text-[12px] font-medium text-accent">
      {t.checkout.errors[error]}
    </p>
  );

  const title =
    step === "checkout" ? t.checkout.title : step === "done" ? t.checkout.done.title : t.cart.title(cart.count);

  return (
    <div className={`fixed inset-0 z-[80] ${open ? "" : "pointer-events-none"}`}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-[#121110]/45 backdrop-blur-sm transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        aria-label={title}
        inert={!open}
        className={`absolute end-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-page shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-s dark:border-accent/20 dark:bg-surface ${open ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-line/10 px-6 py-5">
          <div className="flex items-center gap-3">
            {step === "checkout" ? (
              <button onClick={() => setStep("bag")} className="flex h-8 w-8 items-center justify-center" aria-label={t.checkout.back}>
                <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
              </button>
            ) : (
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span className="font-sans text-[12px] font-bold uppercase tracking-[0.26em]">{title}</span>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line/15 transition-all duration-500 hover:bg-ink hover:text-contrast"
            aria-label={t.cart.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === "done" && receipt ? (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-8 py-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-contrast">
              <Check className="h-7 w-7" />
            </span>
            <p className="mt-6 font-display text-3xl font-light italic">{t.checkout.done.thanks(receipt.name)}</p>
            <p className="mt-6 font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-ink/50">{t.checkout.done.number}</p>
            <p dir="ltr" className="mt-2 border border-line/20 px-6 py-3 font-sans text-[22px] font-bold tracking-[0.2em]">{receipt.code}</p>
            <p className="mt-6 max-w-[300px] font-sans text-[13px] leading-relaxed text-ink/70">
              {t.checkout.done.pay(t.money(receipt.total), receipt.city[lang])}
            </p>
            <p className="mt-2 max-w-[300px] font-sans text-[12px] font-light leading-relaxed text-ink/55">
              {t.checkout.done.call(ltr(receipt.phone))}
            </p>
            <button onClick={onClose} className="lux-fill mt-8 rounded-full bg-ink px-7 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-contrast hover:bg-accent">
              {t.checkout.done.close}
            </button>
          </div>
        ) : step === "checkout" ? (
          <>
            <form id="checkout-form" onSubmit={submit} noValidate className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <Field label={t.checkout.name}>
                <input name="name" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} aria-invalid={error === "name"} maxLength={80} className={inputClass} />
              </Field>
              <Field label={t.checkout.phone} hint={t.checkout.phoneHint}>
                <input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="091 234 5678" value={form.phone} onChange={(e) => update("phone", e.target.value)} aria-invalid={error === "phone"} maxLength={20} className={`${inputClass} rtl:text-right`} />
              </Field>
              <Field label={t.checkout.city}>
                <select name="city" value={form.cityId} onChange={(e) => update("cityId", e.target.value)} aria-invalid={error === "city"} className={inputClass}>
                  <option value="">{t.checkout.chooseCity}</option>
                  {catalog?.cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name[lang]} — {deliveryFee(subtotal, c.fee, freeOver) === 0 ? t.cart.free : t.money(c.fee)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t.checkout.address}>
                <textarea name="address" autoComplete="street-address" rows={2} value={form.address} onChange={(e) => update("address", e.target.value)} aria-invalid={error === "address"} maxLength={300} className={`${inputClass} resize-none`} />
              </Field>
              <Field label={t.checkout.note}>
                <textarea name="note" rows={2} value={form.note} onChange={(e) => update("note", e.target.value)} maxLength={500} className={`${inputClass} resize-none`} />
              </Field>
              <p className="flex items-start gap-3 bg-tint/60 px-4 py-3 font-sans text-[12px] font-medium text-ink/70">
                <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
                {t.checkout.payment}
              </p>
            </form>
            <div className="border-t border-line/10 bg-tint/40 px-6 py-5">
              {errorMessage && <div className="mb-3">{errorMessage}</div>}
              <div className="space-y-2 font-sans text-[12px] tracking-wide text-ink/70">
                <Row label={t.cart.subtotal} value={t.money(subtotal)} />
                <Row label={t.cart.delivery} value={delivery === null ? t.cart.atCheckout : delivery === 0 ? t.cart.free : t.money(delivery)} />
                <Row label={t.cart.total} value={t.money(subtotal + (delivery ?? 0))} strong />
              </div>
              <button type="submit" form="checkout-form" disabled={sending} className={primaryButton}>
                <span className="font-sans text-[12px] font-bold uppercase tracking-[0.26em]">
                  {sending ? t.checkout.placing : t.checkout.place(t.money(subtotal + (delivery ?? 0)))}
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            {freeOver !== null && (
              <div className="border-b border-line/10 px-6 py-4">
                <div className="flex items-center gap-3">
                  <Truck className="h-4 w-4 text-accent" strokeWidth={1.5} />
                  <p className="font-sans text-[11px] font-medium tracking-wide text-ink/70">
                    {free ? (
                      <span><span className="font-bold text-accent">{t.cart.unlocked}</span> {t.cart.unlockedRest}</span>
                    ) : (
                      <span>{t.cart.awayBefore} <span className="font-bold">{t.money(freeOver - subtotal)}</span> {t.cart.awayAfter}</span>
                    )}
                  </p>
                </div>
                <div className="mt-3 h-[5px] w-full overflow-hidden rounded-full bg-ink/10">
                  <div className="h-full rounded-full bg-accent transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: `${Math.min(1, subtotal / freeOver) * 100}%` }} />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-6">
              {errorMessage && <div className="pt-4">{errorMessage}</div>}
              {cart.items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full border border-line/15"><ShoppingBag className="h-6 w-6 opacity-40" strokeWidth={1} /></span>
                  <p className="mt-6 font-display text-3xl font-light italic">{t.cart.empty}</p>
                  <p className="mt-2 max-w-[240px] font-sans text-[12px] font-light leading-relaxed text-ink/55">{t.cart.emptyText}</p>
                  <button onClick={() => { onClose(); document.querySelector("#shop")?.scrollIntoView({ behavior: "smooth" }); }} className="lux-fill mt-6 rounded-full bg-ink px-7 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-contrast transition-all duration-500 hover:bg-accent">
                    {t.cart.explore}
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-line/10">
                  {cart.items.map((item) => (
                    <li key={item.key} className="animate-fadeUp flex gap-4 py-5">
                      <div className="h-28 w-[88px] shrink-0 overflow-hidden bg-placeholder">
                        <img src={item.product.front} alt={item.product.name[lang]} className="h-full w-full object-cover" />
                      </div>
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-[19px] font-medium leading-tight">{item.product.name[lang]}</p>
                            <p className="mt-1 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/50">{t.cart.size(item.size)}</p>
                          </div>
                          <button onClick={() => cart.remove(item.key)} className="text-ink/40 transition-colors duration-300 hover:text-accent" aria-label={t.cart.remove}>
                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                          </button>
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-3">
                          <div className="flex items-center rounded-full border border-line/15">
                            <button onClick={() => cart.changeQty(item.key, -1)} className="flex h-8 w-8 items-center justify-center transition-all duration-300 hover:text-accent" aria-label={t.cart.decrease}><Minus className="h-3.5 w-3.5" /></button>
                            <span className="w-6 text-center font-sans text-[12px] font-bold">{item.qty}</span>
                            <button onClick={() => cart.changeQty(item.key, 1)} className="flex h-8 w-8 items-center justify-center transition-all duration-300 hover:text-accent" aria-label={t.cart.increase}><Plus className="h-3.5 w-3.5" /></button>
                          </div>
                          <p className="font-sans text-[13px] font-bold tracking-wide">{t.money(item.product.price * item.qty)}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart.items.length > 0 && (
              <div className="border-t border-line/10 bg-tint/40 px-6 py-5">
                <div className="space-y-2 font-sans text-[12px] tracking-wide text-ink/70">
                  <Row label={t.cart.subtotal} value={t.money(subtotal)} />
                  <Row label={t.cart.delivery} value={free ? t.cart.free : t.cart.atCheckout} />
                </div>
                <button onClick={() => { setError(null); setStep("checkout"); }} className={primaryButton}>
                  <span className="font-sans text-[12px] font-bold uppercase tracking-[0.26em]">{t.cart.checkout(t.money(subtotal))}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
                </button>
                <button onClick={onClose} className="mt-2 w-full py-2 text-center font-sans text-[11px] font-semibold uppercase tracking-[0.22em] text-ink/60 hover:text-ink">
                  {t.cart.keep}
                </button>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
