"use client";
import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LangToggle, ThemeToggle } from "@/components/ui/toggles";
import { useLanguage } from "@/lib/language-context";

export default function ForgotPasswordPage() {
  const { t, dir } = useLanguage();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true);
    await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    setLoading(false); setDone(true);
  }
  return (
    <main dir={dir} style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "var(--bg)" }}>
      <div style={{ position: "fixed", top: 18, insetInlineEnd: 18, display: "flex", gap: 8 }}><LangToggle /><ThemeToggle /></div>
      <div className="card animate-fade-up" style={{ width: "100%", maxWidth: 440, padding: 30 }}>
        <Logo />
        <h1 style={{ margin: "22px 0 6px", fontSize: 30, fontWeight: 800, letterSpacing: -0.5 }}>{t("reset_title")}</h1>
        <p style={{ margin: "0 0 22px", color: "var(--muted)", lineHeight: 1.7 }}>{t("reset_sub")}</p>
        {done ? (
          <div style={{ lineHeight: 1.8 }}>
            <div style={{ padding: 14, borderRadius: 12, background: "rgba(22,163,74,.08)", color: "var(--success)", fontWeight: 600, marginBottom: 16 }}>{t("reset_sent")}</div>
            <Link href="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>{t("back_to_signin")}</Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
            <label className="label"><span>{t("email")}</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <button disabled={loading} type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 6 }}>{loading ? "..." : t("send_reset")}</button>
          </form>
        )}
        <div style={{ marginTop: 18, fontSize: 14 }}><Link href="/login" style={{ color: "var(--muted)" }}>{t("back_to_signin")}</Link></div>
      </div>
    </main>
  );
}
