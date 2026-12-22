/* Owner's back office at /admin, protected by Cloudflare Access. */
import { useEffect, useState } from "react";
import { ExternalLink, Lock } from "lucide-react";
import { PreferenceControls, usePreferences } from "../preferences";
import { ADMIN_COPY } from "./copy";
import { adminApi, Button, Message, SIGNED_OUT } from "./lib";
import Orders from "./Orders";
import Products from "./Products";
import Delivery from "./Delivery";
import Newsletter from "./Newsletter";

const TABS = ["orders", "products", "delivery", "newsletter"] as const;
type Tab = (typeof TABS)[number];

export default function Admin() {
  const prefs = usePreferences();
  const { lang, t } = prefs;
  const a = ADMIN_COPY[lang];
  const [email, setEmail] = useState<string | null>(null);
  const [denied, setDenied] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(() => {
    const hash = window.location.hash.slice(1) as Tab;
    return TABS.includes(hash) ? hash : "orders";
  });

  useEffect(() => {
    document.title = `${a.title} — ATELIER VÉRA`;
  }, [a]);

  useEffect(() => {
    const onSignedOut = (e: Event) => setDenied((e as CustomEvent<string>).detail);
    window.addEventListener(SIGNED_OUT, onSignedOut);
    adminApi<{ email: string }>("me")
      .then((me) => setEmail(me.email))
      .catch(() => setDenied((d) => d ?? "access_denied"));
    return () => window.removeEventListener(SIGNED_OUT, onSignedOut);
  }, []);

  const choose = (next: Tab) => {
    setTab(next);
    window.history.replaceState(null, "", `#${next}`);
  };

  return (
    <div className="min-h-screen bg-page font-sans text-ink">
      <header className="border-b border-line/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <p lang="en" dir="ltr" className="font-display text-xl font-semibold tracking-[0.08em]">ATELIER VÉRA</p>
            <h1 className="text-[12px] font-semibold text-ink/60">{a.title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href="/" className="inline-flex items-center gap-1.5 text-[12px] font-semibold hover:text-accent">
              <ExternalLink className="h-3.5 w-3.5" /> {a.viewStore}
            </a>
            <PreferenceControls {...prefs} variant="menu" />
          </div>
        </div>
        {email && !denied && (
          <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
            {TABS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => choose(id)}
                aria-current={tab === id ? "page" : undefined}
                className={`shrink-0 border-b-2 px-4 py-3 text-[13px] font-semibold ${tab === id ? "border-accent text-ink" : "border-transparent text-ink/50 hover:text-ink"}`}
              >
                {a.tabs[id]}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {denied ? (
          <div className="mx-auto max-w-md py-16 text-center">
            <Lock className="mx-auto h-8 w-8 text-accent" strokeWidth={1.5} />
            <p className="mt-4 font-display text-3xl font-light">{a.denied.title}</p>
            <p className="mt-3 text-[14px] text-ink/70">
              {denied === "access_not_configured" ? a.denied.notConfigured : a.denied.refused}
            </p>
            {denied !== "access_not_configured" && (
              // a full page load lets Access show its login screen
              <Button variant="primary" className="mt-6" onClick={() => window.location.assign("/admin")}>
                {a.denied.signIn}
              </Button>
            )}
          </div>
        ) : !email ? (
          <Message>{a.loading}</Message>
        ) : (
          <>
            {tab === "orders" && <Orders a={a} t={t} lang={lang} />}
            {tab === "products" && <Products a={a} t={t} lang={lang} />}
            {tab === "delivery" && <Delivery a={a} lang={lang} />}
            {tab === "newsletter" && <Newsletter a={a} />}
            <p className="mt-8 text-center text-[12px] text-ink/40" dir="auto">{a.signedInAs(email)}</p>
          </>
        )}
      </main>
    </div>
  );
}
