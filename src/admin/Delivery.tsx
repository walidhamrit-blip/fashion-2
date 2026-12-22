/* Delivery fee per city and the free-delivery threshold. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { AdminCity, Lang } from "../../shared/store";
import type { AdminCopy } from "./copy";
import { adminApi, Button, Card, errorText, inputClass, Label, Message, send, toCents, toDollars } from "./lib";

type Props = { a: AdminCopy; lang: Lang };
type Draft = { nameAr: string; nameEn: string; fee: string; active: boolean; position: number };

const blank: Draft = { nameAr: "", nameEn: "", fee: "", active: true, position: 0 };
const toDraft = (c: AdminCity): Draft => ({
  nameAr: c.name.ar,
  nameEn: c.name.en,
  fee: toDollars(c.fee),
  active: c.active,
  position: c.position,
});

export default function Delivery({ a, lang }: Props) {
  const [cities, setCities] = useState<AdminCity[] | null>(null);
  const [freeOver, setFreeOver] = useState<string | null>(null);
  const [adding, setAdding] = useState<Draft>(blank);
  const [message, setMessage] = useState<{ tone: "info" | "error"; text: string } | null>(null);

  const fail = useCallback((e: unknown) => setMessage({ tone: "error", text: errorText(a, e) }), [a]);
  const done = () => setMessage({ tone: "info", text: a.saved });

  const load = useCallback(async () => {
    try {
      const [list, settings] = await Promise.all([
        adminApi<AdminCity[]>("cities"),
        adminApi<{ freeDeliveryOver: number | null }>("settings"),
      ]);
      setCities(list);
      setFreeOver(settings.freeDeliveryOver === null ? "" : toDollars(settings.freeDeliveryOver));
    } catch (e) {
      fail(e);
    }
  }, [fail]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveThreshold(e: FormEvent) {
    e.preventDefault();
    const text = (freeOver ?? "").trim();
    const cents = text === "" ? null : toCents(text);
    if (text !== "" && !cents) return setMessage({ tone: "error", text: a.errors.invalid(a.delivery.freeLabel) });
    try {
      await send("PUT", "settings", { freeDeliveryOver: cents });
      done();
    } catch (err) {
      fail(err);
    }
  }

  async function saveCity(draft: Draft, id?: number) {
    const fee = toCents(draft.fee);
    if (fee === null) return setMessage({ tone: "error", text: a.errors.invalid(a.delivery.fee) });
    const body = { name: { ar: draft.nameAr, en: draft.nameEn }, fee, active: draft.active, position: draft.position };
    try {
      if (id) await send("PUT", `cities/${id}`, body);
      else {
        await send("POST", "cities", { ...body, position: Math.max(0, ...(cities ?? []).map((c) => c.position)) + 1 });
        setAdding(blank);
      }
      await load();
      done();
    } catch (e) {
      fail(e);
    }
  }

  async function removeCity(city: AdminCity) {
    if (!window.confirm(a.delivery.confirmDelete(city.name[lang]))) return;
    try {
      await send("DELETE", `cities/${city.id}`);
      await load();
    } catch (e) {
      fail(e);
    }
  }

  return (
    <div className="space-y-5">
      {message && <Message tone={message.tone}>{message.text}</Message>}

      <Card>
        <h2 className="font-display text-2xl">{a.delivery.freeTitle}</h2>
        <p className="mt-1 font-sans text-[13px] text-ink/60">{a.delivery.freeHint}</p>
        <form onSubmit={saveThreshold} className="mt-3 flex flex-wrap items-end gap-3">
          <Label text={a.delivery.freeLabel}>
            <input name="freeOver" inputMode="decimal" dir="ltr" value={freeOver ?? ""} disabled={freeOver === null} onChange={(e) => setFreeOver(e.target.value)} className={`${inputClass} !w-48`} />
          </Label>
          <Button type="submit" variant="primary" disabled={freeOver === null}>{a.save}</Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-display text-2xl">{a.delivery.citiesTitle}</h2>
        {!cities && <Message>{a.loading}</Message>}
        <ul className="mt-3 divide-y divide-line/10">
          {cities?.map((c) => (
            <CityRow key={`${c.id}-${c.name.ar}-${c.name.en}-${c.fee}-${c.active}`} a={a} initial={toDraft(c)} onSave={(d) => saveCity(d, c.id)} onDelete={() => removeCity(c)} />
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveCity(adding);
          }}
          className="mt-4 grid grid-cols-2 items-end gap-3 border-t border-line/10 pt-4 md:grid-cols-[1fr_1fr_8rem_auto]"
        >
          <Label text={a.delivery.nameAr}>
            <input name="newNameAr" dir="rtl" lang="ar" value={adding.nameAr} onChange={(e) => setAdding({ ...adding, nameAr: e.target.value })} className={inputClass} />
          </Label>
          <Label text={a.delivery.nameEn}>
            <input name="newNameEn" dir="ltr" lang="en" value={adding.nameEn} onChange={(e) => setAdding({ ...adding, nameEn: e.target.value })} className={inputClass} />
          </Label>
          <Label text={a.delivery.fee}>
            <input name="newFee" inputMode="decimal" dir="ltr" value={adding.fee} onChange={(e) => setAdding({ ...adding, fee: e.target.value })} className={inputClass} />
          </Label>
          <Button type="submit" variant="primary">
            <Plus className="h-4 w-4" /> {a.delivery.addCity}
          </Button>
        </form>
      </Card>
    </div>
  );
}

function CityRow({ a, initial, onSave, onDelete }: { a: AdminCopy; initial: Draft; onSave: (d: Draft) => void; onDelete: () => void }) {
  const [draft, setDraft] = useState(initial);
  const changed = JSON.stringify(draft) !== JSON.stringify(initial);
  return (
    <li>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
        }}
        className="grid grid-cols-2 items-center gap-2 py-3 md:grid-cols-[1fr_1fr_8rem_auto_auto_auto]"
      >
        <input aria-label={a.delivery.nameAr} dir="rtl" lang="ar" value={draft.nameAr} onChange={(e) => setDraft({ ...draft, nameAr: e.target.value })} className={inputClass} />
        <input aria-label={a.delivery.nameEn} dir="ltr" lang="en" value={draft.nameEn} onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })} className={inputClass} />
        <input aria-label={a.delivery.fee} inputMode="decimal" dir="ltr" value={draft.fee} onChange={(e) => setDraft({ ...draft, fee: e.target.value })} className={inputClass} />
        <label className="flex items-center gap-2 font-sans text-[13px]">
          <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} className="h-5 w-5 accent-[var(--c-accent)]" />
          {a.delivery.active}
        </label>
        <Button type="submit" variant={changed ? "primary" : "outline"} disabled={!changed}>{a.save}</Button>
        <Button variant="danger" onClick={onDelete} aria-label={`${a.delete} — ${draft.nameEn || draft.nameAr}`}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </form>
    </li>
  );
}
