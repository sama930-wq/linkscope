"use client";
import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Logo } from "@/components/brand/Logo";
import { LangToggle, ThemeToggle } from "@/components/ui/toggles";
import { useLanguage } from "@/lib/language-context";

const navItems = [
  { href: "/dashboard", key: "overview", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4" },
  { href: "/dashboard/links", key: "links", icon: "M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" },
  { href: "/dashboard/collections", key: "collections", icon: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" },
  { href: "/dashboard/analytics", key: "analytics", icon: "M3 3v18h18M18 9l-5 5-4-4-3 3" },
  { href: "/dashboard/settings", key: "settings", icon: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z" },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { t, dir, lang } = useLanguage();
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "ADMIN";

  useEffect(() => {
    const root = document.documentElement;
    const validColor = (value: unknown): value is string =>
      typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);

    // Paint the device cache immediately to avoid a flash, then always
    // reconcile it with the signed-in account. Cookies/localStorage are
    // device-scoped; the profile in the database is the cross-device source
    // of truth for the user's accent preference.
    const entry = document.cookie.split("; ").find((part) => part.startsWith("ls-accent="));
    let cached = "";
    try { cached = entry ? decodeURIComponent(entry.slice("ls-accent=".length)) : ""; } catch {}
    if (validColor(cached)) root.style.setProperty("--accent-custom", cached);

    let active = true;
    const syncAccountAppearance = async () => {
      try {
        const response = await fetch("/api/me", { cache: "no-store", credentials: "same-origin" });
        if (!response.ok) return;
        const payload = await response.json();
        if (!active || !payload?.ok) return;
        const accountColor = validColor(payload.data?.accentColor) ? payload.data.accentColor : null;
        if (accountColor) {
          root.style.setProperty("--accent-custom", accountColor);
          document.cookie = `ls-accent=${encodeURIComponent(accountColor)}; path=/; max-age=31536000; samesite=lax`;
        } else {
          root.style.removeProperty("--accent-custom");
          document.cookie = "ls-accent=; path=/; max-age=0; samesite=lax";
        }
      } catch {
        // Keep the cached value if the profile endpoint is temporarily offline.
      }
    };
    void syncAccountAppearance();
    return () => { active = false; };
  }, []);
  const isActive = (href: string) => (href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href));

  function handleSignOut() {
    // Going back to the landing page after signing out is not a fresh visit,
    // so tell the next document to skip the intro once.
    try {
      sessionStorage.setItem("ls-intro-suppress", "1");
    } catch {}
    signOut({ callbackUrl: "/" });
  }

  return (
    <div dir={dir} className="app-shell" style={{ minHeight: "100vh", display: "grid", gridTemplateColumns: "270px 1fr", background: "var(--bg)" }}>
      <aside className="desktop-sidebar" style={{ borderInlineEnd: "1px solid var(--border)", padding: 22, background: "var(--card)", display: "flex", flexDirection: "column", gap: 8, position: "sticky", top: 0, height: "100vh" }}>
        <div style={{ marginBottom: 18 }}><Logo href="/dashboard" /></div>
        <div style={{ fontSize: 12, color: "var(--muted)", margin: "4px 0 8px", textTransform: "uppercase", letterSpacing: 1, fontWeight: 800 }}>{t("workspace")}</div>
        {navItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link key={item.href} href={item.href} className="sidebar-link" data-glow style={{ padding: "11px 12px", borderRadius: 12, color: active ? "var(--primary)" : "var(--fg)", background: active ? "var(--accent-soft)" : "transparent", display: "flex", alignItems: "center", gap: 10, fontWeight: active ? 800 : 600 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={item.icon} /></svg>
              <span>{t(item.key)}</span>
            </Link>
          );
        })}
        {isAdmin && (
          <>
            <div style={{ fontSize: 12, color: "var(--muted)", margin: "16px 0 8px", textTransform: "uppercase", letterSpacing: 1, fontWeight: 800 }}>{t("admin")}</div>
            <Link href="/admin" className="sidebar-link" data-glow style={{ padding: "11px 12px", borderRadius: 12, color: pathname.startsWith("/admin") ? "var(--primary)" : "var(--fg)", background: pathname.startsWith("/admin") ? "var(--accent-soft)" : "transparent", display: "flex", alignItems: "center", gap: 10, fontWeight: pathname.startsWith("/admin") ? 800 : 600 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2l8 4v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-4z"/></svg>
              <span>{t("admin_panel")}</span>
            </Link>
          </>
        )}
        <div style={{ marginTop: "auto", paddingTop: 16, borderTop: "1px solid var(--border)", fontSize: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--accent-soft)", color: "var(--primary)", display: "grid", placeItems: "center", fontWeight: 800 }}>
              {(session?.user?.name || (lang === "ar" ? "م" : "U")).slice(0, 1).toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{session?.user?.name}</div>
              <div style={{ color: "var(--muted)", fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{session?.user?.email}</div>
            </div>
          </div>
          <button onClick={handleSignOut} className="btn btn-secondary" style={{ width: "100%", padding: "10px 12px" }}>{t("sign_out")}</button>
        </div>
      </aside>

      <div style={{ minWidth: 0 }}>
        <header style={{ padding: "16px 24px", borderBottom: "1px solid var(--border)", background: "color-mix(in srgb, var(--card) 85%, transparent)", backdropFilter: "blur(10px)", position: "sticky", top: 0, zIndex: 20, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{t("dashboard")}</div>
            <div style={{ color: "var(--muted)", fontSize: 13 }}>{t("app_tagline")}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <LangToggle />
            <ThemeToggle />
          </div>
        </header>
        <main className="app-main" style={{ padding: 24, maxWidth: 1400 }}>{children}</main>
      </div>

      <nav className="mobile-nav" aria-label={t("workspace")}>
        {navItems.map((item) => {
          const active = isActive(item.href);
          return <Link key={item.href} href={item.href} className={active ? "active" : ""} data-glow>{t(item.key)}</Link>;
        })}
        {isAdmin && <Link href="/admin" className={pathname.startsWith("/admin") ? "active" : ""} data-glow>{t("admin")}</Link>}
        <button type="button" onClick={handleSignOut} aria-label={t("sign_out")} title={t("sign_out")} style={{ border: 0, background: "transparent", color: "var(--danger)", fontSize: 11, fontWeight: 800, padding: "8px 6px", borderRadius: 10, minWidth: 56, whiteSpace: "nowrap" }}>{t("sign_out")}</button>
      </nav>
    </div>
  );
}
