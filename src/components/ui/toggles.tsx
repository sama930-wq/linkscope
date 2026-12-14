"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function ThemeToggle() {
  const { t } = useLanguage();
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    const next = !dark;
    const root = document.documentElement;
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    root.style.setProperty("--ls-theme-origin-x", `${rect.left + rect.width / 2}px`);
    root.style.setProperty("--ls-theme-origin-y", `${rect.top + rect.height / 2}px`);

    const applyTheme = () => {
      root.classList.toggle("dark", next);
      localStorage.setItem("ls-theme", next ? "dark" : "light");
      document.cookie = `ls-theme=${next ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
      setDark(next);
    };

    const viewTransitionDocument = document as ViewTransitionDocument;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!viewTransitionDocument.startViewTransition || reduceMotion) {
      applyTheme();
      return;
    }

    const transition = viewTransitionDocument.startViewTransition(applyTheme);
    transition.finished.finally(() => {
      root.style.removeProperty("--ls-theme-origin-x");
      root.style.removeProperty("--ls-theme-origin-y");
    });
  }

  if (!mounted) return <div style={{ width: 38, height: 38 }} aria-hidden="true" />;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t("toggle_theme")}
      title={t("toggle_theme")}
      className="btn-ghost"
      style={{
        width: 38,
        height: 38,
        padding: 0,
        borderRadius: 10,
        border: "1px solid var(--border)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        color: "var(--fg)",
      }}
    >
      {dark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3c.2 0 .4 0 .6.02A7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}

type LanguageTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

export function LangToggle() {
  const { lang, setLang, t } = useLanguage();

  function toggleLanguage(event: React.MouseEvent<HTMLButtonElement>) {
    const next = lang === "en" ? "ar" : "en";
    const root = document.documentElement;
    const rect = event.currentTarget.getBoundingClientRect();
    root.style.setProperty("--ls-theme-origin-x", `${rect.left + rect.width / 2}px`);
    root.style.setProperty("--ls-theme-origin-y", `${rect.top + rect.height / 2}px`);
    const doc = document as LanguageTransitionDocument;
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLang(next);
      root.style.removeProperty("--ls-theme-origin-x");
      root.style.removeProperty("--ls-theme-origin-y");
      return;
    }
    const transition = doc.startViewTransition(() => setLang(next));
    transition.finished.finally(() => {
      root.style.removeProperty("--ls-theme-origin-x");
      root.style.removeProperty("--ls-theme-origin-y");
    });
  }

  return (
    <button
      onClick={toggleLanguage}
      className="btn-ghost"
      style={{ height: 38, padding: "0 12px", borderRadius: 10, border: "1px solid var(--border)", fontSize: 13, fontWeight: 700, color: "var(--fg)" }}
      aria-label={t("toggle_language")}
      title={t("toggle_language")}
    >
      {lang === "en" ? "AR" : "EN"}
    </button>
  );
}
