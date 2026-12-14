"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { useSession } from "next-auth/react";

const PRESET_COLORS = ["#dc2626", "#2563eb", "#7c3aed", "#059669", "#d97706"];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function applyAccent(color: string | null) {
  const root = document.documentElement;
  if (color && HEX_COLOR.test(color)) {
    root.style.setProperty("--accent-user", color);
    document.cookie = `ls-accent=${encodeURIComponent(color)}; path=/; max-age=31536000; samesite=lax`;
  } else {
    root.style.removeProperty("--accent-user");
    document.cookie = "ls-accent=; path=/; max-age=0; samesite=lax";
  }
}

/** Downscale a picked image to max 512px JPEG so it stays light in the DB. */
async function fileToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("image"));
      image.src = objectUrl;
    });
    const max = 512;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function SettingsPage() {
  const { t, dir, apiError } = useLanguage();
  const { update } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [accent, setAccent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/me");
      const data = await res.json();
      if (data.ok) {
        setName(data.data.name || "");
        setEmail(data.data.email || "");
        setBio(data.data.bio || "");
        setImage(data.data.image || null);
        const savedAccent =
          typeof data.data.accentColor === "string" && HEX_COLOR.test(data.data.accentColor)
            ? data.data.accentColor
            : null;
        setAccent(savedAccent);
        applyAccent(savedAccent);
      }
      setLoading(false);
    })();
  }, []);

  async function patchProfile(payload: Record<string, unknown>): Promise<boolean> {
    const res = await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(apiError(data));
      return false;
    }
    setErr(null);
    return true;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    setMsg(null);
    const payload: Record<string, unknown> = { name, bio };
    if (password) payload.password = password;
    const done = await patchProfile(payload);
    setSaving(false);
    if (!done) return;
    setMsg(t("profile_saved"));
    setPassword("");
    try {
      await update();
    } catch {}
  }

  async function pickAccent(color: string) {
    setAccent(color);
    applyAccent(color);
    await patchProfile({ accentColor: color.toLowerCase() });
    setMsg(t("profile_saved"));
  }

  async function onPhotoSelected(file: File | undefined) {
    if (!file) return;
    setErr(null);
    setMsg(null);
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setErr(t("photo_hint"));
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      setImage(dataUrl);
      if (await patchProfile({ image: dataUrl })) {
        setMsg(t("profile_saved"));
        try {
          await update({ image: dataUrl });
        } catch {}
      }
    } catch {
      setErr(t("photo_hint"));
    }
  }

  async function removePhoto() {
    setImage(null);
    if (await patchProfile({ image: null })) {
      setMsg(t("profile_saved"));
      try {
        await update({ image: null });
      } catch {}
    }
  }

  const initial = (name || email || "U").slice(0, 1).toUpperCase();
  const customActive = !!accent && !PRESET_COLORS.includes(accent.toLowerCase());

  return (
    <div dir={dir} style={{ display: "grid", gap: 20, maxWidth: 760 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: -0.8 }}>{t("settings_title")}</h1>
        <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("settings_sub")}</p>
      </div>

      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ margin: "0 0 18px", fontSize: 18, fontWeight: 800 }}>{t("profile")}</h2>
        {loading ? (
          <div className="muted">{t("loading")}</div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", marginBottom: 22 }}>
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image}
                  alt=""
                  style={{ width: 88, height: 88, borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border)" }}
                />
              ) : (
                <div
                  style={{
                    width: 88,
                    height: 88,
                    borderRadius: "50%",
                    background: "var(--accent-soft)",
                    color: "var(--primary)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 34,
                    fontWeight: 800,
                    border: "1px solid var(--border)",
                  }}
                >
                  {initial}
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 20, fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {name || "—"}
                </div>
                <div style={{ color: "var(--muted)", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {email}
                </div>
                <p style={{ color: "var(--muted)", fontSize: 12.5, margin: "6px 0 10px", maxWidth: 340 }}>{t("photo_hint")}</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-secondary" style={{ padding: "8px 14px" }} onClick={() => fileRef.current?.click()}>
                    {t("change_photo")}
                  </button>
                  {image && (
                    <button type="button" className="btn btn-ghost" style={{ padding: "8px 12px" }} onClick={removePhoto}>
                      {t("remove_photo")}
                    </button>
                  )}
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    hidden
                    onChange={(e) => {
                      void onPhotoSelected(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>
            </div>

            <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
              <label className="label">
                <span>{t("name")}</span>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label className="label">
                <span>{t("email")}</span>
                <input className="input" value={email} disabled style={{ opacity: 0.7 }} />
              </label>
              <label className="label">
                <span>{t("bio")}</span>
                <textarea className="input" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
              </label>
              <label className="label">
                <span>{t("new_password")}</span>
                <input className="input" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {err && <div style={{ color: "var(--danger)", fontWeight: 600 }}>{err}</div>}
              {msg && <div style={{ color: "var(--success)", fontWeight: 700 }}>{msg}</div>}
              <div>
                <button disabled={saving} className="btn btn-primary" type="submit">
                  {saving ? t("saving") : t("save_changes")}
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      <div className="card" style={{ padding: 24 }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 800 }}>{t("appearance")}</h2>
        <p style={{ margin: "0 0 16px", color: "var(--muted)", fontSize: 14 }}>{t("accent_hint")}</p>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontWeight: 700, fontSize: 14 }}>{t("accent")}</span>
          {PRESET_COLORS.map((color) => {
            const selected = accent?.toLowerCase() === color;
            return (
              <button
                key={color}
                type="button"
                aria-label={color}
                onClick={() => void pickAccent(color)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: "50%",
                  background: color,
                  border: selected ? "2px solid var(--fg)" : "2px solid var(--border)",
                  outline: selected ? "2px solid var(--fg)" : "none",
                  outlineOffset: 3,
                  cursor: "pointer",
                  padding: 0,
                }}
              />
            );
          })}
          <label
            title={t("custom_color")}
            style={{
              width: 38,
              height: 38,
              borderRadius: "50%",
              background: "conic-gradient(#f87171, #facc15, #4ade80, #60a5fa, #a78bfa, #f87171)",
              border: customActive ? "2px solid var(--fg)" : "2px solid var(--border)",
              outline: customActive ? "2px solid var(--fg)" : "none",
              outlineOffset: 3,
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
              fontSize: 18,
              fontWeight: 800,
              color: "#fff",
              textShadow: "0 1px 3px rgba(0,0,0,.5)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            +
            <input
              type="color"
              aria-label={t("custom_color")}
              value={customActive && accent ? accent : "#dc2626"}
              onChange={(e) => void pickAccent(e.target.value)}
              style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }}
            />
          </label>
          <span style={{ color: "var(--muted)", fontSize: 13 }}>
            {t("custom_color")}
            {accent ? ` · ${accent.toUpperCase()}` : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
