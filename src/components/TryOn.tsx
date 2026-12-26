/* Essayage : composer sa tenue avec les pièces de la boutique, portées par le
   mannequin de l'essayage. Les articles, prix, tailles et noms viennent du
   catalogue du site (même source que #shop). L'aperçu montre la pièce principale
   portée (manteau/veste, puis haut, puis sac) ; les autres pièces sont listées.
   Les photos du mannequin sont générées : elles représentent les pièces à titre
   indicatif. Section de démonstration : aucune commande n'est envoyée. */
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import type { Catalog, CatalogProduct, Lang } from "../../shared/store";

/* Mannequin de base et photos habillées, générées sur ce mannequin.
   Une pièce par zone sur le mannequin : manteau/veste, haut, sac.
   Une combinaison = clé « manteau-haut-sac » (none si absent). Seules les
   combinaisons générées sont listées ; sinon l'aperçu repasse sur la plus proche
   et indique les pièces non visibles. La pièce « Tailored Wool Blazer » n'a pas
   d'aperçu : sa photo produit du catalogue est un bomber. Il est donc retiré
   de la section (HIDDEN_IDS). */
const BASE_IMG = "/tryon/none-none-none.webp";
const SLOT: Record<string, "outer" | "top" | "bag" | "bottom"> = {
  "wool-coat": "outer",
  "double-trench": "outer",
  "leather-jacket": "outer",
  "silk-shirt": "top",
  "cashmere-turtle": "top",
  "loomed-cardigan": "top",
  "leather-tote": "bag",
  "pleated-skirt": "bottom",
};
/* produits du catalogue retirés de la section (pas de photo habillée) */
const HIDDEN_IDS = ["wool-blazer"];
const KEY: Record<string, string> = {
  "wool-coat": "coat",
  "double-trench": "trench",
  "leather-jacket": "jacket",
  "silk-shirt": "shirt",
  "cashmere-turtle": "turtle",
  "loomed-cardigan": "cardigan",
  "leather-tote": "tote",
  "pleated-skirt": "skirt",
};
/* combinaisons disponibles dans public/tryon/ */
const AVAILABLE = new Set([
  "none-none-none",
  "coat-none-none", "trench-none-none", "jacket-none-none",
  "none-shirt-none", "none-turtle-none", "none-cardigan-none",
  "none-none-tote",
  "coat-shirt-none", "coat-turtle-none", "coat-cardigan-none",
  "trench-shirt-none", "trench-turtle-none", "trench-cardigan-none",
  "jacket-shirt-none", "jacket-turtle-none", "jacket-cardigan-none",
  "coat-none-tote",
  "none-shirt-tote", "none-turtle-tote", "none-cardigan-tote",
  "trench-none-tote", "jacket-none-tote",
  "coat-shirt-tote", "coat-turtle-tote", "coat-cardigan-tote",
  "trench-shirt-tote", "trench-turtle-tote", "trench-cardigan-tote",
  "jacket-shirt-tote", "jacket-turtle-tote", "jacket-cardigan-tote",
  "none-none-none-skirt", "none-shirt-none-skirt", "none-turtle-none-skirt", "coat-none-none-skirt",
  "trench-none-none-skirt", "jacket-none-none-skirt", "none-none-tote-skirt",
  "coat-shirt-none-skirt", "none-cardigan-none-skirt", "coat-turtle-none-skirt",
  "trench-shirt-none-skirt", "trench-turtle-none-skirt", "jacket-shirt-none-skirt", "jacket-turtle-none-skirt",
  "none-turtle-tote-skirt", "none-shirt-tote-skirt",
  "coat-cardigan-none-skirt", "trench-cardigan-none-skirt", "jacket-cardigan-none-skirt",
  "coat-none-tote-skirt", "trench-none-tote-skirt", "jacket-none-tote-skirt", "none-cardigan-tote-skirt",
  "coat-shirt-tote-skirt", "coat-turtle-tote-skirt",
  "coat-cardigan-tote-skirt", "trench-shirt-tote-skirt", "trench-turtle-tote-skirt", "trench-cardigan-tote-skirt",
  "jacket-shirt-tote-skirt", "jacket-turtle-tote-skirt", "jacket-cardigan-tote-skirt",
]);

