import { useEffect, useRef, useState } from "react";
import {
  ShoppingBag,
  Search,
  Menu,
  X,
  Plus,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Heart,
  Truck,
  Ruler,
  Leaf,
  Hand,
  Feather,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Asterisk,
} from "lucide-react";
import { PreferenceControls, usePreferences } from "./preferences";
import { CATEGORIES, type Category, type CatalogProduct, type Localized } from "../shared/store";
import { ApiError, subscribe } from "./api";
import { useCart, useCatalog } from "./shop";
import CartDrawer from "./components/CartDrawer";

/* ---------------------------------- data ---------------------------------- */
const IMG = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?q=80&w=${w}&auto=format&fit=crop`;

/* Modest-dress photography shipped with the site (public/images).
   Product photos and prices come from the API; these illustrate the pages. */
const LOCAL = (name: string) => `/images/${name}.webp`;

const NAV = ["lookbook", "craft", "shop", "atelier", "journal"] as const;

const CHAPTERS = ["01", "02", "03"];

const HOTSPOTS = [
  { id: 1, x: "39%", y: "26%" },
  { id: 2, x: "69%", y: "54%" },
  { id: 3, x: "62%", y: "82%" },
];

const EDITORIAL_STRIP = [
  { img: IMG("photo-1490481651871-ab68de25d43d", 1000), n: "01" },
  { img: LOCAL("look-rose"), n: "02" },
  { img: LOCAL("look-noir"), n: "03" },
  { img: LOCAL("look-trench"), n: "04" },
  { img: LOCAL("look-silk-abaya"), n: "05" },
  { img: IMG("photo-1434389677669-e08b4cac3105", 1000), n: "06" },
];

const JOURNAL = [
  { img: IMG("photo-1490481651871-ab68de25d43d", 900), min: 6 },
  { img: LOCAL("journal-trench"), min: 4 },
  { img: LOCAL("journal-repair"), min: 8 },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

/* ------------------------------- primitives ------------------------------- */
function Reveal({
  children,
  className = "",
  delay = "",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${delay} ${className}`}>
      {children}
    </div>
  );
}

