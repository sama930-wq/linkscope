"use client";
import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LangToggle, ThemeToggle } from "@/components/ui/toggles";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { useLanguage } from "@/lib/language-context";

function ResetInner() {
  const { t, dir, apiError } = useLanguage();
  const search = useSearchParams();
  const router = useRouter();
  const token = search.get("token") || "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(null);
    const res = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setError(apiError(data)); return; }
    router.push("/login?reset=1");
  }

  return (
    <main dir={dir} style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "var(--bg)" }}>
      <div style={{ position: "fixed", top: 18, insetInlineEnd: 18, display: "flex", gap: 8 }}><LangToggle /><ThemeToggle /></div>
      <div className="card animate-fade-up" style={{ width: "100%", maxWidth: 440, padding: 30 }}>
        <Logo />
        <h1 style={{ margin: "22px 0 6px", fontSize: 30, fontWeight: 800, letterSpacing: -0.5 }}>{t("new_password_title")}</h1>
        <p style={{ margin: "0 0 22px", color: "var(--muted)", lineHeight: 1.7 }}>{t("new_password_sub")}</p>
        {!token ? <div style={{ color: "var(--danger)", fontWeight: 600 }}>{t("missing_token")}</div> : (
          <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
            <label className="label"><span>{t("new_password")}</span>
              <input className="input" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            {error && <div style={{ color: "var(--danger)", fontSize: 14, fontWeight: 600 }}>{error}</div>}
            <button disabled={loading} type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 6 }}>{loading ? "..." : t("reset_password_btn")}</button>
          </form>
        )}
        <div style={{ marginTop: 18, fontSize: 14 }}><Link href="/login" style={{ color: "var(--muted)" }}>{t("back_to_signin")}</Link></div>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<LoadingScreen />}><ResetInner /></Suspense>;
}