/* Textes de la section (français, comme le cahier des charges) */
const COPY = {
  kicker: "Essayage",
  title: ["Composez ", "votre tenue"],
  intro:
    "Choisissez les pièces de la boutique : le mannequin les porte en aperçu. Ajoutez autant de pièces que vous voulez.",
  demo: "Démonstration — aucune commande n'est envoyée",
  loading: "Chargement du catalogue…",
  failed: "Le catalogue est momentanément indisponible.",
  railTitle: "Les pièces",
  railHint: "Ajoutez autant de pièces que vous voulez à votre tenue.",
  prev: "Précédent",
  next: "Suivant",
  pick: "Ajouter à ma tenue",
  picked: "Dans ma tenue",
  unpick: "Retirer",
  addOne: "+ Panier",
  soldOut: "Épuisé",
  size: "Taille",
  clear: "Vider la tenue",
  stageTitle: "Aperçu",
  visible: (names: string) => `Sur le mannequin : ${names}.`,
  hidden: (names: string) => `Non visibles sur cet aperçu : ${names}.`,
  replaced: (oldName: string, newName: string) =>
    `${newName} remplace ${oldName} : une seule pièce par zone sur le mannequin.`,
  replaceAsk: (oldName: string, newName: string) =>
    `${newName} remplacerait ${oldName} (une seule pièce par zone). Remplacer ?`,
  replaceYes: "Oui, remplacer",
  replaceNo: "Garder ma pièce",
  mannequinNote: "Mannequin et pièces générés à titre indicatif.",
  turnHint: "Glissez sur l'image pour tourner le mannequin (flèches du clavier aussi).",
  turnLabel: "Rotation du mannequin",
  noTurn:
    "Rotation à 360° indisponible avec cette tenue : elle est disponible pour le mannequin seul, le manteau, le trench, la veste ou la chemise seule. Vue de face.",
  empty: "Votre tenue est vide. Ajoutez une pièce depuis la liste pour la voir sur le mannequin.",
  composeTitle: "Ma tenue",
  composeHint: "Modifiez la taille de chaque pièce, ou retirez-la.",
  count: (n: number) => (n === 1 ? "1 pièce" : `${n} pièces`),
  total: "Total de la tenue",
  addOutfit: "Ajouter la tenue au panier",
  bagTitle: "Panier d'essayage",
  bagEmpty: "Votre panier d'essayage est vide.",
  remove: "Retirer",
  sum: "Total",
  checkout: "Commander (démo)",
  groupDefault: "Pièces",
  confirmTitle: "Commande de démonstration",
  confirmText: "Aucune commande n'a été envoyée : cette section est une démonstration.",
  confirmRef: "Référence fictive",
  added: (name: string) => `${name} ajouté au panier`,
  outfitAdded: "Tenue ajoutée au panier",
  noPiece: "Aucune pièce disponible à ajouter.",
  soldOutSkipped: "Les pièces épuisées ont été exclues de la tenue.",
};

type Line = {
  uid: number;
  group: string | null;
  id: string;
  size: string;
  price: number;
};

/* combinaisons avec vues 90° et 180° (public/tryon/rot/) */
const ROT = new Set(["none-none-none", "coat-none-none", "trench-none-none", "jacket-none-none", "none-shirt-none"]);

/* Mannequin tournant : 16 vues, un pas de 22,5°, une barre de 16 segments.
   Pas de fondu : une seule image à la fois.
   0° = vue de face (image de la tenue), 90° = profil, 180° = dos. */
const STEP = 22.5;
const SEGMENTS = 16;
const viewSrc = (key: string, i: number, front: string) => {
  if (i === 0) return front;
  if (i === 4) return `/tryon/rot/${key}-r90.webp`;
  if (i === 8) return `/tryon/rot/${key}-r180.webp`;
  return `/tryon/rot/${key}-v${String(Math.round(i * STEP * 10)).padStart(4, "0")}.webp`;
};
const mod16 = (n: number) => ((n % SEGMENTS) + SEGMENTS) % SEGMENTS;