function ParallaxImg({
  src,
  alt,
  speed = 0.12,
  className = "",
  imgClassName = "",
}: {
  src: string;
  alt: string;
  speed?: number;
  className?: string;
  imgClassName?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [off, setOff] = useState(0);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!wrapRef.current) return;
        const r = wrapRef.current.getBoundingClientRect();
        const center = r.top + r.height / 2 - window.innerHeight / 2;
        setOff(-center * speed);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      cancelAnimationFrame(raf);
    };
  }, [speed]);
  return (
    <div ref={wrapRef} className={`overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        style={{ transform: `translateY(${off}px) scale(1.22)` }}
        className={`luxe-img h-full w-full object-cover will-change-transform ${imgClassName}`}
      />
    </div>
  );
}

function Meta({ children, className = "", light = false }: { children: React.ReactNode; className?: string; light?: boolean }) {
  return (
    <p
      className={`font-sans text-[10px] font-semibold uppercase tracking-[0.28em] ${
        light ? "text-[#EFECE6]/70" : "text-ink/60"
      } ${className}`}
    >
      {children}
    </p>
  );
}

/* ----------------------------------- app ---------------------------------- */
export default function App() {
  const prefs = usePreferences();
  const { lang, t } = prefs;
  const rtl = t.dir === "rtl";
  const heroWrapRef = useRef<HTMLDivElement>(null);
  const [heroP, setHeroP] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { catalog, failed, reload } = useCatalog();
  const cart = useCart(catalog);
  const [filter, setFilter] = useState<"All" | Category>("All");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [activeHotspot, setActiveHotspot] = useState<number>(1);
  const [toast, setToast] = useState<{ id: number; name: Localized; size: string } | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subscribeFailed, setSubscribeFailed] = useState(false);
  const [bagBump, setBagBump] = useState(false);

  const stripRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, startX: 0, startScroll: 0 });

  /* hero progress */
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
        if (!heroWrapRef.current) return;
        const rect = heroWrapRef.current.getBoundingClientRect();
        const total = rect.height - window.innerHeight;
        const s = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
        setHeroP(total > 0 ? s / total : 0);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  /* lock body when drawer open */
  useEffect(() => {
    document.body.style.overflow = cartOpen || mobileMenu ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen, mobileMenu]);

  const activeChapter = heroP < 0.34 ? 0 : heroP < 0.67 ? 1 : 2;
  const o0 = 1 - smooth(heroP, 0.24, 0.36);
  const o1 = smooth(heroP, 0.24, 0.36) * (1 - smooth(heroP, 0.58, 0.7));
  const o2 = smooth(heroP, 0.58, 0.7);

  const products = catalog?.products ?? [];
  const freeOver = catalog?.freeDeliveryOver ?? null;
  const freeOverLabel = freeOver === null ? null : t.money(freeOver);

  const showToast = (name: Localized, size: string) => {
    setToast({ id: Date.now(), name, size });
    window.setTimeout(() => setToast(null), 2600);
  };

  const getSize = (p: CatalogProduct) => {
    const chosen = sizes[p.id];
    if (chosen && p.sizes.includes(chosen)) return chosen;
    return p.sizes.includes("M") ? "M" : (p.sizes[0] ?? "");
  };

  const addToBag = (p: CatalogProduct) => {
    if (p.soldOut) return;
    const size = getSize(p);
    const key = `${p.id}-${size}`;
    cart.add(p.id, size);
    setAdded((m) => ({ ...m, [key]: true }));
    setBagBump(true);
    setTimeout(() => setBagBump(false), 600);
    setTimeout(() => setAdded((m) => ({ ...m, [key]: false })), 1600);
    showToast(p.name, size);
    setTimeout(() => setCartOpen(true), 550);
  };

  const toggleWish = (id: string) => {
    setWishlist((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const categories = CATEGORIES.filter((c) => products.some((p) => p.category === c));
  const needle = query.trim().toLocaleLowerCase();
  const filtered = products.filter(
    (p) =>
      (filter === "All" || p.category === filter) &&
      (!needle || [p.name.en, p.name.ar].some((n) => n.toLocaleLowerCase().includes(needle)))
  );

  const openSearch = () => {
    setSearchOpen(true);
    document.querySelector("#grid")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => searchRef.current?.focus({ preventScroll: true }), 50);
  };
  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  const coat = products.find((p) => p.id === "wool-coat");
  const tote = products.find((p) => p.id === "leather-tote");
  const shirt = products.find((p) => p.id === "silk-shirt");

  /* drag strip handlers */
  const onStripDown = (e: React.PointerEvent) => {
    if (!stripRef.current) return;
    drag.current = { down: true, startX: e.clientX, startScroll: stripRef.current.scrollLeft };
  };
  const onStripMove = (e: React.PointerEvent) => {
    if (!drag.current.down || !stripRef.current) return;
    stripRef.current.scrollLeft = drag.current.startScroll - (e.clientX - drag.current.startX);
  };
  const endStrip = () => {
    drag.current.down = false;
  };
  const scrollStrip = (dir: number) => {
    stripRef.current?.scrollBy({ left: dir * 420 * (rtl ? -1 : 1), behavior: "smooth" });
  };

  /* the strip starts from the other side when the direction flips */
  useEffect(() => {
    stripRef.current?.scrollTo({ left: 0 });
  }, [lang]);

  return (
    <div className="min-h-screen bg-page font-sans text-ink antialiased">
      {/* ------------------------------- NAVBAR ------------------------------ */}
      <div className="fixed inset-x-0 top-0 z-[60]">
        <div className="relative flex items-center justify-center gap-2 border-b border-[#121110]/10 bg-[#121110] px-4 py-2 text-center dark:border-accent/25 md:px-32 lg:px-4">
          <Asterisk className="h-3 w-3 text-[#EFECE6]/70" />
          <p className="font-sans text-[10px] font-medium uppercase tracking-[0.28em] text-[#EFECE6]/90">
            {t.announcement(freeOverLabel)}
          </p>
          <Asterisk className="h-3 w-3 text-[#EFECE6]/70" />
          <PreferenceControls {...prefs} variant="bar" className="absolute end-3 top-1/2 hidden -translate-y-1/2 md:flex" />
        </div>
        <header
          className={`border-b transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-accent/15 ${
            scrolled
              ? "border-line/10 bg-page/85 shadow-[0_12px_40px_-18px_rgba(18,17,16,0.28)] backdrop-blur-xl"
              : "border-line/10 bg-page/70 backdrop-blur-xl"
          }`}
        >
          <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between px-5 md:px-10">
            <div className="flex flex-1 items-center gap-4">
              <button
                onClick={() => setMobileMenu(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-line/15 transition-all duration-500 hover:bg-ink hover:text-page md:hidden"
                aria-label={t.header.menu}
              >
                <Menu className="h-4 w-4" />
              </button>
              <a href="#top" lang="en" dir="ltr" className="group flex items-baseline gap-2">
                <span className="font-display text-[26px] font-semibold leading-none tracking-[0.08em] md:text-[30px]">
                  ATELIER <span className="lux-gold-text italic font-light">VÉRA</span>
                </span>
                <span className="hidden font-sans text-[9px] font-semibold uppercase tracking-[0.3em] text-ink/50 lg:inline">
                  Paris — Porto
                </span>
              </a>
            </div>

            <nav className="hidden flex-1 items-center justify-center gap-8 md:flex">
              {NAV.map((id) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="luxe-link font-sans text-[11px] font-semibold uppercase tracking-[0.25em] text-ink/80 transition-colors duration-500 hover:text-ink"
                >
                  {t.nav[id]}
                </a>
              ))}
            </nav>

            <div className="flex flex-1 items-center justify-end gap-2 md:gap-3">
              <PreferenceControls {...prefs} variant="header" className="md:hidden" />
              <button
                onClick={openSearch}
                className="hidden h-10 w-10 items-center justify-center rounded-full border border-transparent transition-all duration-500 hover:border-line/15 hover:bg-white/40 dark:hover:bg-white/5 sm:flex"
                aria-label={t.header.search}
              >
                <Search className="h-[17px] w-[17px]" strokeWidth={1.5} />
              </button>
              <button
                onClick={() => setCartOpen(true)}
                className={`lux-fill group relative flex h-10 items-center gap-2 rounded-full border border-ink bg-ink px-4 text-page transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent hover:border-accent ${
                  bagBump ? "scale-105" : "scale-100"
                }`}
                aria-label={t.header.openBag}
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
                <span className="hidden font-sans text-[11px] font-semibold uppercase tracking-[0.22em] sm:inline">{t.header.bag}</span>
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 font-sans text-[11px] font-bold transition-colors duration-500 ${
                    cart.count > 0 ? "bg-page text-ink" : "bg-white/20 text-white dark:bg-black/10 dark:text-contrast"
                  }`}
                >
                  {cart.count}
                </span>
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* mobile menu */}
      <div
        className={`fixed inset-0 z-[70] transition-opacity duration-500 ${mobileMenu ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <div className="absolute inset-0 bg-[#121110]/40 backdrop-blur-sm" onClick={() => setMobileMenu(false)} />
        <div
          className={`absolute start-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-page transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-surface ${
            mobileMenu ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-line/10 px-6 py-5">
            <span lang="en" className="font-display text-xl font-semibold tracking-[0.08em]">ATELIER VÉRA</span>
            <button onClick={() => setMobileMenu(false)} className="flex h-10 w-10 items-center justify-center rounded-full border border-line/15">
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav className="flex flex-col px-6 py-8">
            {NAV.map((id, i) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={() => setMobileMenu(false)}
                className="group flex items-center justify-between border-b border-line/10 py-5"
              >
                <span className="font-display text-4xl font-light italic">0{i + 1}</span>
                <span className="font-sans text-sm font-semibold uppercase tracking-[0.25em]">{t.nav[id]}</span>
                <ArrowUpRight className="h-5 w-5 opacity-40 transition-all duration-500 group-hover:translate-x-1 group-hover:opacity-100 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
              </a>
            ))}
          </nav>
          <div className="mt-auto border-t border-line/10 p-6">
            <PreferenceControls {...prefs} variant="menu" className="mb-5" />
            <Meta>{t.menuFooter}</Meta>
          </div>
        </div>
      </div>

      {/* ------------------------- 1. STICKY EDITORIAL HERO ------------------------- */}
      <div id="top" ref={heroWrapRef} className="relative h-[320vh]">
        <div className="sticky top-0 h-screen overflow-hidden bg-[#121110] text-[#EFECE6]">
          {/* layered imagery */}
          <div className="absolute inset-0" style={{ opacity: o0 }}>
            <img
              src={LOCAL("hero-silhouette")}
              alt={t.hero.alt.silhouette}
              style={{ transform: `scale(${1.08 + heroP * 0.35}) translateY(${heroP * 120}px)` }}
              className="h-full w-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/85 via-[#121110]/15 to-[#121110]/45" />
          </div>
          <div className="absolute inset-0" style={{ opacity: o1 }}>
            <img
              src={IMG("photo-1539109136881-3be0616acf4b", 2000)}
              alt={t.hero.alt.texture}
              style={{ transform: `scale(${1.18 - heroP * 0.12}) translateY(${(0.38 - heroP) * 140}px)` }}
              className="h-full w-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/85 via-[#121110]/20 to-[#121110]/40" />
          </div>
          <div className="absolute inset-0" style={{ opacity: o2 }}>
            <img
              src={LOCAL("hero-atelier")}
              alt={t.hero.alt.atelier}
              style={{ transform: `scale(${1.05 + Math.max(0, heroP - 0.6) * 0.35})` }}
              className="h-full w-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/90 via-[#121110]/25 to-[#121110]/50" />
          </div>

          {/* giant ghost word */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
            <span
              style={{
                transform: `scale(${1 + heroP * 0.25}) translateY(${heroP * -40}px)`,
                opacity: 0.16 + heroP * 0.08,
              }}
              className="font-italiana select-none text-[26vw] leading-none tracking-[-0.02em] text-transparent will-change-transform"
            >
              <span className="text-outline">VÉRA</span>
            </span>
          </div>
          <div className="grain absolute inset-0" />

          {/* left-edge chapter indicator */}
          <div className="absolute bottom-0 start-0 top-0 z-20 hidden w-[62px] flex-col items-center justify-between border-e border-white/15 bg-black/10 py-[110px] backdrop-blur-[2px] sm:flex">
            <div className="vertical-text rotate-180 font-sans text-[10px] font-semibold uppercase tracking-[0.32em] text-white/70">
              {t.hero.rail}
            </div>
            <div className="flex flex-col items-center gap-5">
              {CHAPTERS.map((n, i) => (
                <button
                  key={n}
                  aria-label={t.hero.chapters[i]}
                  onClick={() => {
                    const el = heroWrapRef.current;
                    if (!el) return;
                    const y = el.offsetTop + (el.offsetHeight - window.innerHeight) * (i / 2.2);
                    window.scrollTo({ top: y, behavior: "smooth" });
                  }}
                  className="group flex flex-col items-center gap-2"
                >
                  <span
                    className={`font-sans text-[10px] font-bold tracking-[0.2em] transition-all duration-500 ${
                      activeChapter === i ? "text-white" : "text-white/35 group-hover:text-white/70"
                    }`}
                  >
                    {n}
                  </span>
                  <span
                    className={`h-8 w-px transition-all duration-500 ${
                      activeChapter === i ? "bg-white" : "bg-white/20"
                    }`}
                  />
                </button>
              ))}
              <div className="vertical-text mt-2 font-sans text-[10px] font-bold uppercase tracking-[0.3em] text-white">
                {CHAPTERS[activeChapter]} — {t.hero.chapters[activeChapter]}
              </div>
            </div>
            <div className="flex h-24 w-px flex-col justify-end overflow-hidden bg-white/15">
              <div className="w-full bg-white transition-all duration-150" style={{ height: `${heroP * 100}%` }} />
            </div>
          </div>

          {/* top meta inside hero */}
          <div className="absolute inset-x-0 top-[104px] z-20 mx-auto flex max-w-[1600px] items-start justify-between px-5 sm:ps-[90px] md:px-10 md:ps-[102px]">
            <Meta light className="!text-white/70">
              {t.hero.season}
            </Meta>
            <Meta light className="hidden !text-white/70 sm:block">
              {t.hero.facts}
            </Meta>
            <Meta light className="!text-white/70">
              <span dir="ltr">{(heroP * 100).toFixed(0).padStart(2, "0")} / 100</span>
            </Meta>
          </div>

          {/* center / bottom editorial copy — crossfading stages */}
          <div className="absolute inset-0 z-10 mx-auto flex max-w-[1600px] flex-col justify-end px-5 pb-24 sm:ps-[90px] md:px-10 md:ps-[102px] lg:pb-16">
            {/* stage 01 */}
            <div className="absolute bottom-24 start-5 end-5 sm:start-[90px] md:start-[102px] md:end-10 lg:bottom-16" style={{ opacity: o0, pointerEvents: o0 > 0.5 ? "auto" : "none", transform: `translateY(${(1 - o0) * 30}px)` }}>
              <Meta light className="mb-4 flex items-center gap-3 !text-white/80">
                <span className="h-px w-10 bg-white/60" /> {t.hero.one.kicker}
              </Meta>
              <h1 className="hero-title font-display font-light leading-[0.82] tracking-[-0.02em]">
                <span className="block text-[17vw] sm:text-[13vw] lg:text-[10.5vw]">{t.hero.one.line1}</span>
                <span className="block text-[17vw] italic sm:text-[13vw] lg:text-[10.5vw]">
                  {t.hero.one.line2}<span className="text-accent-soft">.</span>
                </span>
              </h1>
              <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <p className="max-w-md font-sans text-[13px] font-light leading-relaxed tracking-wide text-white/75 md:text-sm">
                  {t.hero.one.text}
                </p>
                <div className="flex items-center gap-4">
                  <a href="#shop" className="group flex items-center gap-3 rounded-full border border-white/30 bg-white/10 px-6 py-3 backdrop-blur-md transition-all duration-500 hover:bg-[#EFECE6] hover:text-[#121110]">
                    <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">{t.hero.one.shop}</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
                  </a>
                  <a href="#lookbook" className="hidden font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-white/70 underline-offset-8 hover:underline sm:block">
                    {t.hero.one.lookbook}
                  </a>
                </div>
              </div>
            </div>

            {/* stage 02 */}
            <div className="absolute bottom-24 start-5 end-5 sm:start-[90px] md:start-[102px] md:end-10 lg:bottom-16" style={{ opacity: o1, pointerEvents: o1 > 0.5 ? "auto" : "none", transform: `translateY(${(1 - o1) * 30}px)` }}>
              <Meta light className="mb-4 flex items-center gap-3 !text-white/80">
                <span className="h-px w-10 bg-white/60" /> {t.hero.two.kicker}
              </Meta>
              <h2 className="hero-title font-display font-light leading-[0.82] tracking-[-0.02em]">
                <span className="block text-[17vw] sm:text-[13vw] lg:text-[10.5vw]">{t.hero.two.line1}</span>
                <span className="block text-[17vw] italic sm:text-[13vw] lg:text-[10.5vw]">
                  {t.hero.two.line2}<span className="text-accent-soft">.</span>
                </span>
              </h2>
              <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <p className="max-w-md font-sans text-[13px] font-light leading-relaxed tracking-wide text-white/75 md:text-sm">
                  {t.hero.two.text}
                </p>
                <div className="flex items-center gap-3 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-white/80">
                  <span className="rounded-full border border-white/25 px-4 py-2 backdrop-blur-md">{t.hero.two.chips[0]}</span>
                  <span className="rounded-full border border-white/25 px-4 py-2 backdrop-blur-md">{t.hero.two.chips[1]}</span>
                  <span className="hidden rounded-full border border-white/25 px-4 py-2 backdrop-blur-md sm:block">{t.hero.two.chips[2]}</span>
                </div>
              </div>
            </div>

            {/* stage 03 */}
            <div className="absolute bottom-24 start-5 end-5 sm:start-[90px] md:start-[102px] md:end-10 lg:bottom-16" style={{ opacity: o2, pointerEvents: o2 > 0.5 ? "auto" : "none", transform: `translateY(${(1 - o2) * 30}px)` }}>
              <Meta light className="mb-4 flex items-center gap-3 !text-white/80">
                <span className="h-px w-10 bg-white/60" /> {t.hero.three.kicker}
              </Meta>
              <h2 className="hero-title font-display font-light leading-[0.82] tracking-[-0.02em]">
                <span className="block text-[17vw] sm:text-[13vw] lg:text-[10.5vw]">{t.hero.three.line1}</span>
                <span className="block text-[17vw] italic sm:text-[13vw] lg:text-[10.5vw]">
                  {t.hero.three.line2}<span className="text-accent-soft">.</span>
                </span>
              </h2>
              <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <p className="max-w-md font-sans text-[13px] font-light leading-relaxed tracking-wide text-white/75 md:text-sm">
                  {t.hero.three.text}
                </p>
                <a href="#craft" className="lux-fill group flex w-fit items-center gap-3 rounded-full bg-[#EFECE6] px-6 py-3 text-[#121110] transition-all duration-500 hover:bg-accent hover:text-white">
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">{t.hero.three.cta}</span>
                  <ArrowDown className="h-4 w-4 transition-transform duration-500 group-hover:translate-y-1" />
                </a>
              </div>
            </div>
          </div>

          {/* bottom progress + hint */}
          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/15">
            <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-4 sm:ps-[90px] md:px-10 md:ps-[102px]">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60" style={{ opacity: 1 - heroP * 2 }}>
                {t.hero.scroll}
              </p>
              <div className="h-px flex-1 mx-6 bg-white/15">
                <div className="h-full bg-white transition-all duration-150" style={{ width: `${heroP * 100}%` }} />
              </div>
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60">
                {t.hero.chapters[activeChapter]}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------- MARQUEE ------------------------------ */}
      <div className="overflow-hidden border-b border-line/10 bg-page py-5">
        <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
          {[0, 1].map((k) => (
            <div key={k} className="flex items-center gap-8">
              {t.marquee.map((item, i) => (
                <span key={`${k}-${i}`} className="flex items-center gap-8">
                  <span className="font-display text-2xl font-light italic tracking-wide text-ink/80">{item}</span>
                  <Asterisk className="h-4 w-4 text-accent" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ------------------------------ MANIFESTO ----------------------------- */}
      <section className="mx-auto max-w-[1600px] px-5 py-20 sm:ps-[90px] md:px-10 md:ps-[102px] md:py-32">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <Reveal>
              <Meta className="flex items-center gap-3">
                <span className="h-px w-8 bg-ink/30" /> {t.manifesto.kicker}
              </Meta>
              <div className="mt-6 flex gap-8">
                {t.manifesto.stats.map(([v, l]) => (
                  <div key={v}>
                    <p className="font-display text-4xl font-light">{v}</p>
                    <Meta className="mt-1">{l}</Meta>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
          <div className="lg:col-span-9">
            <Reveal delay="reveal-delay-1">
              <h2 className="font-display text-[8.5vw] font-light leading-[1.02] tracking-[-0.01em] sm:text-[5.2vw] lg:text-[3.6vw]">
                {t.manifesto.headline[0]}<span className="lux-gold-text italic text-accent">{t.manifesto.headline[1]}</span>
                {t.manifesto.headline[2]}<span className="italic">{t.manifesto.headline[3]}</span>
                {t.manifesto.headline[4]}
              </h2>
            </Reveal>
            <Reveal delay="reveal-delay-2">
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <a href="#shop" className="lux-fill group flex items-center gap-3 rounded-full bg-ink px-7 py-3.5 text-page transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-accent">
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">{t.manifesto.cta}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
                </a>
                <div className="flex items-center gap-6 ps-2">
                  {[Leaf, Hand, Eye].map((Icon, i) => (
                    <span key={i} className="flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-ink/60">
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} /> {t.manifesto.values[i]}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* --------------------- 2. ASYMMETRIC LOOKBOOK GRID -------------------- */}
      <section id="lookbook" className="border-t border-line/10">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:ps-[90px] md:px-10 md:ps-[102px] md:py-24">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-ink/30" /> {t.lookbook.kicker}</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-[0.95] sm:text-7xl">
                  {t.lookbook.title[0]}<span className="lux-gold-text italic text-accent">{t.lookbook.title[1]}</span>
                  <br />{t.lookbook.title[2]}
                </h2>
              </div>
              <p className="max-w-xs font-sans text-[12px] font-light leading-relaxed tracking-wide text-ink/60">
                {t.lookbook.note}
              </p>
            </div>
          </Reveal>

          <div className="mt-14 grid grid-cols-12 gap-4 md:gap-6">
            {/* Look 01 — large left */}
            <div className="col-span-12 md:col-span-7">
              <Reveal>
                <div className="group relative">
                  <ParallaxImg src={IMG("photo-1539109136881-3be0616acf4b", 1400)} alt={t.lookbook.alt.coat} speed={0.08} className="aspect-[4/5] bg-placeholder" />
                  <div className="absolute start-4 top-4 flex items-center gap-2">
                    <span className="rounded-full bg-page/90 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur">{t.lookbook.look("01")}</span>
                    <span className="rounded-full bg-[#121110]/80 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-white backdrop-blur">{t.lookbook.coatBadge}</span>
                  </div>
                  <div className="mt-4 flex items-start justify-between border-t border-line/10 pt-4">
                    <div>
                      <p className="font-display text-2xl font-light italic">{t.lookbook.coatTitle}{coat && ` — ${t.money(coat.price)}`}</p>
                      <Meta className="mt-1">{t.lookbook.coatMeta}</Meta>
                    </div>
                    {coat && !coat.soldOut && (
                    <button onClick={() => addToBag(coat)} className="group/btn flex h-11 w-11 items-center justify-center rounded-full border border-line/20 transition-all duration-500 hover:bg-ink hover:text-contrast" aria-label={t.lookbook.quickAddCoat}>
                      <Plus className="h-4 w-4 transition-transform duration-500 group-hover/btn:rotate-90" />
                    </button>
                    )}
                  </div>
                </div>
              </Reveal>
            </div>
            {/* right column stacked */}
            <div className="col-span-12 flex flex-col gap-4 md:col-span-5 md:gap-6 md:pt-24">
              <Reveal delay="reveal-delay-1">
                <div className="group relative">
                  <ParallaxImg src={LOCAL("look-silk-shirt")} alt={t.lookbook.alt.shirt} speed={0.14} className="aspect-[3/4] bg-placeholder" />
                  <div className="absolute start-4 top-4 flex items-center gap-2">
                    <span className="rounded-full bg-page/90 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur">{t.lookbook.look("02")}</span>
                  </div>
                  <div className="mt-4 border-t border-line/10 pt-4">
                    <p className="font-display text-2xl font-light italic">{t.lookbook.shirtTitle}{shirt && ` — ${t.money(shirt.price)}`}</p>
                    <Meta className="mt-1">{t.lookbook.shirtMeta}</Meta>
                  </div>
                </div>
              </Reveal>
              <Reveal delay="reveal-delay-2">
                <div className="grid grid-cols-2 gap-4">
                  <ParallaxImg src={LOCAL("street-camel")} alt={t.lookbook.alt.street} speed={0.18} className="aspect-[3/4] bg-placeholder" />
                  <div className="flex flex-col justify-between border border-line/10 bg-tint/60 p-5">
                    <Meta>{t.lookbook.noteNo}</Meta>
                    <p className="font-display text-[22px] font-light italic leading-snug">{t.lookbook.quote}</p>
                    <Meta className="!text-accent">{t.lookbook.quoteBy}</Meta>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* bottom row: bag feature + texture */}
            <div className="col-span-12 md:col-span-5">
              <Reveal>
                <div className="group relative md:-mt-10">
                  <ParallaxImg src={IMG("photo-1584917865442-de89df76afd3", 1000)} alt={t.lookbook.alt.bag} speed={0.1} className="aspect-[4/5] bg-placeholder" />
                  <div className="absolute start-4 top-4 flex items-center gap-2">
                    <span className="rounded-full bg-page/90 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur">{t.lookbook.look("03")}</span>
                    <span className="rounded-full bg-accent px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-contrast">{t.lookbook.bagBadge}</span>
                  </div>
                  <div className="mt-4 flex items-start justify-between border-t border-line/10 pt-4">
                    <div>
                      <p className="font-display text-2xl font-light italic">{t.lookbook.bagTitle}{tote && ` — ${t.money(tote.price)}`}</p>
                      <Meta className="mt-1">{t.lookbook.bagMeta}</Meta>
                    </div>
                    {tote && !tote.soldOut && (
                    <button onClick={() => addToBag(tote)} className="flex h-11 w-11 items-center justify-center rounded-full border border-line/20 transition-all duration-500 hover:bg-ink hover:text-contrast" aria-label={t.lookbook.quickAddBag}>
                      <Plus className="h-4 w-4" />
                    </button>
                    )}
                  </div>
                </div>
              </Reveal>
            </div>
            <div className="col-span-12 md:col-span-7">
              <Reveal delay="reveal-delay-1">
                <div className="grid gap-4 md:grid-cols-2 md:gap-6 md:pt-16">
                  <ParallaxImg src={IMG("photo-1434389677669-e08b4cac3105", 900)} alt={t.lookbook.alt.knit} speed={0.16} className="aspect-[3/4] bg-placeholder" />
                  <ParallaxImg src={LOCAL("look-trench")} alt={t.lookbook.alt.trench} speed={0.07} className="aspect-[3/4] bg-placeholder md:mt-16" />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-line/10 pt-4">
                  <Meta>{t.lookbook.caption}</Meta>
                  <a href="#craft" className="luxe-link font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">{t.lookbook.craftLink}</a>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------- FABRIC & CRAFT HOTSPOTS --------------------- */}
      <section id="craft" className="border-t border-line/10 bg-tint/50">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:ps-[90px] md:px-10 md:ps-[102px] md:py-28">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-accent" /> {t.craft.kicker}</Meta>
                <h2 className="mt-4 max-w-2xl font-display text-5xl font-light leading-[0.95] sm:text-7xl">
                  {t.craft.title[0]}<span className="lux-gold-text italic text-accent">{t.craft.title[1]}</span>
                </h2>
              </div>
              <p className="flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/60">
                <span className="relative flex h-2.5 w-2.5"><span className="hotspot-ping absolute h-full w-full rounded-full bg-accent" /><span className="h-2.5 w-2.5 rounded-full bg-accent" /></span>
                {t.craft.hint}
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            {/* garment image with hotspots */}
            <Reveal className="lg:col-span-7">
              <div className="group relative overflow-hidden bg-[#121110]">
                <img
                  src={LOCAL("coat-craft")}
                  alt={t.craft.imageAlt}
                  className="aspect-[4/5] w-full object-cover opacity-95 transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] sm:aspect-[16/13] lg:aspect-[4/4.4]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                {HOTSPOTS.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setActiveHotspot(h.id)}
                    style={{ left: h.x, top: h.y }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    aria-label={t.craft.hotspots[h.id - 1].title}
                  >
                    <span className="relative flex h-10 w-10 items-center justify-center">
                      <span className={`hotspot-ping absolute inset-0 rounded-full ${activeHotspot === h.id ? "bg-white" : "bg-white/70"}`} />
                      <span className={`relative flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-500 ${activeHotspot === h.id ? "border-white bg-[#121110] text-white scale-110" : "border-white/60 bg-white/20 text-white hover:bg-white hover:text-[#121110]"}`}>
                        {activeHotspot === h.id ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      </span>
                    </span>
                  </button>
                ))}
                {/* active tooltip */}
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm">
                  {HOTSPOTS.filter((h) => h.id === activeHotspot).map((h) => (
                    <div key={h.id} className="animate-fadeUp rounded-none border border-white/20 bg-[#121110]/75 p-5 dark:border-accent/35 text-white backdrop-blur-xl">
                      <Meta light className="!text-white/60">0{h.id} — {t.craft.hotspots[h.id - 1].title}</Meta>
                      <p className="mt-2 font-display text-2xl font-light italic leading-tight">{t.craft.hotspots[h.id - 1].spec}</p>
                      <p className="mt-2 font-sans text-[12px] font-light leading-relaxed text-white/70">{t.craft.hotspots[h.id - 1].detail}</p>
                    </div>
                  ))}
                </div>
                <div className="absolute end-4 top-4 hidden items-center gap-2 rounded-full bg-black/40 px-4 py-2 backdrop-blur-md sm:flex">
                  <Ruler className="h-3.5 w-3.5 text-white" />
                  <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-white">{t.craft.fit}</span>
                </div>
              </div>
            </Reveal>

            {/* spec list */}
            <div className="lg:col-span-5">
              <Reveal delay="reveal-delay-1" className="h-full">
                <div className="flex h-full flex-col border border-line/12 bg-page dark:border-accent/20 dark:bg-surface">
                  <div className="flex items-center justify-between border-b border-line/10 px-6 py-5">
                    <Meta>{t.craft.spec}</Meta>
                    <Feather className="h-4 w-4 text-accent" />
                  </div>
                  <div className="flex-1">
                    {HOTSPOTS.map((h) => (
                      <button
                        key={h.id}
                        onClick={() => setActiveHotspot(h.id)}
                        className={`group flex w-full items-start gap-5 border-b border-line/10 px-6 py-6 text-start transition-all duration-500 ${activeHotspot === h.id ? "bg-ink text-page dark:bg-accent/10 dark:text-ink" : "hover:bg-ink/[0.04]"}`}
                      >
                        <span className={`font-display text-3xl font-light italic ${activeHotspot === h.id ? "text-accent-soft" : "text-ink/30"}`}>0{h.id}</span>
                        <span className="flex-1">
                          <span className="font-sans text-[11px] font-bold uppercase tracking-[0.24em]">{t.craft.hotspots[h.id - 1].title}</span>
                          <span className={`mt-1 block font-display text-xl font-light italic ${activeHotspot === h.id ? "text-white" : "text-ink/80"}`}>{t.craft.hotspots[h.id - 1].spec}</span>
                          <span className={`mt-2 block max-w-md font-sans text-[12px] font-light leading-relaxed transition-all duration-500 ${activeHotspot === h.id ? "text-white/70" : "text-ink/55"}`}>{t.craft.hotspots[h.id - 1].detail}</span>
                        </span>
                        <ArrowUpRight className={`mt-1 h-4 w-4 transition-all duration-500 rtl:-scale-x-100 ${activeHotspot === h.id ? "rotate-45 rtl:-rotate-45 text-accent-soft" : "opacity-30 group-hover:opacity-100"}`} />
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-line/10 border-t border-line/10">
                    {t.craft.stats.map(([v, l]) => (
                      <div key={l} className="px-6 py-5 text-center">
                        <p className="font-display text-3xl font-light">{v}</p>
                        <Meta className="mt-1 !text-[9px]">{l}</Meta>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------ 3. PRODUCT SHOWCASE + QUICK SHOP ------------------ */}
      <section id="shop" className="border-t border-line/10">
        <div className="mx-auto max-w-[1600px] px-5 pt-16 sm:ps-[90px] md:px-10 md:ps-[102px] md:pt-24">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-ink/30" /> {t.shop.kicker}</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-[0.95] sm:text-7xl">
                  {t.shop.title[0]}<span className="lux-gold-text italic text-accent">{t.shop.title[1]}</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => scrollStrip(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 transition-all duration-500 hover:bg-ink hover:text-contrast" aria-label={t.shop.prev}>
                  <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" />
                </button>
                <button onClick={() => scrollStrip(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-line/15 transition-all duration-500 hover:bg-ink hover:text-contrast" aria-label={t.shop.next}>
                  <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
                </button>
                <span className="ms-2 hidden font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-ink/50 sm:block">{t.shop.drag}</span>
              </div>
            </div>
          </Reveal>
        </div>

        {/* drag strip */}
        <div className="mt-10">
          <div
            ref={stripRef}
            onPointerDown={onStripDown}
            onPointerMove={onStripMove}
            onPointerUp={endStrip}
            onPointerLeave={endStrip}
            className="drag-scroll no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:ps-[90px] md:px-10 md:ps-[102px] select-none"
          >
            {EDITORIAL_STRIP.map((e, i) => (
              <div key={e.n} className="group relative w-[68vw] shrink-0 snap-start overflow-hidden bg-placeholder sm:w-[340px]">
                <img src={e.img} alt={t.shop.looks[i]} draggable={false} className="luxe-img aspect-[3/4] w-full object-cover pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-5">
                  <div>
                    <p className="font-sans text-[10px] font-bold uppercase tracking-[0.26em] text-white/70">{t.lookbook.look(e.n)}</p>
                    <p className="mt-1 font-display text-2xl font-light italic text-white">{t.shop.looks[i]}</p>
                  </div>
                  <span className="font-display text-4xl font-light text-white/30">0{i + 1}</span>
                </div>
              </div>
            ))}
            <a href="#grid" className="flex w-[68vw] shrink-0 snap-start flex-col items-start justify-between border border-[#121110]/15 bg-[#121110] p-8 text-[#EFECE6] dark:border-accent/30 dark:bg-surface sm:w-[340px]">
              <Asterisk className="h-8 w-8 text-accent-soft" />
              <div>
                <p className="font-display text-4xl font-light italic leading-tight">{t.shop.viewAll[0]}<br />{t.shop.viewAll[1]}</p>
                <span className="mt-4 inline-flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">{t.shop.openGrid} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" /></span>
              </div>
            </a>
          </div>
        </div>

        {/* filter + grid */}
        <div id="grid" className="mx-auto max-w-[1600px] px-5 py-14 sm:ps-[90px] md:px-10 md:ps-[102px]">
          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line/10 py-4">
              <div className="flex flex-wrap gap-2">
                {(["All", ...categories] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-full border px-5 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.22em] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      filter === f ? "lux-fill border-ink bg-ink text-page" : "border-line/15 bg-transparent text-ink/70 hover:border-line/40 hover:text-ink"
                    }`}
                  >
                    {t.shop.filters[f]}
                  </button>
                ))}
              </div>
              {searchOpen ? (
                <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-line/20 px-4 py-2 focus-within:border-ink dark:focus-within:border-accent sm:max-w-sm">
                  <Search className="h-4 w-4 shrink-0 text-ink/50" strokeWidth={1.5} />
                  <input
                    ref={searchRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && closeSearch()}
                    placeholder={t.shop.search}
                    aria-label={t.header.search}
                    className="w-full min-w-0 bg-transparent font-sans text-[13px] outline-none placeholder:text-ink/40"
                  />
                  <button type="button" onClick={closeSearch} aria-label={t.shop.clearSearch} className="text-ink/50 hover:text-ink">
                    <X className="h-4 w-4" />
                  </button>
                </label>
              ) : (
                <div className="flex items-center gap-3">
                  {catalog && <Meta>{t.shop.count(filtered.length)}</Meta>}
                  <button
                    type="button"
                    onClick={openSearch}
                    aria-label={t.header.search}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line/15 hover:bg-ink hover:text-contrast sm:hidden"
                  >
                    <Search className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>
          </Reveal>

          {!catalog && (
            <div className="mt-8" aria-live="polite">
              {failed ? (
                <div className="flex flex-col items-center gap-4 py-16 text-center">
                  <p className="font-display text-2xl font-light italic">{t.shop.error}</p>
                  <button onClick={reload} className="lux-fill rounded-full bg-ink px-7 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-contrast">
                    {t.shop.retry}
                  </button>
                </div>
              ) : (
                <>
                  <span className="sr-only">{t.shop.loading}</span>
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 md:gap-6">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="aspect-[3/4] animate-pulse bg-placeholder" />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          {catalog && filtered.length === 0 && (
            <p className="py-16 text-center font-display text-2xl font-light italic">{t.shop.noResults}</p>
          )}

          <div className="mt-8 grid grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 md:gap-x-6">
            {filtered.map((p, idx) => {
              const size = getSize(p);
              const key = `${p.id}-${size}`;
              const isAdded = added[key];
              const wished = wishlist.has(p.id);
              const name = p.name[lang];
              const desc = p.desc[lang];
              return (
                <div key={p.id} className="group animate-fadeUp" style={{ animationDelay: `${idx * 70}ms` }}>
                  <div className="relative overflow-hidden bg-placeholder">
                    <div className="relative aspect-[3/4]">
                      <img src={p.front} alt={t.shop.front(name)} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-0 group-hover:scale-[1.04]" />
                      <img src={p.detail} alt={t.shop.detail(name)} loading="lazy" className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100 group-hover:opacity-100" />
                    </div>
                    <div className="absolute start-3 top-3 flex gap-2">
                      <span className="bg-page/90 px-3 py-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.22em] backdrop-blur">{String(idx + 1).padStart(2, "0")}</span>
                      {p.soldOut && (
                        <span className="bg-[#121110]/80 px-3 py-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-white">{t.shop.soldOut}</span>
                      )}
                      {p.tag && (
                        <span className={`px-3 py-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.22em] ${p.tag === "Limited" ? "bg-accent text-contrast" : "bg-ink text-contrast"}`}>{t.tags[p.tag]}</span>
                      )}
                    </div>
                    <button
                      onClick={() => toggleWish(p.id)}
                      aria-label={t.shop.wishlist}
                      className={`absolute end-3 top-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all duration-500 ${wished ? "bg-accent text-contrast" : "bg-white/70 text-[#121110] hover:bg-white dark:bg-black/45 dark:text-ink dark:hover:bg-black/65"}`}
                    >
                      <Heart className={`h-4 w-4 ${wished ? "fill-current" : ""}`} strokeWidth={1.5} />
                    </button>
                    {!p.soldOut && (
                    <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100">
                      <button
                        onClick={() => addToBag(p)}
                        className={`flex w-full items-center justify-center gap-2 py-3.5 font-sans text-[11px] font-bold uppercase tracking-[0.22em] backdrop-blur-xl transition-all duration-500 ${isAdded ? "bg-accent text-contrast" : "bg-[#121110]/85 text-white hover:bg-[#121110]"}`}
                      >
                        {isAdded ? (<><Check className="h-4 w-4" /> {t.shop.added(size)}</>) : (<><ShoppingBag className="h-4 w-4" strokeWidth={1.5} /> {t.shop.add(t.money(p.price))}</>)}
                      </button>
                    </div>
                    )}
                  </div>
                  <div className="pt-4">
                    <div className="flex items-center justify-between">
                      <Meta className="!text-[9px]">{t.shop.filters[p.category]} — AW26</Meta>
                      <Meta className="!text-[9px]">{t.money(p.price)}</Meta>
                    </div>
                    <h3 className="mt-1.5 font-display text-[26px] font-medium leading-none">{name}</h3>
                    <p className="mt-1 font-sans text-[12px] font-light text-ink/55">{desc}</p>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {p.sizes.length === 0 && (
                          <span className="flex h-8 items-center font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/50">{t.shop.oneSize}</span>
                        )}
                        {p.sizes.map((s) => (
                          <button
                            key={s}
                            onClick={() => setSizes((m) => ({ ...m, [p.id]: s }))}
                            className={`flex h-8 min-w-8 items-center justify-center rounded-full border px-2 font-sans text-[10px] font-bold tracking-[0.08em] transition-all duration-500 ${size === s ? "lux-fill border-ink bg-ink text-contrast" : "border-line/15 text-ink/60 hover:border-line/50 hover:text-ink"}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      {p.soldOut ? (
                        <span className="shrink-0 font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-ink/40">{t.shop.soldOut}</span>
                      ) : (
                        <button onClick={() => addToBag(p)} className="luxe-link shrink-0 font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-accent">
                          {t.shop.quickAdd}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Reveal>
            <div className="mt-14 flex flex-col items-center justify-between gap-4 border border-line/12 bg-tint/50 px-6 py-6 sm:flex-row md:px-10">
              <div className="flex items-center gap-4">
                <span className="lux-fill flex h-11 w-11 items-center justify-center rounded-full bg-ink text-contrast"><Truck className="h-4 w-4" strokeWidth={1.5} /></span>
                <p className="font-sans text-[12px] font-medium tracking-wide text-ink/70">{t.shop.shipping(freeOverLabel)}</p>
              </div>
              <button onClick={() => setCartOpen(true)} className="group flex items-center gap-3 rounded-full border border-ink px-6 py-3 transition-all duration-500 hover:bg-ink hover:text-contrast dark:border-accent/60">
                <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">{t.shop.review(cart.count)}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------- 4. DARK ATELIER --------------------------- */}
      <section id="atelier" className="lux-glow relative overflow-hidden bg-[#121110] text-[#EFECE6] dark:border-y dark:border-accent/25 dark:bg-[#0a0807]">
        <div className="grain absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-0 top-8 overflow-hidden opacity-[0.08]">
          <div className="animate-marquee-slow flex w-max whitespace-nowrap">
            {[0, 1].map((k) => (
              <span key={k} dir="ltr" lang="en" className="font-display text-[11vw] font-light italic leading-none">Atelier Véra — Porto — Paris —&nbsp;</span>
            ))}
          </div>
        </div>
        <div className="relative mx-auto max-w-[1600px] px-5 py-20 sm:ps-[90px] md:px-10 md:ps-[102px] md:py-32">
          <Reveal>
            <Meta light className="flex items-center gap-3"><span className="h-px w-8 bg-white/40" /> {t.atelier.kicker}</Meta>
            <h2 className="mt-5 max-w-4xl font-display text-5xl font-light leading-[0.95] sm:text-7xl lg:text-8xl">
              {t.atelier.title[0]}<span className="lux-gold-text italic text-accent-soft">{t.atelier.title[1]}</span>
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="relative overflow-hidden">
                <img src={IMG("photo-1558769132-cb1aea458c5e", 1200)} alt={t.atelier.alt.fabrics} className="luxe-img aspect-[4/5] w-full object-cover" />
                <div className="absolute bottom-4 start-4 rounded-full bg-black/50 px-4 py-2 backdrop-blur-md font-sans text-[10px] font-semibold uppercase tracking-[0.22em]">{t.atelier.fabricLabel}</div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <img src={IMG("photo-1441986300917-64674bd600d8", 800)} alt={t.atelier.alt.store} className="aspect-square w-full object-cover" />
                <img src={IMG("photo-1445205170230-053b83016050", 800)} alt={t.atelier.alt.rack} className="aspect-square w-full object-cover" />
              </div>
            </Reveal>
            <div className="lg:col-span-7">
              <Reveal delay="reveal-delay-1">
                <p className="font-display text-3xl font-light italic leading-snug text-white/85 sm:text-4xl">
                  {t.atelier.quote}
                </p>
                <p className="mt-4 font-sans text-[11px] font-semibold uppercase tracking-[0.28em] text-white/50">{t.atelier.quoteBy}</p>
              </Reveal>
              <div className="mt-10 grid border-t border-white/15 sm:grid-cols-3">
                {t.atelier.steps.map(([title, text], i) => (
                  <Reveal key={i} delay={i === 1 ? "reveal-delay-1" : i === 2 ? "reveal-delay-2" : ""}>
                    <div className="border-b border-white/15 px-2 py-8 sm:border-b-0 sm:border-e sm:px-6 sm:first:ps-0 sm:last:border-e-0">
                      <p className="font-display text-5xl font-light text-accent-soft">0{i + 1}</p>
                      <p className="mt-3 font-sans text-[12px] font-bold uppercase tracking-[0.28em]">{title}</p>
                      <p className="mt-3 font-sans text-[13px] font-light leading-relaxed text-white/60">{text}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
              <Reveal delay="reveal-delay-2">
                <div className="mt-10 flex flex-wrap gap-8 border-t border-white/15 pt-8">
                  {t.atelier.stats.map(([v, l]) => (
                    <div key={l} className="flex items-baseline gap-3">
                      <span className="font-display text-6xl font-light">{v}</span>
                      <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-white/50">{l}</span>
                    </div>
                  ))}
                  <a href="#shop" className="ms-auto hidden items-center gap-3 self-center rounded-full border border-white/25 px-6 py-3 transition-all duration-500 hover:bg-white hover:text-[#121110] sm:flex">
                    <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">{t.atelier.cta}</span>
                    <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
                  </a>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ JOURNAL ------------------------------ */}
      <section id="journal" className="border-t border-line/10">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:ps-[90px] md:px-10 md:ps-[102px] md:py-24">
          <Reveal>
            <div className="flex items-end justify-between">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-ink/30" /> {t.journal.kicker}</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-none sm:text-6xl">{t.journal.title[0]}<span className="lux-gold-text italic text-accent">{t.journal.title[1]}</span></h2>
              </div>
              <a href="#journal" className="luxe-link hidden font-sans text-[11px] font-semibold uppercase tracking-[0.24em] sm:block">{t.journal.all}</a>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {JOURNAL.map((j, i) => (
              <Reveal key={i} delay={i === 1 ? "reveal-delay-1" : i === 2 ? "reveal-delay-2" : ""}>
                <a href="#journal" className="group block">
                  <div className="overflow-hidden bg-placeholder">
                    <img src={j.img} alt={t.journal.posts[i].title} loading="lazy" className="luxe-img aspect-[4/5] w-full object-cover" />
                  </div>
                  <div className="flex items-center justify-between border-b border-line/10 py-4">
                    <Meta>{t.journal.meta(t.journal.posts[i].cat, j.min)}</Meta>
                    <ArrowUpRight className="h-4 w-4 opacity-40 transition-all duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                  </div>
                  <p className="mt-3 font-display text-[26px] font-light leading-tight transition-colors duration-500 group-hover:text-accent">{t.journal.posts[i].title}</p>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ NEWSLETTER + FOOTER ------------------------------ */}
      <footer className="border-t border-line/10 bg-tint/40">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:ps-[90px] md:px-10 md:ps-[102px]">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Reveal>
                <Meta>{t.footer.listKicker}</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-[0.95] sm:text-6xl">{t.footer.title[0]}<br /><span className="lux-gold-text italic text-accent">{t.footer.title[1]}</span></h2>
                {subscribed ? (
                  <div className="animate-fadeUp mt-6 flex max-w-md items-center gap-3 border border-line/15 bg-page px-5 py-4">
                    <span className="lux-fill flex h-8 w-8 items-center justify-center rounded-full bg-ink text-contrast"><Check className="h-4 w-4" /></span>
                    <p className="font-sans text-[12px] font-medium tracking-wide">{t.footer.welcome}</p>
                  </div>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSubscribeFailed(false);
                      try {
                        await subscribe(email);
                        setSubscribed(true);
                      } catch (error) {
                        if (error instanceof ApiError) setSubscribeFailed(true);
                      }
                    }}
                    className="mt-6 flex max-w-md items-center border border-line/20 bg-page p-1.5 transition-all duration-500 focus-within:border-ink dark:focus-within:border-accent"
                  >
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.footer.email}
                      type="email"
                      dir={email ? "ltr" : undefined}
                      required
                      className="w-full bg-transparent px-4 py-3 font-sans text-[13px] tracking-wide outline-none placeholder:text-ink/40"
                    />
                    <button type="submit" className="lux-fill flex shrink-0 items-center gap-2 rounded-none bg-ink px-6 py-3 text-contrast transition-all duration-500 hover:bg-accent">
                      <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.22em]">{t.footer.join}</span>
                      <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
                    </button>
                  </form>
                )}
                {subscribeFailed && <p role="alert" className="mt-3 font-sans text-[12px] font-medium text-accent">{t.footer.subscribeError}</p>}
                <p className="mt-3 font-sans text-[11px] font-light text-ink/50">{t.footer.fineprint}</p>
              </Reveal>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6">
              {t.footer.columns.map(([h, links], i) => (
                <div key={i}>
                  <Meta>{h}</Meta>
                  <ul className="mt-4 space-y-3">
                    {links.map((l, j) => (
                      <li key={j}>
                        <a href="#top" className="luxe-link font-sans text-[12px] font-medium uppercase tracking-[0.18em] text-ink/70 hover:text-ink">{l}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-16 select-none overflow-hidden">
            <p lang="en" dir="ltr" className="lux-gold-text font-italiana whitespace-nowrap text-center text-[13.5vw] leading-[0.9] tracking-[0.02em] text-ink/90 lg:text-[10vw]">
              ATELIER VÉRA
            </p>
          </div>
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-line/10 pt-6 sm:flex-row">
            <Meta className="!text-[9px]">{t.footer.rights}</Meta>
            <Meta className="!text-[9px]">{t.footer.made}</Meta>
            <div className="flex gap-5">
              {t.footer.legal.map((l, i) => (
                <a key={i} href="#top" className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-ink/50 hover:text-ink">{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* ------------------------- 4. SLIDE-OVER BAG DRAWER ------------------------- */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        t={t}
        lang={lang}
        cart={cart}
        catalog={catalog}
        reloadCatalog={reload}
      />

      {/* toast */}
      {toast && !cartOpen && (
        <div key={toast.id} className="animate-toastIn fixed bottom-6 start-5 z-[90] flex max-w-[calc(100vw-40px)] items-center gap-3 border border-white/10 bg-[#121110] py-3 dark:border-accent/35 ps-4 pe-5 text-white shadow-2xl sm:start-[90px]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent dark:text-contrast"><Check className="h-4 w-4" /></span>
          <p className="font-sans text-[12px] font-medium tracking-wide">{t.toast.added(toast.name[lang], toast.size)}</p>
          <button onClick={() => setCartOpen(true)} className="ms-2 shrink-0 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-accent-soft hover:text-white">{t.toast.view}</button>
        </div>
      )}
    </div>
  );
}
