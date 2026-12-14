"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";

export function ThemeToggle() {
  const { t } = useLanguage();
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    document.body.classList.remove("ui-mode-transition");
    void document.body.offsetWidth;
    document.body.classList.add("ui-mode-transition");
    window.setTimeout(() => document.body.classList.remove("ui-mode-transition"), 320);
    localStorage.setItem("ls-theme", next ? "dark" : "light");
    // Cookie mirror so the server renders the correct theme on refresh
    // (no light/dark flash) — see RootLayout.
    document.cookie = `ls-theme=${next ? "dark" : "light"}; path=/; max-age=31536000; samesite=lax`;
  }
  if (!mounted) return <div style={{ width: 38, height: 38 }} />;
  return (
    <button onClick={toggle} aria-label={t("toggle_theme")} title={t("toggle_theme")} className="btn-ghost" style={{ width: 38, height: 38, padding: 0, borderRadius: 10, border: "1px solid var(--border)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--fg)" }}>
      {dark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3c.2 0 .4 0 .6.02A7 7 0 0 0 21 12.79z"/></svg>
      )}
    </button>
  );
}

export function LangToggle() {
  const { lang, setLang, t } = useLanguage();
  return (
    <button
      onClick={() => setLang(lang === "en" ? "ar" : "en")}
      className="btn-ghost"
      style={{ height: 38, padding: "0 12px", borderRadius: 10, border: "1px solid var(--border)", fontSize: 13, fontWeight: 700, color: "var(--fg)" }}
      aria-label={t("toggle_language")}
      title={t("toggle_language")}
    >
      {lang === "en" ? "AR" : "EN"}
    </button>
  );
}