function Turntable({
  rotKey,
  front,
  alt,
  children,
  turnHint,
  turnLabel,
  noTurn,
}: {
  rotKey: string | null;
  front: string;
  alt: string;
  children?: React.ReactNode;
  turnHint: string;
  turnLabel: string;
  noTurn: string;
}) {
  const [idx, setIdx] = useState(0);
  const drag = useRef<{ x: number; i: number; w: number } | null>(null);
  const turnable = rotKey !== null && ROT.has(rotKey);
  const frames = turnable
    ? Array.from({ length: SEGMENTS }, (_, i) => viewSrc(rotKey as string, i, front))
    : [front];
  const cur = turnable ? idx : 0;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!turnable) return;
    drag.current = { x: e.clientX, i: idx, w: e.currentTarget.clientWidth || 1 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    setIdx(mod16(drag.current.i - Math.round((dx * SEGMENTS) / drag.current.w)));
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!turnable) return;
    if (e.key === "ArrowLeft") setIdx((i) => mod16(i - 1));
    if (e.key === "ArrowRight") setIdx((i) => mod16(i + 1));
  };

  return (
    <div>
      <div
        role={turnable ? "slider" : undefined}
        aria-label={turnable ? turnLabel : undefined}
        aria-valuemin={turnable ? 0 : undefined}
        aria-valuemax={turnable ? SEGMENTS - 1 : undefined}
        aria-valuenow={turnable ? cur : undefined}
        aria-valuetext={turnable ? `${cur * STEP}°` : undefined}
        tabIndex={turnable ? 0 : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className={`relative mx-auto aspect-[3/4] w-full max-w-[220px] select-none overflow-hidden bg-tint sm:max-w-[380px] lg:max-w-[440px] ${
          turnable ? "cursor-grab touch-pan-y active:cursor-grabbing" : ""
        }`}
      >
        <img
          src={frames[cur]}
          alt={alt}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {children}
      </div>
      {turnable ? (
        <div className="mt-3">
          <div role="group" aria-label={turnLabel} className="mx-auto flex w-full max-w-[220px] gap-[2px] sm:max-w-[380px] lg:max-w-[440px]">
            {Array.from({ length: SEGMENTS }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`${turnLabel} : ${i * STEP}°`}
                aria-pressed={i === cur}
                className={`h-2.5 flex-1 transition-colors duration-200 ${
                  i === cur ? "bg-accent" : "bg-ink/20 hover:bg-ink/40"
                }`}
              />
            ))}
          </div>
          <p className="mt-2 font-sans text-[11px] text-ink/60">
            {turnHint} <span className="tabular-nums">({cur * STEP}°)</span>
          </p>
        </div>
      ) : (
        <p className="mt-3 font-sans text-[11px] text-ink/60">{noTurn}</p>
      )}
    </div>
  );
}

