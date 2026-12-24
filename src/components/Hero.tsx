/* Shop-by-look hero, built on the Wexora studio's storefront: a runway of three
   looks (the current one centred, its neighbours set back). Each look shows only
   the catalogue pieces that are actually worn in its photograph. The photograph
   takes most of the space; the pieces stay compact. Colours follow the site theme. */
import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play, Plus } from "lucide-react";
import type { CatalogProduct } from "../../shared/store";
import type { Copy, Lang } from "../i18n";

const LOCAL = (name: string) => `/images/${name}`;

type Scene = {
  key: "one" | "two" | "three";
  alt: "wool" | "trench" | "leather";
  img: string;
  /* catalogue pieces visible in this photograph, each with a thumbnail cropped
     from that same photograph so the tile shows exactly the garment worn in it */
  pieces: { id: string; thumb: string }[];
};

const CROP = (name: string) => `/images/looks/${name}.jpg`;

const SCENES: Scene[] = [
  {
    key: "one",
    alt: "wool",
    img: LOCAL("look-a-wool.jpg"),
    pieces: [
      { id: "wool-coat", thumb: CROP("a-wool-coat") },
      { id: "silk-shirt", thumb: CROP("a-silk-shirt") },
      { id: "leather-tote", thumb: CROP("a-leather-tote") },
    ],
  },
  {
    key: "two",
    alt: "trench",
    img: LOCAL("look-b-trench.jpg"),
    pieces: [
      { id: "double-trench", thumb: CROP("b-double-trench") },
      { id: "cashmere-turtle", thumb: CROP("b-cashmere-turtle") },
      { id: "leather-tote", thumb: CROP("b-leather-tote") },
    ],
  },
  {
    key: "three",
    alt: "leather",
    img: LOCAL("look-c-leather.jpg"),
    pieces: [
      { id: "leather-jacket", thumb: CROP("c-leather-jacket") },
      { id: "loomed-cardigan", thumb: CROP("c-loomed-cardigan") },
      { id: "silk-shirt", thumb: CROP("c-silk-shirt") },
    ],
  },
];

type HeroProps = {
  t: Copy;
  lang: Lang;
  products: CatalogProduct[];
  onAdd: (p: CatalogProduct) => void;
};

