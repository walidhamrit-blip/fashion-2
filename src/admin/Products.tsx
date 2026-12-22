import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { CATEGORIES, TAGS, type AdminProduct, type Category, type Lang, type Tag } from "../../shared/store";
import type { Copy } from "../i18n";
import type { AdminCopy } from "./copy";
import { adminApi, Button, Card, errorText, inputClass, Label, Message, send, toCents, toDollars, uploadImage } from "./lib";

type Props = { a: AdminCopy; t: Copy; lang: Lang };

export default function Products({ a, t, lang }: Props) {
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setProducts(await adminApi<AdminProduct[]>("products"));
    } catch (e) {
      setError(errorText(a, e));
    }
  }, [a]);

  useEffect(() => {
    load();
  }, [load]);

  if (editing)
    return (
      <Editor
        a={a}
        t={t}
        product={editing === "new" ? null : editing}
        nextPosition={Math.max(0, ...(products ?? []).map((p) => p.position)) + 1}
        onClose={(changed) => {
          setEditing(null);
          if (changed) load();
        }}
      />
    );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" /> {a.products.new}
        </Button>
      </div>
      {error && <Message tone="error">{error}</Message>}
      {!products && !error && <Message>{a.loading}</Message>}
      {products?.length === 0 && <Message>{a.products.empty}</Message>}
      <ul className="grid gap-3 md:grid-cols-2">
        {products?.map((p) => (
          <li key={p.id}>
            <Card className="flex items-center gap-4 !p-3">
              <img src={p.front} alt="" className={`h-20 w-16 shrink-0 bg-placeholder object-cover ${p.active ? "" : "opacity-40"}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[19px] font-medium">{p.name[lang]}</p>
                <p className="font-sans text-[12px] text-ink/60">
                  {t.shop.filters[p.category]} · {t.money(p.price)}
                </p>
                <p className="mt-1 flex flex-wrap gap-2 font-sans text-[11px] font-bold">
                  {!p.active && <span className="rounded-full bg-ink/10 px-2 py-0.5">{a.products.hidden}</span>}
                  {p.soldOut && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-accent">{a.products.soldOut}</span>}
                </p>
              </div>
              <Button onClick={() => setEditing(p)} aria-label={`${a.edit} — ${p.name[lang]}`}>
                <Pencil className="h-4 w-4" />
                <span className="hidden sm:inline">{a.edit}</span>
              </Button>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Editor({
  a,
  t,
  product,
  nextPosition,
  onClose,
}: {
  a: AdminCopy;
  t: Copy;
  product: AdminProduct | null;
  nextPosition: number;
  onClose: (changed: boolean) => void;
}) {
  const [form, setForm] = useState(() => ({
    nameEn: product?.name.en ?? "",
    nameAr: product?.name.ar ?? "",
    descEn: product?.desc.en ?? "",
    descAr: product?.desc.ar ?? "",
    category: product?.category ?? ("Abayas" as Category),
    price: product ? toDollars(product.price) : "",
    sizes: product ? product.sizes.join(", ") : "S, M, L, XL",
    tag: product?.tag ?? "",
    position: String(product?.position ?? nextPosition),
    front: product?.front ?? "",
    detail: product?.detail ?? "",
    active: product?.active ?? true,
    soldOut: product?.soldOut ?? false,
  }));
  const [busy, setBusy] = useState<"" | "front" | "detail" | "save">("");
  const [error, setError] = useState("");
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function pick(key: "front" | "detail", file: File | undefined) {
    if (!file) return;
    setBusy(key);
    setError("");
    try {
      set(key, (await uploadImage(file)).url);
    } catch (e) {
      setError(errorText(a, e));
    } finally {
      setBusy("");
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const price = toCents(form.price);
    if (price === null) return setError(a.errors.invalid(a.products.price));
    if (!form.nameEn.trim() && !form.nameAr.trim()) return setError(a.errors.invalid(a.products.nameAr));
    if (!form.front) return setError(a.products.needPhoto);
    const body = {
      category: form.category,
      name: { en: form.nameEn, ar: form.nameAr },
      desc: { en: form.descEn, ar: form.descAr },
      price,
      sizes: form.sizes.split(/[,،]/).map((s) => s.trim()).filter(Boolean),
      tag: (form.tag || null) as Tag | null,
      front: form.front,
      detail: form.detail,
      position: Math.max(0, Math.round(Number(form.position) || 0)),
      active: form.active,
      soldOut: form.soldOut,
    };
    setBusy("save");
    setError("");
    try {
      if (product) await send("PUT", `products/${encodeURIComponent(product.id)}`, body);
      else await send("POST", "products", body);
      onClose(true);
    } catch (err) {
      setError(errorText(a, err));
      setBusy("");
    }
  }

  async function remove() {
    if (!product || !window.confirm(a.products.confirmDelete(product.name.ar || product.name.en))) return;
    setBusy("save");
    try {
      await send("DELETE", `products/${encodeURIComponent(product.id)}`);
      onClose(true);
    } catch (err) {
      setError(errorText(a, err));
      setBusy("");
    }
  }

  const photo = (key: "front" | "detail", label: string) => (
    <div>
      <p className="mb-1.5 font-sans text-[11px] font-semibold text-ink/60">{label}</p>
      <div className="flex items-start gap-3">
        <div className="flex h-40 w-32 shrink-0 items-center justify-center overflow-hidden bg-placeholder">
          {form[key] ? <img src={form[key]} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 opacity-40" />}
        </div>
        <div className="flex flex-col gap-2">
          <label className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-line/25 px-4 font-sans text-[12px] font-semibold hover:bg-ink hover:text-page focus-within:border-ink">
            {busy === key ? a.products.uploading : form[key] ? a.products.change : a.products.choose}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={!!busy}
              onChange={(e) => {
                pick(key, e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {key === "detail" && form.detail && (
            <button type="button" onClick={() => set("detail", "")} className="font-sans text-[12px] text-ink/50 hover:text-accent">
              {a.products.removePhoto}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <form onSubmit={save} className="space-y-5" noValidate>
      <h2 className="font-display text-3xl font-light">{product ? a.products.editTitle : a.products.new}</h2>
      <Card className="grid gap-5 md:grid-cols-2">
        {photo("front", a.products.front)}
        {photo("detail", a.products.detail)}
      </Card>
      <Card className="grid gap-4 md:grid-cols-2">
        <Label text={a.products.nameAr}>
          <input name="nameAr" dir="rtl" lang="ar" value={form.nameAr} onChange={(e) => set("nameAr", e.target.value)} maxLength={120} className={inputClass} />
        </Label>
        <Label text={a.products.nameEn}>
          <input name="nameEn" dir="ltr" lang="en" value={form.nameEn} onChange={(e) => set("nameEn", e.target.value)} maxLength={120} className={inputClass} />
        </Label>
        <Label text={a.products.descAr}>
          <textarea name="descAr" dir="rtl" lang="ar" rows={2} value={form.descAr} onChange={(e) => set("descAr", e.target.value)} maxLength={600} className={inputClass} />
        </Label>
        <Label text={a.products.descEn}>
          <textarea name="descEn" dir="ltr" lang="en" rows={2} value={form.descEn} onChange={(e) => set("descEn", e.target.value)} maxLength={600} className={inputClass} />
        </Label>
        <p className="font-sans text-[12px] text-ink/50 md:col-span-2">{a.products.languageHint}</p>
        <Label text={a.products.price}>
          <input name="price" inputMode="decimal" dir="ltr" value={form.price} onChange={(e) => set("price", e.target.value)} className={inputClass} />
        </Label>
        <Label text={a.products.category}>
          <select name="category" value={form.category} onChange={(e) => set("category", e.target.value as Category)} className={inputClass}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{t.shop.filters[c]}</option>
            ))}
          </select>
        </Label>
        <Label text={a.products.sizes} className="md:col-span-2">
          <input name="sizes" dir="ltr" value={form.sizes} onChange={(e) => set("sizes", e.target.value)} placeholder="S, M, L — 52, 54, 56" className={inputClass} />
        </Label>
        <Label text={a.products.tag}>
          <select name="tag" value={form.tag} onChange={(e) => set("tag", e.target.value)} className={inputClass}>
            <option value="">{a.products.noTag}</option>
            {TAGS.map((tag) => (
              <option key={tag} value={tag}>{t.tags[tag]}</option>
            ))}
          </select>
        </Label>
        <Label text={a.products.position}>
          <input name="position" type="number" min={0} dir="ltr" value={form.position} onChange={(e) => set("position", e.target.value)} className={inputClass} />
        </Label>
        <label className="flex items-center gap-3 font-sans text-[14px]">
          <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} className="h-5 w-5 accent-[var(--c-accent)]" />
          {a.products.visible}
        </label>
        <label className="flex items-center gap-3 font-sans text-[14px]">
          <input type="checkbox" checked={form.soldOut} onChange={(e) => set("soldOut", e.target.checked)} className="h-5 w-5 accent-[var(--c-accent)]" />
          {a.products.soldOutLabel}
        </label>
      </Card>

      {error && <Message tone="error">{error}</Message>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" disabled={!!busy}>
          {busy === "save" ? a.saving : a.save}
        </Button>
        <Button onClick={() => onClose(false)}>{a.cancel}</Button>
        {product && (
          <Button variant="danger" className="ms-auto" onClick={remove} disabled={!!busy}>
            <Trash2 className="h-4 w-4" /> {a.delete}
          </Button>
        )}
      </div>
    </form>
  );
}