export default function TryOn({
  catalog,
  failed,
  lang,
  money,
}: {
  catalog: Catalog | null;
  failed: boolean;
  lang: Lang;
  money: (v: number) => string;
}) {
  const products = (catalog?.products ?? []).filter((p) => !HIDDEN_IDS.includes(p.id));
  const byId = Object.fromEntries(products.map((p) => [p.id, p])) as Record<string, CatalogProduct>;

  const [picks, setPicks] = useState<string[]>([]);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [bag, setBag] = useState<Line[]>([]);
  const [notice, setNotice] = useState("");
  /* ajout d'une pièce dans une zone déjà occupée : confirmation avant remplacement */
  const [pending, setPending] = useState<{ add: string; replace: string } | null>(null);
  const [confirmRef, setConfirmRef] = useState<string | null>(null);
  const uidRef = useRef(1);
  const railRef = useRef<HTMLDivElement>(null);

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const name = (p: CatalogProduct) => p.name[lang];
  const sizeOf = (p: CatalogProduct) => sizes[p.id] ?? p.sizes[0] ?? "";

  const picked = picks.map((id) => byId[id]).filter((p): p is CatalogProduct => !!p);
  const total = picked.reduce((s, p) => s + p.price, 0);
  // une pièce par zone : le premier choix de la zone (avec photo) est affiché
  const ZONES = ["outer", "top", "bag", "bottom"] as const;
  const zoneItems = ZONES.map((zone) => picks.find((id) => SLOT[id] === zone));
  const k = (id?: string) => (id ? KEY[id] : "none");
  // clé d'image : manteau-haut-sac, suivie de -skirt si la jupe est portée
  const keyOf = (ids: (string | undefined)[]) =>
    `${k(ids[0])}-${k(ids[1])}-${k(ids[2])}${ids[3] ? `-${k(ids[3])}` : ""}`;
  // on garde la plus grande combinaison disponible ; sinon on retire des pièces
  // (à nombre égal, on garde d'abord le manteau, puis le haut, le sac, la jupe)
  const masks = Array.from({ length: 16 }, (_, i) => i)
    .sort((a, b) => popcount(b) - popcount(a) || b - a);
  function popcount(m: number) {
    let c = 0;
    for (let x = m; x; x >>= 1) c += x & 1;
    return c;
  }
  const chosenIds = masks
    .map((m) => ZONES.map((_, j) => (m & (8 >> j) ? zoneItems[j] : undefined)))
    .find((ids, idx) => {
      const m = masks[idx];
      return ZONES.every((_, j) => !(m & (8 >> j)) || ids[j]) && AVAILABLE.has(keyOf(ids));
    }) ?? [undefined, undefined, undefined, undefined];
  const chosen = chosenIds;
  const shownKey = keyOf(chosen);
  const shownIds = chosen.filter((x): x is string => !!x);
  const visibleNames = picked.filter((p) => shownIds.includes(p.id)).map(name);
  const hiddenNames = picked.filter((p) => !shownIds.includes(p.id)).map(name);
  const imgSrc = picks.length === 0 ? BASE_IMG : `/tryon/${shownKey}.webp`;

  const toggle = (id: string) => {
    setPending(null);
    if (picks.includes(id)) {
      setPicks((p) => p.filter((x) => x !== id));
      setNotice("");
      return;
    }
    const zone = SLOT[id];
    const old = zone ? picks.find((x) => SLOT[x] === zone) : undefined;
    if (old && byId[old] && byId[id]) {
      /* rien n'est remplacé sans accord de l'utilisateur */
      setPending({ add: id, replace: old });
      setNotice("");
      return;
    }
    setPicks((p) => [...p, id]);
    setNotice("");
  };

  const confirmReplace = () => {
    if (!pending) return;
    const zone = SLOT[pending.add];
    setPicks((p) => [...p.filter((x) => !zone || SLOT[x] !== zone), pending.add]);
    if (byId[pending.replace] && byId[pending.add])
      setNotice(COPY.replaced(name(byId[pending.replace]), name(byId[pending.add])));
    setPending(null);
  };

  const scrollRail = (dir: 1 | -1) => {
    const r = railRef.current;
    if (!r) return;
    r.scrollBy({ left: dir * r.clientWidth * 0.8, behavior: reduceMotion() ? "auto" : "smooth" });
  };

  const addLine = (p: CatalogProduct, group: string | null): Line => ({
    uid: uidRef.current++,
    group,
    id: p.id,
    size: sizeOf(p),
    price: p.price,
  });

  const addOne = (p: CatalogProduct) => {
    setBag((b) => [...b, addLine(p, null)]);
    setNotice(COPY.added(name(p)));
  };

  const addOutfit = () => {
    const available = picked.filter((p) => !p.soldOut);
    if (!available.length) {
      setNotice(COPY.noPiece);
      return;
    }
    const n = new Set(bag.map((l) => l.group).filter(Boolean)).size + 1;
    const group = `Tenue n°${n}`;
    setBag((b) => [...b, ...available.map((p) => addLine(p, group))]);
    setNotice(available.length < picked.length ? COPY.soldOutSkipped : COPY.outfitAdded);
  };

  const removeLine = (uid: number) => setBag((b) => b.filter((l) => l.uid !== uid));

  const checkout = () => {
    if (!bag.length) return;
    // TODO: brancher le backend et le paiement. Ce bouton n'envoie rien.
    setConfirmRef(`ESS-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now().toString().slice(-4)}`);
    setBag([]);
  };

  const bagTotal = bag.reduce((s, l) => s + l.price, 0);
  const groups = bag.reduce<Record<string, Line[]>>((acc, l) => {
    const g = l.group ?? COPY.groupDefault;
    (acc[g] ??= []).push(l);
    return acc;
  }, {});

  const sizeSelect = (p: CatalogProduct, className = "") =>
    p.sizes.length ? (
      <select
        aria-label={`${COPY.size} — ${name(p)}`}
        value={sizeOf(p)}
        onChange={(e) => setSizes((s) => ({ ...s, [p.id]: e.target.value }))}
        className={`h-9 border border-line/25 bg-page px-2 font-sans text-[12px] ${className}`}
      >
        {p.sizes.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    ) : null;

  if (!catalog) {
    return (
      <section id="essayage" className="border-t border-line/10 bg-tint/40">
        <div className="mx-auto max-w-[1600px] px-5 py-16 font-sans text-sm text-ink/60 sm:ps-[90px] md:px-10 md:ps-[102px]">
          {failed ? COPY.failed : COPY.loading}
        </div>
      </section>
    );
  }

  return (
    <section id="essayage" className="border-t border-line/10 bg-tint/40">
      <div className="mx-auto max-w-[1600px] px-5 py-16 sm:ps-[90px] md:px-10 md:ps-[102px] md:py-24">
        {/* en-tête */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-3 font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-ink/60">
              <span className="h-px w-8 bg-ink/30" /> {COPY.kicker}
            </p>
            <h2 className="mt-4 font-display text-5xl font-light leading-[0.95] sm:text-7xl">
              {COPY.title[0]}
              <span className="lux-gold-text italic text-accent">{COPY.title[1]}</span>
            </h2>
          </div>
          <div className="max-w-md">
            <p className="font-sans text-sm font-light leading-relaxed text-ink/70">{COPY.intro}</p>
            <p className="mt-3 inline-block border border-accent/40 px-3 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              {COPY.demo}
            </p>
          </div>
        </div>

        {/* aperçu + ma tenue */}
        <div className="mt-12 grid scroll-mt-28 gap-8 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)_minmax(0,320px)] lg:items-start lg:gap-8">
          <div className="border border-line/12 bg-page p-5 md:p-7 lg:order-2 lg:p-6">
            <div className="mb-5">
              <h3 className="font-display text-3xl font-light">{COPY.stageTitle}</h3>
            </div>

            <Turntable
              rotKey={picks.length === 0 ? "none-none-none" : shownKey}
              front={imgSrc}
              alt={picks.length === 0 ? "Mannequin de l'essayage" : `Mannequin : ${visibleNames.join(", ") || "tenue de base"}`}
              turnHint={COPY.turnHint}
              turnLabel={COPY.turnLabel}
              noTurn={COPY.noTurn}
            >
              {picks.length === 0 && (
                <div className="absolute inset-x-4 bottom-4 bg-page/90 p-4 text-center font-sans text-[13px] text-ink/70">
                  {COPY.empty}
                </div>
              )}
            </Turntable>
            <div className="mt-4 grid gap-1 font-sans text-[12px] text-ink/60">
              {visibleNames.length > 0 && <p>{COPY.visible(visibleNames.join(", "))}</p>}
              {hiddenNames.length > 0 && <p className="text-accent">{COPY.hidden(hiddenNames.join(", "))}</p>}
              <p>{COPY.mannequinNote}</p>
            </div>
          </div>

        {/* les pièces : n'importe lesquelles, en quantité libre */}
        <div className="min-w-0 lg:order-1">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h3 className="font-display text-3xl font-light">{COPY.railTitle}</h3>
              <p className="mt-1 font-sans text-[12px] text-ink/60">{COPY.railHint}</p>
              {pending && byId[pending.add] && byId[pending.replace] && (
                <div role="alertdialog" aria-live="assertive" className="mt-4 border border-accent bg-page p-4">
                  <p className="font-sans text-[13px] text-ink">
                    {COPY.replaceAsk(name(byId[pending.replace]), name(byId[pending.add]))}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={confirmReplace}
                      className="rounded-full bg-accent px-4 py-2 font-sans text-[12px] font-semibold text-contrast"
                    >
                      {COPY.replaceYes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPending(null)}
                      className="rounded-full border border-ink/30 px-4 py-2 font-sans text-[12px] font-semibold text-ink"
                    >
                      {COPY.replaceNo}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => scrollRail(-1)}
                aria-label={COPY.prev}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 transition-all duration-500 hover:bg-ink hover:text-contrast"
              >
                <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail(1)}
                aria-label={COPY.next}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 transition-all duration-500 hover:bg-ink hover:text-contrast"
              >
                <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
              </button>
            </div>
          </div>
          <div ref={railRef} className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 lg:h-[520px] lg:snap-none lg:flex-col lg:gap-3 lg:overflow-x-visible lg:overflow-y-auto lg:pb-0 lg:pe-2">
            {products.map((p) => {
              const inOutfit = picks.includes(p.id);
              return (
                <article
                  key={p.id}
                  className={`group w-[150px] shrink-0 snap-start border bg-page transition-colors duration-500 sm:w-[230px] lg:flex lg:w-full lg:gap-4 ${
                    inOutfit ? "border-accent" : "border-line/12"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    aria-pressed={inOutfit}
                    aria-label={`${inOutfit ? COPY.unpick : COPY.pick} : ${name(p)}`}
                    className="block aspect-[3/4] w-full shrink-0 overflow-hidden bg-tint lg:w-[104px]"
                  >
                    <img
                      src={p.front}
                      alt={name(p)}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </button>
                  <div className="grid content-center gap-2 p-3 sm:p-4 lg:min-w-0 lg:flex-1 lg:p-3">
                    <p className="font-sans text-[13px] font-semibold">{name(p)}</p>
                    <p className="font-sans text-[12px] text-accent">{money(p.price)}</p>
                    {p.soldOut ? (
                      <span className="font-sans text-[11px] uppercase tracking-[0.12em] text-ink/50">{COPY.soldOut}</span>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggle(p.id)}
                          aria-pressed={inOutfit}
                          className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${
                            inOutfit
                              ? "border-accent bg-accent text-white"
                              : "border-line/25 hover:bg-ink hover:text-contrast"
                          }`}
                        >
                          {inOutfit ? `✓ ${COPY.picked}` : COPY.pick}
                        </button>
                        <button
                          type="button"
                          onClick={() => addOne(p)}
                          className="font-sans text-[11px] underline underline-offset-4 hover:text-accent"
                        >
                          {COPY.addOne}
                        </button>
                      </div>
                    )}
                    {sizeSelect(p)}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

          <div className="border border-line/12 bg-page p-5 md:p-7 lg:order-3">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-display text-3xl font-light">{COPY.composeTitle}</h3>
                <p className="mt-1 font-sans text-[12px] text-ink/60">
                  {COPY.composeHint} · {COPY.count(picked.length)}
                </p>
              </div>
              {picked.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPicks([])}
                  className="font-sans text-[11px] underline underline-offset-4 hover:text-accent"
                >
                  {COPY.clear}
                </button>
              )}
            </div>

            <div className="grid gap-3">
              {picked.map((p) => (
                <div key={p.id} className="grid grid-cols-[64px_1fr] items-center gap-4 border border-line/12 bg-tint/50 p-3">
                  <div className="h-20 w-16 overflow-hidden bg-page">
                    <img src={p.front} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-sans text-[13px] font-semibold">{name(p)}</p>
                        <p className="font-sans text-[12px] text-accent">{money(p.price)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggle(p.id)}
                        aria-label={`${COPY.unpick} : ${name(p)}`}
                        className="flex shrink-0 items-center gap-1 font-sans text-[11px] text-ink/70 underline underline-offset-4 hover:text-ink"
                      >
                        <X className="h-3 w-3" /> {COPY.unpick}
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      {sizeSelect(p)}
                      {p.soldOut && <span className="font-sans text-[11px] uppercase tracking-[0.12em] text-ink/50">{COPY.soldOut}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-baseline justify-between border-t border-line/15 pt-4">
              <span className="font-sans text-[12px] uppercase tracking-[0.2em] text-ink/60">{COPY.total}</span>
              <strong className="font-display text-3xl font-light text-accent">{money(total)}</strong>
            </div>
            <button
              type="button"
              onClick={addOutfit}
              disabled={picked.length === 0}
              className="mt-5 flex h-12 w-full items-center justify-between bg-ink px-5 font-sans text-[12px] font-semibold uppercase tracking-[0.18em] text-contrast transition-colors duration-500 hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-ink"
            >
              <span>{COPY.addOutfit}</span>
              <span aria-hidden="true">+</span>
            </button>
          </div>
        </div>

        {/* panier d'essayage (démonstration, séparé du panier de la boutique) */}
        <div className="mt-16 border border-line/12 bg-page p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h3 className="font-display text-3xl font-light">
              {COPY.bagTitle}
              <span className="ms-3 font-sans text-[12px] text-ink/50">({bag.length})</span>
            </h3>
            <p aria-live="polite" className="font-sans text-[12px] text-ink/60">
              {notice}
            </p>
          </div>

          {confirmRef && (
            <div role="status" className="mt-6 flex items-start gap-4 border border-accent/40 bg-tint/60 p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-contrast">
                <Check className="h-4 w-4" />
              </span>
              <div className="flex-1">
                <p className="font-display text-xl font-light">{COPY.confirmTitle}</p>
                <p className="mt-1 font-sans text-[13px] text-ink/70">{COPY.confirmText}</p>
                <p className="mt-2 font-sans text-[12px] text-ink/60">
                  {COPY.confirmRef} : <span className="font-semibold text-accent">{confirmRef}</span>
                </p>
              </div>
              <button type="button" onClick={() => setConfirmRef(null)} aria-label="Fermer" className="text-ink/60 hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {bag.length === 0 ? (
            <p className="mt-6 font-sans text-[13px] text-ink/60">{COPY.bagEmpty}</p>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
              <div className="grid gap-5">
                {Object.entries(groups).map(([g, lines]) => (
                  <div key={g}>
                    {g !== COPY.groupDefault && (
                      <p className="mb-2 font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-accent">{g}</p>
                    )}
                    <ul className="grid gap-2">
                      {lines.map((l) => {
                        const p = byId[l.id];
                        if (!p) return null;
                        return (
                          <li key={l.uid} className="flex items-center gap-4 border border-line/12 bg-tint/40 p-3">
                            <div className="h-16 w-12 shrink-0 overflow-hidden bg-page">
                              <img src={p.front} alt="" loading="lazy" className="h-full w-full object-cover" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-sans text-[13px] font-semibold">{name(p)}</p>
                              {l.size && <p className="font-sans text-[12px] text-ink/60">{`${COPY.size} ${l.size}`}</p>}
                              <p className="font-sans text-[12px] text-accent">{money(l.price)}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeLine(l.uid)}
                              className="font-sans text-[12px] text-ink/60 underline underline-offset-4 hover:text-ink"
                            >
                              {COPY.remove}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="flex flex-col justify-between gap-5 border border-line/12 bg-tint/50 p-5">
                <div className="flex items-baseline justify-between">
                  <span className="font-sans text-[12px] uppercase tracking-[0.2em] text-ink/60">{COPY.sum}</span>
                  <strong className="font-display text-2xl font-light text-accent">{money(bagTotal)}</strong>
                </div>
                <button
                  type="button"
                  onClick={checkout}
                  className="flex h-12 w-full items-center justify-center bg-ink font-sans text-[12px] font-semibold uppercase tracking-[0.18em] text-contrast transition-colors duration-500 hover:bg-accent hover:text-white"
                >
                  {COPY.checkout}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
