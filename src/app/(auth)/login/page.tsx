"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LangToggle, ThemeToggle } from "@/components/ui/toggles";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { useLanguage } from "@/lib/language-context";

function LoginInner() {
  const { t, dir } = useLanguage();
  const router = useRouter();
  const search = useSearchParams();
  const rawNext = search.get("next") || "/dashboard";
  // Only same-site relative paths (prevent open-redirect abuse).
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.includes("\\")
      ? rawNext
      : "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) { setError(t("invalid_credentials")); return; }
    router.push(next); router.refresh();
  }

  return (
    <main dir={dir} style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "var(--bg)" }}>
      <div style={{ position: "fixed", top: 18, insetInlineEnd: 18, display: "flex", gap: 8 }}><LangToggle /><ThemeToggle /></div>
      <div className="card animate-fade-up" style={{ width: "100%", maxWidth: 440, padding: 30 }}>
        <Logo />
        <h1 style={{ margin: "22px 0 6px", fontSize: 30, fontWeight: 800, letterSpacing: -0.5 }}>{t("sign_in_title")}</h1>
        <p style={{ margin: "0 0 22px", color: "var(--muted)", lineHeight: 1.7 }}>{t("sign_in_sub")}</p>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
          <label className="label"><span>{t("email")}</span>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" /></label>
          <label className="label"><span>{t("password")}</span>
            <div style={{ position: "relative" }}>
              <input className="input" type={showPassword ? "text" : "password"} required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingInlineEnd: 48, width: "100%" }} />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? (dir === "rtl" ? "إخفاء كلمة المرور" : "Hide password") : (dir === "rtl" ? "إظهار كلمة المرور" : "Show password")}
                aria-pressed={showPassword}
                title={showPassword ? (dir === "rtl" ? "إخفاء كلمة المرور" : "Hide password") : (dir === "rtl" ? "إظهار كلمة المرور" : "Show password")}
                style={{ position: "absolute", insetInlineEnd: 10, top: "50%", transform: "translateY(-50%)", display: "grid", placeItems: "center", width: 32, height: 32, padding: 0, border: 0, borderRadius: 8, background: "transparent", color: "var(--muted)", cursor: "pointer" }}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {showPassword ? <><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.1-2.3 3.1" /><path d="M6.2 6.2C3.9 7.7 2.8 9.7 2.5 12c.8 2.1 4.3 7 9.5 7 1.2 0 2.3-.2 3.3-.7" /></> : <><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="2.7" /></>}
                </svg>
              </button>
            </div></label>
          {error && <div style={{ color: "var(--danger)", fontSize: 14, fontWeight: 600 }}>{error}</div>}
          <button disabled={loading} type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 6 }}>{loading ? "..." : t("sign_in_title")}</button>
        </form>
        <div style={{ marginTop: 18, display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14, flexWrap: "wrap" }}>
          <Link href="/forgot-password" style={{ color: "var(--muted)" }}>{t("forgot_password")}</Link>
          <Link href="/register" style={{ color: "var(--primary)", fontWeight: 700 }}>{t("create_account")}</Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<LoadingScreen />}><LoginInner /></Suspense>;
}
