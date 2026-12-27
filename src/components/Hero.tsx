/* Shop-by-look hero, built on the Wexora studio's storefront: a full-width runway.
   The current look is large in the centre, its two neighbours are small at the
   edges, and the pieces it wears are listed vertically beside it (stacked in a row
   below on small screens). Each look shows only the catalogue pieces that are
   actually worn in its photograph. Colours follow the site theme. */
import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play, Plus } from "lucide-react";
import type { CatalogProduct } from "../../shared/store";
import type { Copy, Lang } from "../i18n";

const CUTOUT = (name: string) => `/images/cutout/${name}`;

type Scene = {
  key: "one" | "two" | "three";
  alt: "wool" | "trench" | "leather";
  img: string;
  /* catalogue ids of the pieces visible in this photograph */
  pieces: string[];
};

const SCENES: Scene[] = [
  {
    key: "one",
    alt: "wool",
    img: CUTOUT("look-a-wool.webp"),
    pieces: ["wool-coat", "silk-shirt", "leather-tote"],
  },
  {
    key: "two",
    alt: "trench",
    img: CUTOUT("look-b-trench.webp"),
    pieces: ["double-trench", "cashmere-turtle", "leather-tote"],
  },
  {
    key: "three",
    alt: "leather",
    img: CUTOUT("look-c-leather.webp"),
    pieces: ["leather-jacket", "loomed-cardigan", "silk-shirt"],
  },
];

const WIDE = "(min-width: 1024px)";

/* desktop or mobile layout, following the window width */
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return wide;
}

/* place a look in the runway from its offset to the current look:
   0 = centre (large), 1 = next (small, right), 2 = previous (small, left) */
function slot(rel: number, wide: boolean): React.CSSProperties {
  if (rel === 0) {
    return wide
      ? { left: "14%", width: "44%", height: "100%", opacity: 1, zIndex: 2 }
      : { left: "6%", width: "88%", height: "100%", opacity: 1, zIndex: 2 };
  }
  if (wide) {
    const left = rel === 1 ? "80%" : "1%";
    return { left, width: "19%", height: "56%", opacity: 0.7, zIndex: 1, filter: "saturate(.75)" };
  }
  /* small screens: the side looks peek out from behind the centre look */
  const left = rel === 1 ? "74%" : "0%";
  return { left, width: "26%", height: "36%", opacity: 0.6, zIndex: 1, filter: "saturate(.75)" };
}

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
  const wide = useWide();

  /* automatic scrolling: the runway advances every few seconds, pauses while the
     pointer moves over it or keyboard focus is on it, and stays still for reduced motion */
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
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is CatalogProduct => Boolean(p));

  const pieces = piecesFor(current);
  const total = pieces.reduce((sum, p) => sum + p.price, 0);
  const scene = SCENES[current];
  const copy = t.hero[scene.key];

  return (
    <section id="top" className="relative bg-page text-ink">
      <div className="mx-auto max-w-[1800px] px-5 pb-12 pt-28 sm:px-10 lg:px-[60px] lg:pt-32">
        {/* ------------------------------- title ------------------------------- */}
        <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-14">
          <div key={current} className="hero-in min-w-0">
            <p className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
              {copy.kicker} · {String(current + 1).padStart(2, "0")} / 0{count}
            </p>
            <h1 className="hero-title mt-4 font-display text-[clamp(44px,4.4vw,78px)] font-light leading-[0.9] tracking-[-0.03em]">
              {copy.line1} <span className="italic">{copy.line2}</span>
              <span className="text-accent">.</span>
            </h1>
          </div>
          <p className="max-w-md font-sans text-sm font-light leading-relaxed tracking-wide text-ink/70 lg:justify-self-end">
            {copy.text}
          </p>
        </div>

        {/* ------------------------------ runway ------------------------------- */}
        <div
          className="relative mt-8 lg:-mt-8"
          /* the pause on hover starts with a real pointer movement: a pointer that
             already rests on the runway when the page opens (or after coming back to
             the top) must not stop the scrolling */
          onPointerMove={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          /* only keyboard focus pauses the runway: a mouse click also focuses the
             button, and that focus must not stop the scrolling afterwards */
          onFocus={(e) => {
            if (e.target.matches(":focus-visible")) setFocused(true);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
          }}
        >
          <div className="relative isolate h-[clamp(380px,60svh,560px)] lg:h-[clamp(480px,88svh,840px)]">
            {SCENES.map((s, i) => {
              const rel = (i - current + count) % count;
              const centre = rel === 0;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => go(i)}
                  disabled={centre}
                  aria-label={`${t.hero.alt[s.alt]}`}
                  aria-current={centre}
                  style={slot(rel, wide)}
                  className="absolute bottom-0 cursor-pointer overflow-hidden transition-[left,width,height,opacity,filter] duration-[800ms] ease-luxe disabled:cursor-default"
                >
                  <img src={s.img} alt={t.hero.alt[s.alt]} className="h-full w-full object-contain object-bottom" />
                </button>
              );
            })}
          </div>

          {/* ---------------- pieces worn by the look: beside it on desktop ---------------- */}
          {pieces.length > 0 && (
            <div className="mt-6 lg:absolute lg:left-[62%] lg:top-0 lg:mt-0 lg:flex lg:h-[clamp(480px,88svh,840px)] lg:w-[20%] lg:flex-col lg:justify-center">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/50">
                {t.hero.shopLook}
              </p>
              <div className="mt-3 flex flex-col gap-3">
                {pieces.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onAdd(p)}
                    disabled={p.soldOut}
                    aria-label={t.shop.add(t.money(p.price))}
                    className="group flex min-w-0 items-center gap-4 text-start disabled:opacity-50"
                  >
                    <span className="relative block aspect-[3/4] w-[72px] shrink-0 overflow-hidden bg-tint lg:w-[88px]">
                      <img
                        src={p.front}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-sans text-[12px] font-semibold leading-snug lg:text-[13px]">
                        {p.name[lang]}
                      </span>
                      <span className="mt-1 flex items-center justify-between gap-2 font-sans text-[11px] text-ink/60">
                        <span dir="ltr">{t.money(p.price)}</span>
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line/30 transition-colors group-hover:bg-ink group-hover:text-page">
                          <Plus className="h-3 w-3" />
                        </span>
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
            </div>
          )}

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
      </div>
    </section>
  );
}
