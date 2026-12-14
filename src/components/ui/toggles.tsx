"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { flushSync } from "react-dom";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { finished: Promise<void> };
};

// Both appearance controls use the exact same circular reveal and commit
// their React updates synchronously inside the browser's view transition.
function runUIReveal(button: HTMLButtonElement, update: () => void) {
  const root = document.documentElement;
  const rect = button.getBoundingClientRect();
  root.style.setProperty("--ls-theme-origin-x", `${rect.left + rect.width / 2}px`);
  root.style.setProperty("--ls-theme-origin-y", `${rect.top + rect.height / 2}px`);

  const clearOrigin = () => {
    root.style.removeProperty("--ls-theme-origin-x");
    root.style.removeProperty("--ls-theme-origin-y");
  };
  const commit = () => flushSync(update);
  const doc = document as ViewTransitionDocument;

  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    commit();
    clearOrigin();
    return;
  }

  const transition = doc.startViewTransition(commit);
  transition.finished.finally(clearOrigin);
}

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
    runUIReveal(event.currentTarget, () => {
      document.documentElement.classList.toggle("dark", next);
      try { localStorage.setItem("ls-theme", next ? "dark" : "light"); } catch {}
      document.cookie = `ls-theme=${next ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
      setDark(next);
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

export function LangToggle() {
  const { lang, setLang, t } = useLanguage();

  function toggleLanguage(event: React.MouseEvent<HTMLButtonElement>) {
    const next = lang === "en" ? "ar" : "en";
    runUIReveal(event.currentTarget, () => setLang(next));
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
