"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";\nimport { signIn } from "next-auth/react";
import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { LangToggle, ThemeToggle } from "@/components/ui/toggles";
import { useLanguage } from "@/lib/language-context";

export default function RegisterPage() {
  const { t, dir, apiError } = useLanguage();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const code = data?.error?.code;
        setError(code === "CONFLICT" ? t("email_in_use") : apiError(data, "registration_failed"));
        return;
      }
      // Replace the current authenticated session with the newly created account.
      // This makes "create account" work even when the visitor was already signed in.
      const session = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (session?.error) {
        setError(dir === "rtl"
          ? "تم إنشاء الحساب، لكن تعذر تسجيل الدخول إليه تلقائيًا. سجّل الخروج ثم ادخل بالحساب الجديد."
          : "Your account was created, but automatic sign-in failed. Sign out and sign in with the new account.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError(t("registration_failed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir={dir} style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "var(--bg)" }}>
      <div style={{ position: "fixed", top: 18, insetInlineEnd: 18, display: "flex", gap: 8 }}><LangToggle /><ThemeToggle /></div>
      <div className="card animate-fade-up" style={{ width: "100%", maxWidth: 460, padding: 30 }}>
        <Logo />
        <h1 style={{ margin: "22px 0 6px", fontSize: 30, fontWeight: 800, letterSpacing: -0.5 }}>{t("register_title")}</h1>
        <p style={{ margin: "0 0 22px", color: "var(--muted)", lineHeight: 1.7 }}>{t("register_sub")}</p>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
          <label className="label"><span>{t("name")}</span><input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="label"><span>{t("email")}</span><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="label"><span>{t("password")}</span><div style={{ position: "relative" }}>
              <input className="input" type={showPassword ? "text" : "password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingInlineEnd: 48 }} />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? (dir === "rtl" ? "إخفاء كلمة المرور" : "Hide password") : (dir === "rtl" ? "إظهار كلمة المرور" : "Show password")} aria-pressed={showPassword} style={{ position: "absolute", insetInlineEnd: 8, top: "50%", transform: "translateY(-50%)", width: 36, height: 36, display: "grid", placeItems: "center", border: 0, borderRadius: 8, background: "transparent", color: "var(--muted)", cursor: "pointer" }}>
                {showPassword ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18" /><path d="M10.6 10.6a2 2 0 002.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.1-2.3 3.1" /><path d="M6.2 6.2C3.9 7.6 2.7 9.7 2.5 12c.5 1.2 1.6 3 4 4.5A10 10 0 0012 19c1.2 0 2.3-.2 3.3-.6" /></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="2.7" /></svg>}
              </button>
            </div></label>
          {error && <div style={{ color: "var(--danger)", fontSize: 14, fontWeight: 600 }}>{error}</div>}
          <button disabled={loading} type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: 6 }}>{loading ? "..." : t("create_account")}</button>
        </form>
        <div style={{ marginTop: 18, fontSize: 14, color: "var(--muted)" }}>
          {t("have_account")} <Link href="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>{t("nav_signin")}</Link>
        </div>
      </div>
    </main>
  );
}