export default function Hero({ t, lang, products, onAdd }: HeroProps) {
  const [current, setCurrent] = useState(0);
  const count = SCENES.length;
  const go = (i: number) => setCurrent(((i % count) + count) % count);

  /* automatic scrolling: the runway advances every few seconds, pauses while the
     pointer or keyboard focus is on it, and stays still for reduced motion */
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = !playing || hovered || focused;
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setCurrent((c) => (c + 1) % count), 6000);
    return () => window.clearInterval(id);
  }, [paused, current, count]);

  const piecesFor = (i: number) =>
    SCENES[i].pieces
      .map((piece) => {
        const product = products.find((p) => p.id === piece.id);
        return product ? { product, thumb: piece.thumb } : null;
      })
      .filter((x): x is { product: CatalogProduct; thumb: string } => x !== null);

  const pieces = piecesFor(current);
  const total = pieces.reduce((sum, { product }) => sum + product.price, 0);
  const scene = SCENES[current];
  const copy = t.hero[scene.key];

  return (
    <section id="top" className="relative bg-page text-ink">
      <div className="mx-auto grid max-w-[1800px] grid-cols-1 gap-8 px-5 pb-12 pt-28 sm:px-10 lg:grid-cols-[68fr_32fr] lg:items-end lg:gap-14 lg:px-[60px] lg:pb-12 lg:pt-32">
        {/* ------------------------------ runway ------------------------------- */}
        <div
          className="relative"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
          }}
        >
          <div className="relative isolate h-[clamp(380px,60svh,600px)] overflow-hidden lg:h-[clamp(520px,92svh,940px)]">
            {SCENES.map((s, i) => {
              const rel = (i - current + count) % count; // 0 centre, 1 next, 2 previous
              const side = rel === 0 ? 0 : rel === 1 ? 1 : -1;
              const centre = side === 0;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => go(i)}
                  disabled={centre}
                  aria-label={`${t.hero.alt[s.alt]}`}
                  aria-current={centre}
                  style={{
                    transform: centre ? "translate(0, 0) scale(1)" : `translate(${side * 64}%, -4%) scale(.5)`,
                    opacity: centre ? 1 : 0.7,
                    zIndex: centre ? 2 : 1,
                    filter: centre ? "none" : "saturate(.75)",
                  }}
                  className="absolute bottom-0 start-[8%] h-full w-[84%] cursor-pointer overflow-hidden transition-[transform,opacity,filter] duration-[800ms] ease-luxe disabled:cursor-default"
                >
                  <img src={s.img} alt={t.hero.alt[s.alt]} className="h-full w-full object-cover object-[50%_25%]" />
                </button>
              );
            })}
          </div>

          {/* switch */}
          <div className="mt-5 flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => go(current - 1)}
              aria-label="Previous look"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line/30 transition-colors hover:border-accent hover:text-accent"
            >
              <ArrowRight className="h-4 w-4 rotate-180 rtl:rotate-0" />
            </button>
            <div className="flex items-center gap-2">
              {SCENES.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${i + 1}`}
                  aria-current={i === current}
                  className="flex h-6 w-6 items-center justify-center"
                >
                  <span
                    className={`block h-1.5 w-1.5 rounded-full transition-all duration-500 ${
                      i === current ? "scale-125 bg-accent" : "bg-ink/25"
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => go(current + 1)}
              aria-label="Next look"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line/30 transition-colors hover:border-accent hover:text-accent"
            >
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => setPlaying((v) => !v)}
              aria-label={playing ? "Pause" : "Play"}
              aria-pressed={!playing}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line/30 transition-colors hover:border-accent hover:text-accent"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* ------------------------------- edit -------------------------------- */}
        <div key={current} className="hero-in min-w-0">
          <p className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
            {copy.kicker} · {String(current + 1).padStart(2, "0")} / 0{count}
          </p>
          <h1 className="hero-title mt-4 font-display text-[clamp(44px,4.4vw,78px)] font-light leading-[0.9] tracking-[-0.03em]">
            {copy.line1} <span className="italic">{copy.line2}</span>
            <span className="text-accent">.</span>
          </h1>
          <p className="mt-5 max-w-md font-sans text-sm font-light leading-relaxed tracking-wide text-ink/70">
            {copy.text}
          </p>

          {pieces.length > 0 && (
            <>
              <p className="mt-7 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/50">
                {t.hero.shopLook}
              </p>
              <div className="mt-3 flex gap-4">
                {pieces.map(({ product: p, thumb }) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onAdd(p)}
                    disabled={p.soldOut}
                    aria-label={t.shop.add(t.money(p.price))}
                    className="group flex w-[clamp(96px,9vw,132px)] shrink-0 flex-col text-start disabled:opacity-50"
                  >
                    <span className="relative block aspect-[3/4] overflow-hidden bg-tint">
                      <img
                        src={thumb}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </span>
                    <span className="mt-2 truncate font-sans text-[12px] font-semibold">{p.name[lang]}</span>
                    <span className="mt-1 flex items-center justify-between gap-2 font-sans text-[11px] text-ink/60">
                      <span dir="ltr">{t.money(p.price)}</span>
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line/30 transition-colors group-hover:bg-ink group-hover:text-page">
                        <Plus className="h-3 w-3" />
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <a
                href="#shop"
                className="mt-6 flex h-12 items-center justify-between bg-ink px-5 font-sans text-[12px] font-semibold uppercase tracking-[0.18em] text-page transition-colors duration-500 hover:bg-accent hover:text-white"
              >
                <span>{t.hero.shopLook}</span>
                <span dir="ltr" className="font-normal normal-case tracking-normal">
                  {t.money(total)}
                </span>
              </a>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
