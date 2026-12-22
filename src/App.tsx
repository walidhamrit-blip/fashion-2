import { useEffect, useMemo, useRef, useState } from "react";
import {
  ShoppingBag,
  Search,
  User,
  Menu,
  X,
  Plus,
  Minus,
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
  Trash2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Asterisk,
} from "lucide-react";

/* ---------------------------------- types --------------------------------- */
type Product = {
  id: string;
  name: string;
  category: "Outerwear" | "Knitwear" | "Leather";
  price: number;
  front: string;
  detail: string;
  tag?: string;
  desc: string;
};

type CartItem = {
  key: string;
  id: string;
  name: string;
  price: number;
  image: string;
  size: string;
  qty: number;
};

/* ---------------------------------- data ---------------------------------- */
const IMG = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?q=80&w=${w}&auto=format&fit=crop`;

const PRODUCTS: Product[] = [
  {
    id: "wool-coat",
    name: "Structured Wool Coat",
    category: "Outerwear",
    price: 1890,
    front: IMG("photo-1539109136881-3be0616acf4b", 900),
    detail: IMG("photo-1544022613-e87ca75a784a", 900),
    tag: "Icon",
    desc: "Double-faced virgin merino, sculpted shoulder.",
  },
  {
    id: "leather-tote",
    name: "Sculpted Leather Tote",
    category: "Leather",
    price: 1450,
    front: IMG("photo-1584917865442-de89df76afd3", 900),
    detail: IMG("photo-1548036328-c9fa89d128fa", 900),
    tag: "New",
    desc: "Vegetable-tanned, hand-moulded in Porto.",
  },
  {
    id: "cashmere-turtle",
    name: "Brushed Cashmere Turtleneck",
    category: "Knitwear",
    price: 620,
    front: IMG("photo-1576566588028-4147f3842f27", 900),
    detail: IMG("photo-1434389677669-e08b4cac3105", 900),
    desc: "7-gauge brushed cashmere, seamless knit.",
  },
  {
    id: "double-trench",
    name: "Double-Face Trench",
    category: "Outerwear",
    price: 1640,
    front: IMG("photo-1529139574466-a303027c1d8b", 900),
    detail: IMG("photo-1445205170230-053b83016050", 900),
    tag: "AW26",
    desc: "Bonded cotton-gabardine, raw-edge finish.",
  },
  {
    id: "silk-shirt",
    name: "Raw Silk-Knit Shirt",
    category: "Knitwear",
    price: 480,
    front: IMG("photo-1596755094514-f87e34085b2c", 900),
    detail: IMG("photo-1523381210434-271e8be1f52b", 900),
    desc: "Slubbed raw silk, mother-of-pearl buttons.",
  },
  {
    id: "leather-jacket",
    name: "Atelier Leather Jacket",
    category: "Leather",
    price: 2100,
    front: IMG("photo-1551028719-00167b16eac5", 900),
    detail: IMG("photo-1520975954732-35dd22299614", 900),
    tag: "Limited",
    desc: "Aniline lambskin, saddle-stitched seams.",
  },
  {
    id: "loomed-cardigan",
    name: "Hand-Loomed Cardigan",
    category: "Knitwear",
    price: 780,
    front: IMG("photo-1485968579580-b6d095142e6e", 900),
    detail: IMG("photo-1556905055-8f358a7a47b2", 900),
    desc: "Hand-loomed merino, horn buttons.",
  },
  {
    id: "wool-blazer",
    name: "Tailored Wool Blazer",
    category: "Outerwear",
    price: 1290,
    front: IMG("photo-1591047139829-d91aecb6caea", 900),
    detail: IMG("photo-1520975916090-3105956dac38", 900),
    desc: "Half-canvassed, sculpted hourglass cut.",
  },
];

const CHAPTERS = [
  { n: "01", label: "SILHOUETTE" },
  { n: "02", label: "TEXTURE" },
  { n: "03", label: "ATELIER" },
];

const HOTSPOTS = [
  {
    id: 1,
    x: "31%",
    y: "26%",
    title: "Collar & Lapel",
    spec: "100% Virgin Merino Wool",
    detail: "Double-faced twill woven in Biella, Italy. Brushed back for a peach touch, natural stretch, zero interfacing.",
  },
  {
    id: 2,
    x: "69%",
    y: "54%",
    title: "Seam & Finish",
    spec: "Hand-finished seams",
    detail: "Bound interiors, saddle-stitched by a single artisan. Six hours of handwork in every coat — no chain-stitch.",
  },
  {
    id: 3,
    x: "44%",
    y: "81%",
    title: "Weight & Drape",
    spec: "Weight: 480gsm",
    detail: "Heavy enough to sculpt, light enough to move. Falls clean from shoulder to hem, holds form for decades.",
  },
];

const EDITORIAL_STRIP = [
  { img: IMG("photo-1490481651871-ab68de25d43d", 1000), n: "Look 01", t: "Saffron Wrap Coat" },
  { img: IMG("photo-1515886657613-9f3515b0c78f", 1000), n: "Look 02", t: "Rose Sculpt Dress" },
  { img: IMG("photo-1469334031218-e382a71b716b", 1000), n: "Look 03", t: "Noir Field Jacket" },
  { img: IMG("photo-1529139574466-a303027c1d8b", 1000), n: "Look 04", t: "Stone Double Trench" },
  { img: IMG("photo-1496747611176-843222e1e57c", 1000), n: "Look 05", t: "Alabaster Silk Column" },
  { img: IMG("photo-1524504388940-b1c1722653e1", 1000), n: "Look 06", t: "Dune Knit Set" },
];

const fmt = (v: number) =>
  v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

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
        light ? "text-[#EFECE6]/70" : "text-[#121110]/60"
      } ${className}`}
    >
      {children}
    </p>
  );
}

