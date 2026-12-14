"use client";
import Link from "next/link";
import { useState } from "react";
import { ThemeToggle, LangToggle } from "@/components/ui/toggles";
import { useLanguage } from "@/lib/language-context";
import { Logo } from "@/components/brand/Logo";
import { AnimatedBackground } from "@/components/landing/AnimatedBackground";
import { Intro } from "@/components/landing/Intro";

export default function Home() {
  const { t, dir, formatNumber } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const features = [
    { icon: "M3 7h18M3 12h18M3 17h18", t: t("f1_t"), d: t("f1_d") },
    { icon: "M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M9 9h6v6H9z", t: t("f2_t"), d: t("f2_d") },
    { icon: "M22 12h-4l-3 9L9 3l-3 9H2", t: t("f3_t"), d: t("f3_d") },
    { icon: "M3 3v18h18M18 9l-5 5-4-4-3 3", t: t("f4_t"), d: t("f4_d") },
    { icon: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17h3m3 0h-3m0 0v3m0-3v-3", t: t("f5_t"), d: t("f5_d") },
    { icon: "M12 2l8 4v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-4z", t: t("f6_t"), d: t("f6_d") },
  ];
  const steps = [
    { n: "01", t: t("how_1"), d: t("how_1d") },
    { n: "02", t: t("how_2"), d: t("how_2d") },
    { n: "03", t: t("how_3"), d: t("how_3d") },
  ];

  return (
    <main dir={dir} style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--fg)", overflowX: "hidden", position: "relative" }}>
      <Intro />
      <AnimatedBackground />
      <div className="landing-content">
      <div className="hero-glow" />
      <header className="container landing-header">
        <Logo />
        <nav className="landing-center-nav" aria-label="Main navigation">
          <a className="nav-link" href="#features" data-glow>{t("nav_features")}</a>
          <a className="nav-link" href="#how" data-glow>{t("nav_how")}</a>
          <a className="nav-link" href="/login" data-glow>{t("nav_signin")}</a>
        </nav>
        <div className="landing-header-actions">
          <LangToggle />
          <span className="landing-theme-toggle"><ThemeToggle /></span>
          <Link href="/login" className="btn btn-secondary landing-desktop-login" data-glow>{t("nav_signin")}</Link>
          <Link href="/register" className="btn btn-primary landing-desktop-signup">{t("nav_signup")}</Link>
          <button type="button" className="landing-menu-toggle" aria-label={mobileMenuOpen ? (dir === "rtl" ? "إغلاق القائمة" : "Close menu") : (dir === "rtl" ? "فتح القائمة" : "Open menu")} aria-expanded={mobileMenuOpen} aria-controls="landing-mobile-menu" onClick={() => setMobileMenuOpen((open) => !open)}>
            <span /><span /><span />
          </button>
        </div>
        <nav id="landing-mobile-menu" className={"landing-mobile-menu" + (mobileMenuOpen ? " is-open" : "")} aria-label="Mobile navigation" hidden={!mobileMenuOpen}>
          <a href="#features" onClick={() => setMobileMenuOpen(false)}>{t("nav_features")}</a>
          <a href="#how" onClick={() => setMobileMenuOpen(false)}>{t("nav_how")}</a>
          <Link href="/login" onClick={() => setMobileMenuOpen(false)}>{t("nav_signin")}</Link>
          <Link href="/register" className="landing-mobile-signup" onClick={() => setMobileMenuOpen(false)}>{t("nav_signup")}</Link>
        </nav>
      </header>

      <section className="container landing-hero" style={{ padding: "72px 0 32px", position: "relative", zIndex: 1, textAlign: "center" }}>
        <div className="animate-fade-up" style={{ display: "flex", justifyContent: "center", marginBottom: 22 }}>
          <span className="pill"><span style={{ width: 7, height: 7, borderRadius: 999, background: "var(--primary)" }} />{t("hero_pill")}</span>
        </div>
        <h1 className="animate-fade-up delay-1 hero-title" style={{ fontSize: "clamp(38px, 7vw, 76px)", lineHeight: 1.06, margin: "0 auto 22px", maxWidth: 940, letterSpacing: -2, fontWeight: 800 }}>
          <span>{t("hero_title_a")}</span>
          <br />
          <span className="accent-text">{t("hero_title_b")}</span>
        </h1>
        <p className="animate-fade-up delay-2 muted" style={{ fontSize: 19, maxWidth: 720, lineHeight: 1.8, margin: "0 auto 32px" }}>{t("hero_sub")}</p>
        <div className="animate-fade-up delay-3" style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/register" className="btn btn-primary" style={{ padding: "14px 28px", fontSize: 15 }}>{t("cta_start")}</Link>
          <Link href="/login" className="btn btn-secondary" style={{ padding: "14px 28px", fontSize: 15 }}>{t("cta_have")}</Link>
        </div>

        <div className="animate-fade-up delay-4" style={{ marginTop: 56, maxWidth: 980, marginLeft: "auto", marginRight: "auto" }}>
          <div className="card" style={{ padding: 8, background: "var(--bg-subtle)" }}>
            <div className="card" style={{ overflow: "hidden" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 18px", borderBottom: "1px solid var(--border)", background: "var(--card)" }}>
                <span style={{ width: 10, height: 10, borderRadius: 999, background: "#ff5f57" }} />
                <span style={{ width: 10, height: 10, borderRadius: 999, background: "#febc2e" }} />
                <span style={{ width: 10, height: 10, borderRadius: 999, background: "#28c840" }} />
                <span style={{ marginInlineStart: 12, fontSize: 12, color: "var(--muted)", fontFamily: "ui-monospace, monospace" }}>linkscope.app/dashboard</span>
              </div>
              <div className="preview-stats" style={{ padding: 24, background: "var(--bg)" }}>
                {[
                  { l: t("preview_total"), v: "128" },
                  { l: t("preview_clicks"), v: "24.3K" },
                  { l: t("preview_unique"), v: "8.1K" },
                  { l: t("preview_broken"), v: "2" },
                ].map((s) => (
                  <div key={s.l} style={{ padding: 18, borderRadius: 14, background: "var(--card)", border: "1px solid var(--border)", textAlign: dir === "rtl" ? "right" : "left" }}>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>{s.l}</div>
                    <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.5 }}>{s.v}</div>
                  </div>
                ))}
              </div>
              <div className="preview-body" style={{ padding: "0 24px 24px", background: "var(--bg)" }}>
                <div style={{ borderRadius: 14, background: "var(--card)", border: "1px solid var(--border)", padding: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12, flexWrap: "wrap" }}>
                    <div style={{ fontWeight: 800 }}>{t("preview_recent")}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("preview_real")}</div>
                  </div>
                  {[
                    { name: "github.com/vercel/next.js", code: "ls.dev/nx9k2", clicks: 4281, ok: true },
                    { name: "prisma.io/docs", code: "ls.dev/pr4m1", clicks: 2109, ok: true },
                    { name: "example.com/old-page", code: "ls.dev/old3x", clicks: 384, ok: false },
                  ].map((r) => (
                    <div key={r.code} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderTop: "1px solid var(--border)", gap: 12, fontSize: 14, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <span style={{ width: 8, height: 8, borderRadius: 999, background: r.ok ? "var(--success)" : "var(--danger)", flex: "0 0 auto" }} />
                        <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
                      </div>
                      <div style={{ display: "flex", gap: 18, alignItems: "center", color: "var(--muted)", fontSize: 13 }}>
                        <span style={{ fontFamily: "ui-monospace, monospace", color: "var(--fg)" }}>{r.code}</span>
                        <span>{formatNumber(r.clicks)} {t("clicks")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="container landing-section" style={{ padding: "56px 0 24px" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <p style={{ color: "var(--primary)", fontWeight: 800, fontSize: 14, margin: "0 0 10px" }}>{t("nav_features")}</p>
          <h2 style={{ fontSize: "clamp(28px, 4.5vw, 46px)", margin: "0 0 14px", letterSpacing: -1, fontWeight: 800 }}>{t("feat_title")}</h2>
          <p className="muted" style={{ fontSize: 17, maxWidth: 640, margin: "0 auto", lineHeight: 1.8 }}>{t("feat_sub")}</p>
        </div>
        <div className="grid-features">
          {features.map((f) => (
            <div key={f.t} className="card card-hover" style={{ padding: 24, textAlign: dir === "rtl" ? "right" : "left" }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--accent-soft)", border: "1px solid rgba(220,38,38,.12)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, color: "var(--primary)" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={f.icon} /></svg>
              </div>
              <h3 style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 800 }}>{f.t}</h3>
              <p className="muted" style={{ margin: 0, lineHeight: 1.75, fontSize: 14 }}>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="container landing-how" style={{ padding: "56px 0 24px" }}>
        <div className="card" style={{ padding: "36px 28px", background: "var(--bg-subtle)" }}>
          <h2 style={{ fontSize: "clamp(26px, 4vw, 40px)", margin: "0 0 28px", letterSpacing: -1, fontWeight: 800, textAlign: "center" }}>{t("how_title")}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20 }}>
            {steps.map((s) => (
              <div key={s.n} style={{ padding: 8, textAlign: dir === "rtl" ? "right" : "left" }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "var(--primary)", marginBottom: 10, fontFamily: "ui-monospace, monospace" }}>{s.n}</div>
                <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800 }}>{s.t}</h3>
                <p className="muted" style={{ margin: 0, lineHeight: 1.75, fontSize: 14 }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container landing-cta" style={{ padding: "48px 0 72px", textAlign: "center" }}>
        <div className="card" style={{ padding: "48px 24px", background: "linear-gradient(180deg, var(--card), var(--bg-subtle))" }}>
          <h2 style={{ fontSize: "clamp(28px, 4.5vw, 44px)", margin: "0 0 14px", letterSpacing: -1, fontWeight: 800 }}>{t("start_tracking")}</h2>
          <p className="muted" style={{ margin: "0 auto 24px", maxWidth: 560, lineHeight: 1.8, fontSize: 16 }}>{t("start_tracking_sub")}</p>
          <Link href="/register" className="btn btn-primary" style={{ padding: "14px 28px", fontSize: 15 }}>{t("cta_start")}</Link>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid var(--border)", padding: "28px 0" }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <Logo />
          <div className="muted" style={{ fontSize: 14 }}>{t("footer")}</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" className="btn-ghost" data-glow style={{ fontSize: 13 }} onClick={() => window.dispatchEvent(new Event("ls:replay-intro"))}>{t("replay_intro")}</button>
            <LangToggle /><ThemeToggle />
          </div>
        </div>
      </footer>
      </div>
    </main>
  );
}
