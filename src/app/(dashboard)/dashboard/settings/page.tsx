"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { useSession } from "next-auth/react";

export default function SettingsPage() {
  const { t, dir, apiError } = useLanguage();
  const { update } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/me");
      const data = await res.json();
      if (data.ok) { setName(data.data.name || ""); setEmail(data.data.email || ""); setBio(data.data.bio || ""); }
      setLoading(false);
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null); setMsg(null);
    const payload: any = { name, bio };
    if (password) payload.password = password;
    const res = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setErr(apiError(data)); return; }
    setMsg(t("profile_saved")); setPassword("");
    try { await update(); } catch {}
  }

  return (
    <div dir={dir} style={{ display: "grid", gap: 20, maxWidth: 760 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: -0.8 }}>{t("settings_title")}</h1>
        <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("settings_sub")}</p>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ margin: "0 0 18px", fontSize: 18, fontWeight: 800 }}>{t("profile")}</h2>
        {loading ? <div className="muted">{t("loading")}</div> : (
          <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
            <label className="label"><span>{t("name")}</span><input className="input" value={name} onChange={e=>setName(e.target.value)} required /></label>
            <label className="label"><span>{t("email")}</span><input className="input" value={email} disabled style={{ opacity: .7 }} /></label>
            <label className="label"><span>{t("bio")}</span><textarea className="input" rows={3} value={bio} onChange={e=>setBio(e.target.value)} /></label>
            <label className="label"><span>{t("new_password")}</span><input className="input" type="password" minLength={8} value={password} onChange={e=>setPassword(e.target.value)} /></label>
            {err && <div style={{ color: "var(--danger)", fontWeight: 600 }}>{err}</div>}
            {msg && <div style={{ color: "var(--success)", fontWeight: 700 }}>{msg}</div>}
            <div><button disabled={saving} className="btn btn-primary" type="submit">{saving ? t("saving") : t("save_changes")}</button></div>
          </form>
        )}
      </div>
    </div>
  );
}