/* ----------------------------------- app ---------------------------------- */
export default function App() {
  const heroWrapRef = useRef<HTMLDivElement>(null);
  const [heroP, setHeroP] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [filter, setFilter] = useState<"All" | "Outerwear" | "Knitwear" | "Leather">("All");
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [activeHotspot, setActiveHotspot] = useState<number>(1);
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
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

  const cartCount = useMemo(() => cart.reduce((a, c) => a + c.qty, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((a, c) => a + c.qty * c.price, 0), [cart]);
  const SHIP_FREE = 1000;
  const shipProgress = Math.min(1, subtotal / SHIP_FREE);
  const shipping = subtotal === 0 ? 0 : subtotal >= SHIP_FREE ? 0 : 28;

  const showToast = (msg: string) => {
    setToast({ id: Date.now(), msg });
    window.setTimeout(() => setToast(null), 2600);
  };

  const getSize = (id: string) => sizes[id] ?? "M";

  const addToBag = (p: Product) => {
    const size = getSize(p.id);
    const key = `${p.id}-${size}`;
    setCart((prev) => {
      const found = prev.find((i) => i.key === key);
      if (found) return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { key, id: p.id, name: p.name, price: p.price, image: p.front, size, qty: 1 }];
    });
    setAdded((m) => ({ ...m, [key]: true }));
    setBagBump(true);
    setTimeout(() => setBagBump(false), 600);
    setTimeout(() => setAdded((m) => ({ ...m, [key]: false })), 1600);
    showToast(`${p.name} · Size ${size} — added to bag`);
    setTimeout(() => setCartOpen(true), 550);
  };

  const updateQty = (key: string, d: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, qty: Math.max(0, i.qty + d) } : i))
        .filter((i) => i.qty > 0)
    );
  };
  const removeItem = (key: string) => setCart((prev) => prev.filter((i) => i.key !== key));

  const toggleWish = (id: string) => {
    setWishlist((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const filtered = filter === "All" ? PRODUCTS : PRODUCTS.filter((p) => p.category === filter);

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
    stripRef.current?.scrollBy({ left: dir * 420, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#EFECE6] font-sans text-[#121110] antialiased">
      {/* ------------------------------- NAVBAR ------------------------------ */}
      <div className="fixed inset-x-0 top-0 z-[60]">
        <div className="flex items-center justify-center gap-2 border-b border-[#121110]/10 bg-[#121110] px-4 py-2 text-center">
          <Asterisk className="h-3 w-3 text-[#EFECE6]/70" />
          <p className="font-sans text-[10px] font-medium uppercase tracking-[0.28em] text-[#EFECE6]/90">
            Complimentary express shipping over $1,000 — AW26 has arrived
          </p>
          <Asterisk className="h-3 w-3 text-[#EFECE6]/70" />
        </div>
        <header
          className={`border-b transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            scrolled
              ? "border-[#121110]/10 bg-[#EFECE6]/85 shadow-[0_12px_40px_-18px_rgba(18,17,16,0.28)] backdrop-blur-xl"
              : "border-[#121110]/10 bg-[#EFECE6]/70 backdrop-blur-xl"
          }`}
        >
          <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between px-5 md:px-10">
            <div className="flex flex-1 items-center gap-4">
              <button
                onClick={() => setMobileMenu(true)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#121110]/15 transition-all duration-500 hover:bg-[#121110] hover:text-[#EFECE6] md:hidden"
                aria-label="Menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <a href="#top" className="group flex items-baseline gap-2">
                <span className="font-display text-[26px] font-semibold leading-none tracking-[0.08em] md:text-[30px]">
                  ATELIER <span className="italic font-light">VÉRA</span>
                </span>
                <span className="hidden font-sans text-[9px] font-semibold uppercase tracking-[0.3em] text-[#121110]/50 lg:inline">
                  Paris — Porto
                </span>
              </a>
            </div>

            <nav className="hidden flex-1 items-center justify-center gap-8 md:flex">
              {[
                ["Lookbook", "#lookbook"],
                ["Craft", "#craft"],
                ["Shop", "#shop"],
                ["Atelier", "#atelier"],
                ["Journal", "#journal"],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  className="luxe-link font-sans text-[11px] font-semibold uppercase tracking-[0.25em] text-[#121110]/80 transition-colors duration-500 hover:text-[#121110]"
                >
                  {label}
                </a>
              ))}
            </nav>

            <div className="flex flex-1 items-center justify-end gap-2 md:gap-3">
              <button
                className="hidden h-10 w-10 items-center justify-center rounded-full border border-transparent transition-all duration-500 hover:border-[#121110]/15 hover:bg-white/40 sm:flex"
                aria-label="Search"
              >
                <Search className="h-[17px] w-[17px]" strokeWidth={1.5} />
              </button>
              <button
                className="hidden h-10 w-10 items-center justify-center rounded-full border border-transparent transition-all duration-500 hover:border-[#121110]/15 hover:bg-white/40 sm:flex"
                aria-label="Account"
              >
                <User className="h-[17px] w-[17px]" strokeWidth={1.5} />
              </button>
              <button
                onClick={() => setCartOpen(true)}
                className={`group relative flex h-10 items-center gap-2 rounded-full border border-[#121110] bg-[#121110] px-4 text-[#EFECE6] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#7A4B32] hover:border-[#7A4B32] ${
                  bagBump ? "scale-105" : "scale-100"
                }`}
                aria-label="Open bag"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
                <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.22em]">Bag</span>
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 font-sans text-[11px] font-bold transition-colors duration-500 ${
                    cartCount > 0 ? "bg-[#EFECE6] text-[#121110]" : "bg-white/20 text-white"
                  }`}
                >
                  {cartCount}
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
          className={`absolute left-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-[#EFECE6] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileMenu ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#121110]/10 px-6 py-5">
            <span className="font-display text-xl font-semibold tracking-[0.08em]">ATELIER VÉRA</span>
            <button onClick={() => setMobileMenu(false)} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#121110]/15">
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav className="flex flex-col px-6 py-8">
            {[
              ["Lookbook", "#lookbook"],
              ["Craft", "#craft"],
              ["Shop", "#shop"],
              ["Atelier", "#atelier"],
              ["Journal", "#journal"],
            ].map(([l, h], i) => (
              <a
                key={l}
                href={h}
                onClick={() => setMobileMenu(false)}
                className="group flex items-center justify-between border-b border-[#121110]/10 py-5"
              >
                <span className="font-display text-4xl font-light italic">0{i + 1}</span>
                <span className="font-sans text-sm font-semibold uppercase tracking-[0.25em]">{l}</span>
                <ArrowUpRight className="h-5 w-5 opacity-40 transition-all duration-500 group-hover:translate-x-1 group-hover:opacity-100" />
              </a>
            ))}
          </nav>
          <div className="mt-auto border-t border-[#121110]/10 p-6">
            <Meta>AW26 — N°04 / Quiet Luxury</Meta>
          </div>
        </div>
      </div>

      {/* ------------------------- 1. STICKY EDITORIAL HERO ------------------------- */}
      <div id="top" ref={heroWrapRef} className="relative h-[320vh]">
        <div className="sticky top-0 h-screen overflow-hidden bg-[#121110] text-[#EFECE6]">
          {/* layered imagery */}
          <div className="absolute inset-0" style={{ opacity: o0 }}>
            <img
              src={IMG("photo-1509631179647-0177331693ae", 2000)}
              alt="Silhouette — editorial drape"
              style={{ transform: `scale(${1.08 + heroP * 0.35}) translateY(${heroP * 120}px)` }}
              className="h-full w-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/85 via-[#121110]/15 to-[#121110]/45" />
          </div>
          <div className="absolute inset-0" style={{ opacity: o1 }}>
            <img
              src={IMG("photo-1539109136881-3be0616acf4b", 2000)}
              alt="Texture — wool coat"
              style={{ transform: `scale(${1.18 - heroP * 0.12}) translateY(${(0.38 - heroP) * 140}px)` }}
              className="h-full w-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/85 via-[#121110]/20 to-[#121110]/40" />
          </div>
          <div className="absolute inset-0" style={{ opacity: o2 }}>
            <img
              src={IMG("photo-1469334031218-e382a71b716b", 2000)}
              alt="Atelier — muse"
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
          <div className="absolute bottom-0 left-0 top-0 z-20 hidden w-[62px] flex-col items-center justify-between border-r border-white/15 bg-black/10 py-[110px] backdrop-blur-[2px] sm:flex">
            <div className="vertical-text rotate-180 font-sans text-[10px] font-semibold uppercase tracking-[0.32em] text-white/70">
              AW26 — N°04 / Vestiaire d’Hiver
            </div>
            <div className="flex flex-col items-center gap-5">
              {CHAPTERS.map((c, i) => (
                <button
                  key={c.n}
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
                    {c.n}
                  </span>
                  <span
                    className={`h-8 w-px transition-all duration-500 ${
                      activeChapter === i ? "bg-white" : "bg-white/20"
                    }`}
                  />
                </button>
              ))}
              <div className="vertical-text mt-2 font-sans text-[10px] font-bold uppercase tracking-[0.3em] text-white">
                {CHAPTERS[activeChapter].n} — {CHAPTERS[activeChapter].label}
              </div>
            </div>
            <div className="flex h-24 w-px flex-col justify-end overflow-hidden bg-white/15">
              <div className="w-full bg-white transition-all duration-150" style={{ height: `${heroP * 100}%` }} />
            </div>
          </div>

          {/* top meta inside hero */}
          <div className="absolute inset-x-0 top-[104px] z-20 mx-auto flex max-w-[1600px] items-start justify-between px-5 sm:pl-[90px] md:px-10 md:pl-[102px]">
            <Meta light className="!text-white/70">
              Autumn — Winter 2026
            </Meta>
            <Meta light className="hidden !text-white/70 sm:block">
              32 Pieces · 3 Ateliers · Porto — Paris
            </Meta>
            <Meta light className="!text-white/70">
              {(heroP * 100).toFixed(0).padStart(2, "0")} / 100
            </Meta>
          </div>

          {/* center / bottom editorial copy — crossfading stages */}
          <div className="absolute inset-0 z-10 mx-auto flex max-w-[1600px] flex-col justify-end px-5 pb-24 sm:pl-[90px] md:px-10 md:pl-[102px] lg:pb-16">
            {/* stage 01 */}
            <div className="absolute bottom-24 left-5 right-5 sm:left-[90px] md:left-[102px] md:right-10 lg:bottom-16" style={{ opacity: o0, pointerEvents: o0 > 0.5 ? "auto" : "none", transform: `translateY(${(1 - o0) * 30}px)` }}>
              <Meta light className="mb-4 flex items-center gap-3 !text-white/80">
                <span className="h-px w-10 bg-white/60" /> 01 — Silhouette
              </Meta>
              <h1 className="font-display font-light leading-[0.82] tracking-[-0.02em]">
                <span className="block text-[17vw] sm:text-[13vw] lg:text-[10.5vw]">SOFT</span>
                <span className="block text-[17vw] italic sm:text-[13vw] lg:text-[10.5vw]">
                  Armour<span className="text-[#c9a88a]">.</span>
                </span>
              </h1>
              <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <p className="max-w-md font-sans text-[13px] font-light leading-relaxed tracking-wide text-white/75 md:text-sm">
                  Outerwear cut like sculpture — shoulders sharp, waist fluid. The AW26 silhouette holds you, never hides you.
                </p>
                <div className="flex items-center gap-4">
                  <a href="#shop" className="group flex items-center gap-3 rounded-full border border-white/30 bg-white/10 px-6 py-3 backdrop-blur-md transition-all duration-500 hover:bg-[#EFECE6] hover:text-[#121110]">
                    <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">Shop AW26</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                  </a>
                  <a href="#lookbook" className="hidden font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-white/70 underline-offset-8 hover:underline sm:block">
                    View Lookbook
                  </a>
                </div>
              </div>
            </div>

            {/* stage 02 */}
            <div className="absolute bottom-24 left-5 right-5 sm:left-[90px] md:left-[102px] md:right-10 lg:bottom-16" style={{ opacity: o1, pointerEvents: o1 > 0.5 ? "auto" : "none", transform: `translateY(${(1 - o1) * 30}px)` }}>
              <Meta light className="mb-4 flex items-center gap-3 !text-white/80">
                <span className="h-px w-10 bg-white/60" /> 02 — Texture
              </Meta>
              <h2 className="font-display font-light leading-[0.82] tracking-[-0.02em]">
                <span className="block text-[17vw] sm:text-[13vw] lg:text-[10.5vw]">RAW</span>
                <span className="block text-[17vw] italic sm:text-[13vw] lg:text-[10.5vw]">
                  Touch<span className="text-[#c9a88a]">.</span>
                </span>
              </h2>
              <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <p className="max-w-md font-sans text-[13px] font-light leading-relaxed tracking-wide text-white/75 md:text-sm">
                  Virgin merino at 480gsm, raw silk with a living slub, vegetable leather that scars beautifully. Honest fabric, nothing coated.
                </p>
                <div className="flex items-center gap-3 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-white/80">
                  <span className="rounded-full border border-white/25 px-4 py-2 backdrop-blur-md">480gsm Merino</span>
                  <span className="rounded-full border border-white/25 px-4 py-2 backdrop-blur-md">Raw Silk</span>
                  <span className="hidden rounded-full border border-white/25 px-4 py-2 backdrop-blur-md sm:block">Veg Leather</span>
                </div>
              </div>
            </div>

            {/* stage 03 */}
            <div className="absolute bottom-24 left-5 right-5 sm:left-[90px] md:left-[102px] md:right-10 lg:bottom-16" style={{ opacity: o2, pointerEvents: o2 > 0.5 ? "auto" : "none", transform: `translateY(${(1 - o2) * 30}px)` }}>
              <Meta light className="mb-4 flex items-center gap-3 !text-white/80">
                <span className="h-px w-10 bg-white/60" /> 03 — Atelier
              </Meta>
              <h2 className="font-display font-light leading-[0.82] tracking-[-0.02em]">
                <span className="block text-[17vw] sm:text-[13vw] lg:text-[10.5vw]">HAND</span>
                <span className="block text-[17vw] italic sm:text-[13vw] lg:text-[10.5vw]">
                  Made<span className="text-[#c9a88a]">.</span>
                </span>
              </h2>
              <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <p className="max-w-md font-sans text-[13px] font-light leading-relaxed tracking-wide text-white/75 md:text-sm">
                  214 steps. One coat, one artisan, six hours of saddle-stitching in our Porto atelier. Slow made, worn for decades.
                </p>
                <a href="#craft" className="group flex w-fit items-center gap-3 rounded-full bg-[#EFECE6] px-6 py-3 text-[#121110] transition-all duration-500 hover:bg-[#7A4B32] hover:text-white">
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">Inside the Craft</span>
                  <ArrowDown className="h-4 w-4 transition-transform duration-500 group-hover:translate-y-1" />
                </a>
              </div>
            </div>
          </div>

          {/* bottom progress + hint */}
          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/15">
            <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-4 sm:pl-[90px] md:px-10 md:pl-[102px]">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60" style={{ opacity: 1 - heroP * 2 }}>
                Scroll to reveal — 03 chapters
              </p>
              <div className="h-px flex-1 mx-6 bg-white/15">
                <div className="h-full bg-white transition-all duration-150" style={{ width: `${heroP * 100}%` }} />
              </div>
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-white/60">
                {CHAPTERS[activeChapter].label}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------- MARQUEE ------------------------------ */}
      <div className="overflow-hidden border-b border-[#121110]/10 bg-[#EFECE6] py-5">
        <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
          {[0, 1].map((k) => (
            <div key={k} className="flex items-center gap-8">
              {["Autumn — Winter 2026", "Quiet Luxury", "Virgin Merino 480gsm", "Hand-Finished in Porto", "Sculpted Silhouette", "Vegetable-Tanned Leather"].map((t) => (
                <span key={t + k} className="flex items-center gap-8">
                  <span className="font-display text-2xl font-light italic tracking-wide text-[#121110]/80">{t}</span>
                  <Asterisk className="h-4 w-4 text-[#7A4B32]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ------------------------------ MANIFESTO ----------------------------- */}
      <section className="mx-auto max-w-[1600px] px-5 py-20 sm:pl-[90px] md:px-10 md:pl-[102px] md:py-32">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <Reveal>
              <Meta className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#121110]/30" /> Manifesto — 001
              </Meta>
              <div className="mt-6 flex gap-8">
                <div>
                  <p className="font-display text-4xl font-light">32</p>
                  <Meta className="mt-1">Pieces</Meta>
                </div>
                <div>
                  <p className="font-display text-4xl font-light">214</p>
                  <Meta className="mt-1">Steps / Coat</Meta>
                </div>
                <div>
                  <p className="font-display text-4xl font-light">03</p>
                  <Meta className="mt-1">Ateliers</Meta>
                </div>
              </div>
            </Reveal>
          </div>
          <div className="lg:col-span-9">
            <Reveal delay="reveal-delay-1">
              <h2 className="font-display text-[8.5vw] font-light leading-[1.02] tracking-[-0.01em] sm:text-[5.2vw] lg:text-[3.6vw]">
                We don’t chase seasons. We cut <span className="italic text-[#7A4B32]">permanence</span> — a coat that
                softens with you, a shirt that wrinkles <span className="italic">honestly</span>, leather that
                remembers every wear.
              </h2>
            </Reveal>
            <Reveal delay="reveal-delay-2">
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <a href="#shop" className="group flex items-center gap-3 rounded-full bg-[#121110] px-7 py-3.5 text-[#EFECE6] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#7A4B32]">
                  <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">Shop the Icons</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
                </a>
                <div className="flex items-center gap-6 pl-2">
                  {[["GOTS wool", Leaf], ["Hand finish", Hand], ["Traceable", Eye]].map(([l, Icon]: any) => (
                    <span key={l as string} className="flex items-center gap-2 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#121110]/60">
                      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} /> {l as string}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* --------------------- 2. ASYMMETRIC LOOKBOOK GRID -------------------- */}
      <section id="lookbook" className="border-t border-[#121110]/10">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:pl-[90px] md:px-10 md:pl-[102px] md:py-24">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-[#121110]/30" /> Lookbook — AW26</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-[0.95] sm:text-7xl">
                  Worn <span className="italic text-[#7A4B32]">in motion,</span>
                  <br />cut for stillness.
                </h2>
              </div>
              <p className="max-w-xs font-sans text-[12px] font-light leading-relaxed tracking-wide text-[#121110]/60">
                Shot on film in Lisbon — no retouching, no styling tricks. Parallax at different speeds, like memory.
              </p>
            </div>
          </Reveal>

          <div className="mt-14 grid grid-cols-12 gap-4 md:gap-6">
            {/* Look 01 — large left */}
            <div className="col-span-12 md:col-span-7">
              <Reveal>
                <div className="group relative">
                  <ParallaxImg src={IMG("photo-1539109136881-3be0616acf4b", 1400)} alt="Structured Wool Coat" speed={0.08} className="aspect-[4/5] bg-[#e2ddd2]" />
                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span className="rounded-full bg-[#EFECE6]/90 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur">Look 01</span>
                    <span className="rounded-full bg-[#121110]/80 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-white backdrop-blur">Structured Wool Coat</span>
                  </div>
                  <div className="mt-4 flex items-start justify-between border-t border-[#121110]/10 pt-4">
                    <div>
                      <p className="font-display text-2xl font-light italic">The Sculpt Coat — €1,890</p>
                      <Meta className="mt-1">Outerwear · Virgin Merino 480gsm</Meta>
                    </div>
                    <button onClick={() => addToBag(PRODUCTS[0])} className="group/btn flex h-11 w-11 items-center justify-center rounded-full border border-[#121110]/20 transition-all duration-500 hover:bg-[#121110] hover:text-white" aria-label="Quick add coat">
                      <Plus className="h-4 w-4 transition-transform duration-500 group-hover/btn:rotate-90" />
                    </button>
                  </div>
                </div>
              </Reveal>
            </div>
            {/* right column stacked */}
            <div className="col-span-12 flex flex-col gap-4 md:col-span-5 md:gap-6 md:pt-24">
              <Reveal delay="reveal-delay-1">
                <div className="group relative">
                  <ParallaxImg src={IMG("photo-1496747611176-843222e1e57c", 1000)} alt="Raw Silk Shirt" speed={0.14} className="aspect-[3/4] bg-[#e2ddd2]" />
                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span className="rounded-full bg-[#EFECE6]/90 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur">Look 02</span>
                  </div>
                  <div className="mt-4 border-t border-[#121110]/10 pt-4">
                    <p className="font-display text-2xl font-light italic">Raw Silk Shirt — €480</p>
                    <Meta className="mt-1">Knitwear · Slubbed raw silk</Meta>
                  </div>
                </div>
              </Reveal>
              <Reveal delay="reveal-delay-2">
                <div className="grid grid-cols-2 gap-4">
                  <ParallaxImg src={IMG("photo-1495385794356-15371f348c31", 800)} alt="Street look" speed={0.18} className="aspect-[3/4] bg-[#e2ddd2]" />
                  <div className="flex flex-col justify-between border border-[#121110]/10 bg-[#e6e1d6]/60 p-5">
                    <Meta>Note — 04</Meta>
                    <p className="font-display text-[22px] font-light italic leading-snug">“Elegance is refusal — of noise, of excess.”</p>
                    <Meta className="!text-[#7A4B32]">After Véra, 1974</Meta>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* bottom row: bag feature + texture */}
            <div className="col-span-12 md:col-span-5">
              <Reveal>
                <div className="group relative md:-mt-10">
                  <ParallaxImg src={IMG("photo-1584917865442-de89df76afd3", 1000)} alt="Sculpted Leather Bag" speed={0.1} className="aspect-[4/5] bg-[#e2ddd2]" />
                  <div className="absolute left-4 top-4 flex items-center gap-2">
                    <span className="rounded-full bg-[#EFECE6]/90 px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] backdrop-blur">Look 03</span>
                    <span className="rounded-full bg-[#7A4B32] px-3 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-white">Sculpted Bag</span>
                  </div>
                  <div className="mt-4 flex items-start justify-between border-t border-[#121110]/10 pt-4">
                    <div>
                      <p className="font-display text-2xl font-light italic">Sculpted Leather Tote — €1,450</p>
                      <Meta className="mt-1">Leather · Veg-tanned, hand-moulded</Meta>
                    </div>
                    <button onClick={() => addToBag(PRODUCTS[1])} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#121110]/20 transition-all duration-500 hover:bg-[#121110] hover:text-white" aria-label="Quick add bag">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Reveal>
            </div>
            <div className="col-span-12 md:col-span-7">
              <Reveal delay="reveal-delay-1">
                <div className="grid gap-4 md:grid-cols-2 md:gap-6 md:pt-16">
                  <ParallaxImg src={IMG("photo-1434389677669-e08b4cac3105", 900)} alt="Fabric stack" speed={0.16} className="aspect-[3/4] bg-[#e2ddd2]" />
                  <ParallaxImg src={IMG("photo-1529139574466-a303027c1d8b", 900)} alt="Trench in motion" speed={0.07} className="aspect-[3/4] bg-[#e2ddd2] md:mt-16" />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#121110]/10 pt-4">
                  <Meta>Film — Lisbon, 07:12 AM · Portra 400</Meta>
                  <a href="#craft" className="luxe-link font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">Fabric & Craft</a>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------- FABRIC & CRAFT HOTSPOTS --------------------- */}
      <section id="craft" className="border-t border-[#121110]/10 bg-[#e6e1d6]/50">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:pl-[90px] md:px-10 md:pl-[102px] md:py-28">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-[#7A4B32]" /> Fabric & Craft — Interactive</Meta>
                <h2 className="mt-4 max-w-2xl font-display text-5xl font-light leading-[0.95] sm:text-7xl">
                  Touch the <span className="italic text-[#7A4B32]">garment.</span>
                </h2>
              </div>
              <p className="flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-[#121110]/60">
                <span className="relative flex h-2.5 w-2.5"><span className="hotspot-ping absolute h-full w-full rounded-full bg-[#7A4B32]" /><span className="h-2.5 w-2.5 rounded-full bg-[#7A4B32]" /></span>
                Tap the markers to inspect
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            {/* garment image with hotspots */}
            <Reveal className="lg:col-span-7">
              <div className="group relative overflow-hidden bg-[#121110]">
                <img
                  src={IMG("photo-1544022613-e87ca75a784a", 1400)}
                  alt="Wool coat — craft detail"
                  className="aspect-[4/5] w-full object-cover opacity-95 transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] sm:aspect-[16/13] lg:aspect-[4/4.4]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
                {HOTSPOTS.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setActiveHotspot(h.id)}
                    style={{ left: h.x, top: h.y }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    aria-label={h.title}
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
                    <div key={h.id} className="animate-fadeUp rounded-none border border-white/20 bg-[#121110]/75 p-5 text-white backdrop-blur-xl">
                      <Meta light className="!text-white/60">0{h.id} — {h.title}</Meta>
                      <p className="mt-2 font-display text-2xl font-light italic leading-tight">{h.spec}</p>
                      <p className="mt-2 font-sans text-[12px] font-light leading-relaxed text-white/70">{h.detail}</p>
                    </div>
                  ))}
                </div>
                <div className="absolute right-4 top-4 hidden items-center gap-2 rounded-full bg-black/40 px-4 py-2 backdrop-blur-md sm:flex">
                  <Ruler className="h-3.5 w-3.5 text-white" />
                  <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-white">True to size — Model wears S</span>
                </div>
              </div>
            </Reveal>

            {/* spec list */}
            <div className="lg:col-span-5">
              <Reveal delay="reveal-delay-1" className="h-full">
                <div className="flex h-full flex-col border border-[#121110]/12 bg-[#EFECE6]">
                  <div className="flex items-center justify-between border-b border-[#121110]/10 px-6 py-5">
                    <Meta>Specification — Sculpt Coat N°1</Meta>
                    <Feather className="h-4 w-4 text-[#7A4B32]" />
                  </div>
                  <div className="flex-1">
                    {HOTSPOTS.map((h) => (
                      <button
                        key={h.id}
                        onClick={() => setActiveHotspot(h.id)}
                        className={`group flex w-full items-start gap-5 border-b border-[#121110]/10 px-6 py-6 text-left transition-all duration-500 ${activeHotspot === h.id ? "bg-[#121110] text-[#EFECE6]" : "hover:bg-[#121110]/[0.04]"}`}
                      >
                        <span className={`font-display text-3xl font-light italic ${activeHotspot === h.id ? "text-[#c9a88a]" : "text-[#121110]/30"}`}>0{h.id}</span>
                        <span className="flex-1">
                          <span className="font-sans text-[11px] font-bold uppercase tracking-[0.24em]">{h.title}</span>
                          <span className={`mt-1 block font-display text-xl font-light italic ${activeHotspot === h.id ? "text-white" : "text-[#121110]/80"}`}>{h.spec}</span>
                          <span className={`mt-2 block max-w-md font-sans text-[12px] font-light leading-relaxed transition-all duration-500 ${activeHotspot === h.id ? "text-white/70" : "text-[#121110]/55"}`}>{h.detail}</span>
                        </span>
                        <ArrowUpRight className={`mt-1 h-4 w-4 transition-all duration-500 ${activeHotspot === h.id ? "rotate-45 text-[#c9a88a]" : "opacity-30 group-hover:opacity-100"}`} />
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 divide-x divide-[#121110]/10 border-t border-[#121110]/10">
                    {[["480", "gsm weight"], ["100%", "virgin wool"], ["06h", "handwork"]].map(([v, l]) => (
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
      <section id="shop" className="border-t border-[#121110]/10">
        <div className="mx-auto max-w-[1600px] px-5 pt-16 sm:pl-[90px] md:px-10 md:pl-[102px] md:pt-24">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-[#121110]/30" /> The Edit — Quick Shop</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-[0.95] sm:text-7xl">
                  Eight pieces, <span className="italic text-[#7A4B32]">no noise.</span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => scrollStrip(-1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#121110]/15 transition-all duration-500 hover:bg-[#121110] hover:text-white" aria-label="Scroll left">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button onClick={() => scrollStrip(1)} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#121110]/15 transition-all duration-500 hover:bg-[#121110] hover:text-white" aria-label="Scroll right">
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span className="ml-2 hidden font-sans text-[10px] font-semibold uppercase tracking-[0.24em] text-[#121110]/50 sm:block">Drag to explore —</span>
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
            className="drag-scroll no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:pl-[90px] md:px-10 md:pl-[102px] select-none"
          >
            {EDITORIAL_STRIP.map((e, i) => (
              <div key={e.n} className="group relative w-[68vw] shrink-0 snap-start overflow-hidden bg-[#e2ddd2] sm:w-[340px]">
                <img src={e.img} alt={e.t} draggable={false} className="luxe-img aspect-[3/4] w-full object-cover pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-5">
                  <div>
                    <p className="font-sans text-[10px] font-bold uppercase tracking-[0.26em] text-white/70">{e.n}</p>
                    <p className="mt-1 font-display text-2xl font-light italic text-white">{e.t}</p>
                  </div>
                  <span className="font-display text-4xl font-light text-white/30">0{i + 1}</span>
                </div>
              </div>
            ))}
            <a href="#grid" className="flex w-[68vw] shrink-0 snap-start flex-col items-start justify-between border border-[#121110]/15 bg-[#121110] p-8 text-[#EFECE6] sm:w-[340px]">
              <Asterisk className="h-8 w-8 text-[#c9a88a]" />
              <div>
                <p className="font-display text-4xl font-light italic leading-tight">View all<br />32 looks</p>
                <span className="mt-4 inline-flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">Open grid <ArrowRight className="h-4 w-4" /></span>
              </div>
            </a>
          </div>
        </div>

        {/* filter + grid */}
        <div id="grid" className="mx-auto max-w-[1600px] px-5 py-14 sm:pl-[90px] md:px-10 md:pl-[102px]">
          <Reveal>
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[#121110]/10 py-4">
              <div className="flex flex-wrap gap-2">
                {(["All", "Outerwear", "Knitwear", "Leather"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-full border px-5 py-2.5 font-sans text-[11px] font-semibold uppercase tracking-[0.22em] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      filter === f ? "border-[#121110] bg-[#121110] text-[#EFECE6]" : "border-[#121110]/15 bg-transparent text-[#121110]/70 hover:border-[#121110]/40 hover:text-[#121110]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <Meta>{filtered.length} pieces — AW26</Meta>
            </div>
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 md:gap-x-6">
            {filtered.map((p, idx) => {
              const size = getSize(p.id);
              const key = `${p.id}-${size}`;
              const isAdded = added[key];
              const wished = wishlist.has(p.id);
              return (
                <div key={p.id} className="group animate-fadeUp" style={{ animationDelay: `${idx * 70}ms` }}>
                  <div className="relative overflow-hidden bg-[#e2ddd2]">
                    <div className="relative aspect-[3/4]">
                      <img src={p.front} alt={`${p.name} front`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-0 group-hover:scale-[1.04]" />
                      <img src={p.detail} alt={`${p.name} detail`} loading="lazy" className="absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100 group-hover:opacity-100" />
                    </div>
                    <div className="absolute left-3 top-3 flex gap-2">
                      <span className="bg-[#EFECE6]/90 px-3 py-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.22em] backdrop-blur">0{idx + 1}</span>
                      {p.tag && (
                        <span className={`px-3 py-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.22em] ${p.tag === "Limited" ? "bg-[#7A4B32] text-white" : "bg-[#121110] text-white"}`}>{p.tag}</span>
                      )}
                    </div>
                    <button
                      onClick={() => toggleWish(p.id)}
                      aria-label="Wishlist"
                      className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all duration-500 ${wished ? "bg-[#7A4B32] text-white" : "bg-white/70 text-[#121110] hover:bg-white"}`}
                    >
                      <Heart className={`h-4 w-4 ${wished ? "fill-current" : ""}`} strokeWidth={1.5} />
                    </button>
                    <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0 group-hover:opacity-100">
                      <button
                        onClick={() => addToBag(p)}
                        className={`flex w-full items-center justify-center gap-2 py-3.5 font-sans text-[11px] font-bold uppercase tracking-[0.22em] backdrop-blur-xl transition-all duration-500 ${isAdded ? "bg-[#7A4B32] text-white" : "bg-[#121110]/85 text-white hover:bg-[#121110]"}`}
                      >
                        {isAdded ? (<><Check className="h-4 w-4" /> Added — {size}</>) : (<><ShoppingBag className="h-4 w-4" strokeWidth={1.5} /> Add to Bag — {fmt(p.price)}</>)}
                      </button>
                    </div>
                  </div>
                  <div className="pt-4">
                    <div className="flex items-center justify-between">
                      <Meta className="!text-[9px]">{p.category} — AW26</Meta>
                      <Meta className="!text-[9px]">{fmt(p.price)}</Meta>
                    </div>
                    <h3 className="mt-1.5 font-display text-[26px] font-medium leading-none">{p.name}</h3>
                    <p className="mt-1 font-sans text-[12px] font-light text-[#121110]/55">{p.desc}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex gap-1.5">
                        {["XS", "S", "M", "L"].map((s) => (
                          <button
                            key={s}
                            onClick={() => setSizes((m) => ({ ...m, [p.id]: s }))}
                            className={`flex h-8 min-w-8 items-center justify-center rounded-full border px-2 font-sans text-[10px] font-bold tracking-[0.08em] transition-all duration-500 ${size === s ? "border-[#121110] bg-[#121110] text-white" : "border-[#121110]/15 text-[#121110]/60 hover:border-[#121110]/50 hover:text-[#121110]"}`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                      <button onClick={() => addToBag(p)} className="luxe-link font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-[#7A4B32]">
                        Quick add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Reveal>
            <div className="mt-14 flex flex-col items-center justify-between gap-4 border border-[#121110]/12 bg-[#e6e1d6]/50 px-6 py-6 sm:flex-row md:px-10">
              <div className="flex items-center gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#121110] text-white"><Truck className="h-4 w-4" strokeWidth={1.5} /></span>
                <p className="font-sans text-[12px] font-medium tracking-wide text-[#121110]/70">Complimentary express shipping on orders over $1,000 · 30-day atelier returns</p>
              </div>
              <button onClick={() => setCartOpen(true)} className="group flex items-center gap-3 rounded-full border border-[#121110] px-6 py-3 transition-all duration-500 hover:bg-[#121110] hover:text-white">
                <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">Review Bag ({cartCount})</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* --------------------------- 4. DARK ATELIER --------------------------- */}
      <section id="atelier" className="relative overflow-hidden bg-[#121110] text-[#EFECE6]">
        <div className="grain absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-0 top-8 overflow-hidden opacity-[0.08]">
          <div className="animate-marquee-slow flex w-max whitespace-nowrap">
            {[0, 1].map((k) => (
              <span key={k} className="font-display text-[11vw] font-light italic leading-none">Atelier Véra — Porto — Paris —&nbsp;</span>
            ))}
          </div>
        </div>
        <div className="relative mx-auto max-w-[1600px] px-5 py-20 sm:pl-[90px] md:px-10 md:pl-[102px] md:py-32">
          <Reveal>
            <Meta light className="flex items-center gap-3"><span className="h-px w-8 bg-white/40" /> The Atelier — Since 1974</Meta>
            <h2 className="mt-5 max-w-4xl font-display text-5xl font-light leading-[0.95] sm:text-7xl lg:text-8xl">
              Slow made, <span className="italic text-[#c9a88a]">in daylight.</span>
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-10 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="relative overflow-hidden">
                <img src={IMG("photo-1558769132-cb1aea458c5e", 1200)} alt="Atelier fabrics" className="luxe-img aspect-[4/5] w-full object-cover" />
                <div className="absolute bottom-4 left-4 rounded-full bg-black/50 px-4 py-2 backdrop-blur-md font-sans text-[10px] font-semibold uppercase tracking-[0.22em]">Fabric Library — Biella Wool</div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <img src={IMG("photo-1441986300917-64674bd600d8", 800)} alt="Atelier store" className="aspect-square w-full object-cover" />
                <img src={IMG("photo-1445205170230-053b83016050", 800)} alt="Coat rack" className="aspect-square w-full object-cover" />
              </div>
            </Reveal>
            <div className="lg:col-span-7">
              <Reveal delay="reveal-delay-1">
                <p className="font-display text-3xl font-light italic leading-snug text-white/85 sm:text-4xl">
                  “A machine can sew a seam in seconds. Only a hand can decide where the cloth wants to fall.”
                </p>
                <p className="mt-4 font-sans text-[11px] font-semibold uppercase tracking-[0.28em] text-white/50">— Hélène Véra, Founder</p>
              </Reveal>
              <div className="mt-10 grid border-t border-white/15 sm:grid-cols-3">
                {[
                  ["01", "Cut", "Single-layer cutting. No bundles, no shortcuts — each panel cut for one body."],
                  ["02", "Shape", "Hand-padded lapels, floating canvas. The shoulder is sculpted, never glued."],
                  ["03", "Finish", "Saddle-stitch, bound seams, horn buttons. Signed inside by the artisan."],
                ].map(([n, t, d], i) => (
                  <Reveal key={n} delay={i === 1 ? "reveal-delay-1" : i === 2 ? "reveal-delay-2" : ""}>
                    <div className="border-b border-white/15 px-2 py-8 sm:border-b-0 sm:border-r sm:px-6 sm:first:pl-0 sm:last:border-r-0">
                      <p className="font-display text-5xl font-light text-[#c9a88a]">{n}</p>
                      <p className="mt-3 font-sans text-[12px] font-bold uppercase tracking-[0.28em]">{t}</p>
                      <p className="mt-3 font-sans text-[13px] font-light leading-relaxed text-white/60">{d}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
              <Reveal delay="reveal-delay-2">
                <div className="mt-10 flex flex-wrap gap-8 border-t border-white/15 pt-8">
                  {[["52", "Artisans"], ["06h", "Per coat"], ["100%", "Traceable"]].map(([v, l]) => (
                    <div key={l} className="flex items-baseline gap-3">
                      <span className="font-display text-6xl font-light">{v}</span>
                      <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.26em] text-white/50">{l}</span>
                    </div>
                  ))}
                  <a href="#shop" className="ml-auto hidden items-center gap-3 self-center rounded-full border border-white/25 px-6 py-3 transition-all duration-500 hover:bg-white hover:text-[#121110] sm:flex">
                    <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.24em]">Shop Handmade</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ JOURNAL ------------------------------ */}
      <section id="journal" className="border-t border-[#121110]/10">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:pl-[90px] md:px-10 md:pl-[102px] md:py-24">
          <Reveal>
            <div className="flex items-end justify-between">
              <div>
                <Meta className="flex items-center gap-3"><span className="h-px w-8 bg-[#121110]/30" /> Journal — Notes on Wearing</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-none sm:text-6xl">Reading <span className="italic text-[#7A4B32]">room.</span></h2>
              </div>
              <a href="#journal" className="luxe-link hidden font-sans text-[11px] font-semibold uppercase tracking-[0.24em] sm:block">All stories</a>
            </div>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { img: IMG("photo-1483985988355-763728e1935b", 900), cat: "Wardrobe", title: "The 8-piece winter: what remains when noise goes", read: "6 min" },
              { img: IMG("photo-1495385794356-15371f348c31", 900), cat: "Muse", title: "Lisbon at 7AM — how the trench was really worn", read: "4 min" },
              { img: IMG("photo-1524504388940-b1c1722653e1", 900), cat: "Care", title: "Brush, rest, repair: a coat for thirty years", read: "8 min" },
            ].map((j, i) => (
              <Reveal key={j.title} delay={i === 1 ? "reveal-delay-1" : i === 2 ? "reveal-delay-2" : ""}>
                <a href="#journal" className="group block">
                  <div className="overflow-hidden bg-[#e2ddd2]">
                    <img src={j.img} alt={j.title} loading="lazy" className="luxe-img aspect-[4/5] w-full object-cover" />
                  </div>
                  <div className="flex items-center justify-between border-b border-[#121110]/10 py-4">
                    <Meta>{j.cat} — {j.read} read</Meta>
                    <ArrowUpRight className="h-4 w-4 opacity-40 transition-all duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </div>
                  <p className="mt-3 font-display text-[26px] font-light leading-tight transition-colors duration-500 group-hover:text-[#7A4B32]">{j.title}</p>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------ NEWSLETTER + FOOTER ------------------------------ */}
      <footer className="border-t border-[#121110]/10 bg-[#e6e1d6]/40">
        <div className="mx-auto max-w-[1600px] px-5 py-16 sm:pl-[90px] md:px-10 md:pl-[102px]">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Reveal>
                <Meta>Private List — 10% off first order</Meta>
                <h2 className="mt-4 font-display text-5xl font-light leading-[0.95] sm:text-6xl">First to know,<br /><span className="italic text-[#7A4B32]">never spammed.</span></h2>
                {subscribed ? (
                  <div className="animate-fadeUp mt-6 flex max-w-md items-center gap-3 border border-[#121110]/15 bg-[#EFECE6] px-5 py-4">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#121110] text-white"><Check className="h-4 w-4" /></span>
                    <p className="font-sans text-[12px] font-medium tracking-wide">Welcome to the atelier list — check your inbox.</p>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => { e.preventDefault(); if (email.includes("@")) setSubscribed(true); }}
                    className="mt-6 flex max-w-md items-center border border-[#121110]/20 bg-[#EFECE6] p-1.5 transition-all duration-500 focus-within:border-[#121110]"
                  >
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      type="email"
                      required
                      className="w-full bg-transparent px-4 py-3 font-sans text-[13px] tracking-wide outline-none placeholder:text-[#121110]/40"
                    />
                    <button type="submit" className="flex shrink-0 items-center gap-2 rounded-none bg-[#121110] px-6 py-3 text-white transition-all duration-500 hover:bg-[#7A4B32]">
                      <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.22em]">Join</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                )}
                <p className="mt-3 font-sans text-[11px] font-light text-[#121110]/50">One letter a month. Atelier visits, early access, repair guides.</p>
              </Reveal>
            </div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6">
              {[
                ["House", ["Lookbook", "Collections", "Atelier", "Journal", "Careers"]],
                ["Client", ["Shipping & Returns", "Size Guide", "Repairs", "Contact", "FAQ"]],
                ["Connect", ["Instagram", "Pinterest", "Are.na", "Spotify", "Newsletter"]],
              ].map(([h, links]) => (
                <div key={h as string}>
                  <Meta>{h as string}</Meta>
                  <ul className="mt-4 space-y-3">
                    {(links as string[]).map((l) => (
                      <li key={l}>
                        <a href="#top" className="luxe-link font-sans text-[12px] font-medium uppercase tracking-[0.18em] text-[#121110]/70 hover:text-[#121110]">{l}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-16 select-none overflow-hidden">
            <p className="font-italiana whitespace-nowrap text-center text-[13.5vw] leading-[0.9] tracking-[0.02em] text-[#121110]/90 lg:text-[10vw]">
              ATELIER VÉRA
            </p>
          </div>
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#121110]/10 pt-6 sm:flex-row">
            <Meta className="!text-[9px]">© 2026 Atelier Véra — All rights reserved</Meta>
            <Meta className="!text-[9px]">AW26 N°04 · Designed in Paris, Made in Porto</Meta>
            <div className="flex gap-5">
              {["Terms", "Privacy"].map((l) => (
                <a key={l} href="#top" className="font-sans text-[9px] font-semibold uppercase tracking-[0.24em] text-[#121110]/50 hover:text-[#121110]">{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* ------------------------- 4. SLIDE-OVER BAG DRAWER ------------------------- */}
      <div className={`fixed inset-0 z-[80] ${cartOpen ? "" : "pointer-events-none"}`}>
        <div onClick={() => setCartOpen(false)} className={`absolute inset-0 bg-[#121110]/45 backdrop-blur-sm transition-opacity duration-500 ${cartOpen ? "opacity-100" : "opacity-0"}`} />
        <aside className={`absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-[#EFECE6] shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${cartOpen ? "translate-x-0" : "translate-x-full"}`}>
          <div className="flex items-center justify-between border-b border-[#121110]/10 px-6 py-5">
            <div className="flex items-center gap-3">
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
              <span className="font-sans text-[12px] font-bold uppercase tracking-[0.26em]">Shopping Bag ({cartCount})</span>
            </div>
            <button onClick={() => setCartOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#121110]/15 transition-all duration-500 hover:bg-[#121110] hover:text-white" aria-label="Close bag">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* free shipping bar */}
          <div className="border-b border-[#121110]/10 px-6 py-4">
            <div className="flex items-center gap-3">
              <Truck className="h-4 w-4 text-[#7A4B32]" strokeWidth={1.5} />
              <p className="font-sans text-[11px] font-medium tracking-wide text-[#121110]/70">
                {subtotal >= SHIP_FREE ? (
                  <span><span className="font-bold text-[#7A4B32]">Unlocked</span> — complimentary express shipping</span>
                ) : (
                  <span><span className="font-bold">{fmt(SHIP_FREE - subtotal)}</span> away from complimentary express shipping</span>
                )}
              </p>
            </div>
            <div className="mt-3 h-[5px] w-full overflow-hidden rounded-full bg-[#121110]/10">
              <div className="h-full rounded-full bg-[#7A4B32] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" style={{ width: `${shipProgress * 100}%` }} />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#121110]/15"><ShoppingBag className="h-6 w-6 opacity-40" strokeWidth={1} /></span>
                <p className="mt-6 font-display text-3xl font-light italic">Your bag is empty.</p>
                <p className="mt-2 max-w-[240px] font-sans text-[12px] font-light leading-relaxed text-[#121110]/55">Eight icons, zero noise. Start with the Sculpt Coat.</p>
                <button onClick={() => { setCartOpen(false); document.querySelector("#shop")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-6 rounded-full bg-[#121110] px-7 py-3 font-sans text-[11px] font-semibold uppercase tracking-[0.24em] text-white transition-all duration-500 hover:bg-[#7A4B32]">
                  Explore AW26
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-[#121110]/10">
                {cart.map((item) => (
                  <li key={item.key} className="animate-fadeUp flex gap-4 py-5">
                    <div className="h-28 w-[88px] shrink-0 overflow-hidden bg-[#e2ddd2]">
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-[19px] font-medium leading-tight">{item.name}</p>
                          <p className="mt-1 font-sans text-[10px] font-semibold uppercase tracking-[0.22em] text-[#121110]/50">Size {item.size} · AW26</p>
                        </div>
                        <button onClick={() => removeItem(item.key)} className="text-[#121110]/40 transition-colors duration-300 hover:text-[#7A4B32]" aria-label="Remove">
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between pt-3">
                        <div className="flex items-center rounded-full border border-[#121110]/15">
                          <button onClick={() => updateQty(item.key, -1)} className="flex h-8 w-8 items-center justify-center transition-all duration-300 hover:text-[#7A4B32]" aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-6 text-center font-sans text-[12px] font-bold">{item.qty}</span>
                          <button onClick={() => updateQty(item.key, 1)} className="flex h-8 w-8 items-center justify-center transition-all duration-300 hover:text-[#7A4B32]" aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                        <p className="font-sans text-[13px] font-bold tracking-wide">{fmt(item.price * item.qty)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {cart.length > 0 && (
            <div className="border-t border-[#121110]/10 bg-[#e6e1d6]/40 px-6 py-5">
              <div className="space-y-2 font-sans text-[12px] tracking-wide text-[#121110]/70">
                <div className="flex justify-between"><span className="uppercase tracking-[0.18em] text-[11px]">Subtotal</span><span className="font-bold text-[#121110]">{fmt(subtotal)}</span></div>
                <div className="flex justify-between"><span className="uppercase tracking-[0.18em] text-[11px]">Express shipping</span><span className="font-bold text-[#121110]">{shipping === 0 ? "Complimentary" : fmt(shipping)}</span></div>
                <div className="flex justify-between border-t border-[#121110]/10 pt-3 text-[14px]"><span className="font-bold uppercase tracking-[0.18em] text-[12px] text-[#121110]">Total</span><span className="font-bold text-[#121110]">{fmt(subtotal + shipping)}</span></div>
              </div>
              <button className="group mt-4 flex w-full items-center justify-center gap-2 bg-[#121110] py-4 text-white transition-all duration-500 hover:bg-[#7A4B32]">
                <span className="font-sans text-[12px] font-bold uppercase tracking-[0.26em]">Checkout — {fmt(subtotal + shipping)}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1" />
              </button>
              <button onClick={() => setCartOpen(false)} className="mt-2 w-full py-2 text-center font-sans text-[11px] font-semibold uppercase tracking-[0.22em] text-[#121110]/60 hover:text-[#121110]">
                Continue shopping
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* toast */}
      {toast && (
        <div key={toast.id} className="animate-toastIn fixed bottom-6 left-5 z-[90] flex max-w-[calc(100vw-40px)] items-center gap-3 border border-white/10 bg-[#121110] py-3 pl-4 pr-5 text-white shadow-2xl sm:left-[90px]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7A4B32]"><Check className="h-4 w-4" /></span>
          <p className="font-sans text-[12px] font-medium tracking-wide">{toast.msg}</p>
          <button onClick={() => setCartOpen(true)} className="ml-2 shrink-0 font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#c9a88a] hover:text-white">View</button>
        </div>
      )}
    </div>
  );
}
