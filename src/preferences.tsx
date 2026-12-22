import { useLayoutEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { COPY, type Lang } from "./i18n";

export type Theme = "light" | "dark";

const read = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the choice simply lasts for this visit */
  }
};

/** Language and theme, remembered between visits. Defaults: English, light.
    The same keys are read by the inline script in index.html to avoid a flash. */
export function usePreferences() {
  const [lang, setLang] = useState<Lang>(() => (read("vera-lang") === "ar" ? "ar" : "en"));
  const [theme, setTheme] = useState<Theme>(() => (read("vera-theme") === "dark" ? "dark" : "light"));
  const t = COPY[lang];

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = t.dir;
    document.title = t.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.meta.description);
    write("vera-lang", lang);
  }, [lang, t]);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    write("vera-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((v) => (v === "dark" ? "light" : "dark"));

  return { lang, setLang, theme, toggleTheme, t };
}

type ControlsProps = ReturnType<typeof usePreferences> & {
  /** bar: on the dark announcement strip · header: two round buttons · menu: mobile drawer */
  variant: "bar" | "header" | "menu";
  className?: string;
};

const LANG_NAMES: Record<Lang, string> = { en: "EN", ar: "عربي" };

export function PreferenceControls({ lang, setLang, theme, toggleTheme, t, variant, className = "" }: ControlsProps) {
  const ThemeIcon = theme === "dark" ? Sun : Moon;
  const themeLabel = theme === "dark" ? t.prefs.toLight : t.prefs.toDark;
  const other: Lang = lang === "ar" ? "en" : "ar";

  if (variant === "header") {
    const round =
      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line/15 transition-all duration-500 hover:bg-ink hover:text-page";
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        <button type="button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel} className={round}>
          <ThemeIcon className="h-4 w-4" strokeWidth={1.5} />
        </button>
        <button
          type="button"
          lang={other}
          onClick={() => setLang(other)}
          aria-label={other === "ar" ? "العربية" : "English"}
          className={`${round} font-sans text-[13px] font-bold leading-none`}
        >
          {other === "ar" ? "ع" : "EN"}
        </button>
      </div>
    );
  }

  const onDark = variant === "bar";
  const frame = onDark ? "border-white/20" : "border-line/20";
  const idle = onDark ? "text-white/70 hover:text-white" : "text-ink/60 hover:text-ink";
  const active = onDark ? "bg-[#EFECE6] text-[#121110] dark:bg-accent dark:text-contrast" : "bg-ink text-page lux-fill";

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={themeLabel}
        title={themeLabel}
        className={
          onDark
            ? "flex h-6 w-6 items-center justify-center rounded-full border border-white/20 text-[#EFECE6] transition-all duration-500 hover:bg-white/10 dark:border-accent/50 dark:text-accent"
            : "flex h-9 items-center gap-2 rounded-full border border-line/20 px-4 font-sans text-[11px] font-semibold uppercase tracking-[0.2em] transition-all duration-500 hover:bg-ink hover:text-page"
        }
      >
        <ThemeIcon className="h-3.5 w-3.5" strokeWidth={1.5} />
        {!onDark && <span>{theme === "dark" ? t.prefs.light : t.prefs.dark}</span>}
      </button>
      <div role="group" aria-label={t.prefs.language} dir="ltr" className={`flex items-center rounded-full border p-0.5 ${frame}`}>
        {(["en", "ar"] as const).map((l) => (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={lang === l}
            onClick={() => setLang(l)}
            className={`rounded-full font-sans font-bold leading-none transition-all duration-500 ${
              onDark ? "flex h-[18px] min-w-8 items-center justify-center px-2 text-[10px]" : "flex h-8 min-w-12 items-center justify-center px-3 text-[12px]"
            } ${lang === l ? active : idle}`}
          >
            {LANG_NAMES[l]}
          </button>
        ))}
      </div>
    </div>
  );
}
