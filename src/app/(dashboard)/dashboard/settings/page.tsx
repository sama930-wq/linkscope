"use client";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { useSession } from "next-auth/react";

const PRESET_COLORS = ["#dc2626", "#2563eb", "#7c3aed", "#059669", "#d97706"];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function applyAccent(color: string | null) {
  const root = document.documentElement;
  root.classList.add("accent-instant");
  if (color && HEX_COLOR.test(color)) {
    root.style.setProperty("--accent-custom", color);
    document.cookie = `ls-accent=${encodeURIComponent(color)}; path=/; max-age=31536000; samesite=lax`;
  } else {
    root.style.removeProperty("--accent-custom");
    document.cookie = "ls-accent=; path=/; max-age=0; samesite=lax";
  }
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("accent-instant")));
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

async function cropImage(dataUrl: string, x: number, y: number, zoom: number): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = dataUrl;
  });
  const base = Math.min(img.naturalWidth, img.naturalHeight);
  const size = base / zoom;
  const sx = (img.naturalWidth - size) * (x / 100);
  const sy = (img.naturalHeight - size) * (y / 100);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(img, sx, sy, size, size, 0, 0, 512, 512);
  return canvas.toDataURL("image/jpeg", 0.86);
}

export default function SettingsPage() {
  const { t, dir, lang, apiError } = useLanguage();
  const { update } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [cropX, setCropX] = useState(50);
  const [cropY, setCropY] = useState(50);
  const [cropZoom, setCropZoom] = useState(1);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [accent, setAccent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    // Paint the last chosen accent immediately; the profile response below
    // confirms the persisted value without showing the default colour first.
    const savedLocally = document.cookie.split("; ").find((part) => part.startsWith("ls-accent="));
    const localAccent = savedLocally ? decodeURIComponent(savedLocally.slice("ls-accent=".length)) : null;
    if (localAccent && HEX_COLOR.test(localAccent)) {
      setAccent(localAccent);
      applyAccent(localAccent);
    }

    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        if (!res.ok) throw new Error("profile");
        const data = await res.json();
        if (!active || !data.ok) return;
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
      } catch {
        // Keep the locally cached accent and let the rest of the page work.
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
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
      await update({ name: name.trim().slice(0, 60) });
    } catch {}
  }

  async function pickAccent(color: string) {
    // Update the interface and local preference immediately; persist in background.
    setAccent(color);
    applyAccent(color);
    setMsg(null);
    const saved = await patchProfile({ accentColor: color.toLowerCase() });
    if (saved) setMsg(t("profile_saved"));
    else setErr(t("error_generic"));
  }

  async function onPhotoSelected(file: File | undefined) {
    if (!file) return;
    setErr(null);
    setMsg(null);
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setErr(t("photo_hint"));
      return;
    }
    try {
      setPendingPhoto(await fileToDataUrl(file));
      setCropX(50);
      setCropY(50);
      setCropZoom(1);
    } catch {
      setErr(t("photo_hint"));
    }
  }

  async function saveCroppedPhoto() {
    if (!pendingPhoto) return;
    setPhotoSaving(true);
    setErr(null);
    try {
      const cropped = await cropImage(pendingPhoto, cropX, cropY, cropZoom);
      if (await patchProfile({ image: cropped })) {
        setImage(cropped);
        setPendingPhoto(null);
        setMsg(t("profile_saved"));
        // Keep the avatar in the profile database, never in the auth cookie.
      }
    } catch {
      setErr(t("photo_hint"));
    } finally {
      setPhotoSaving(false);
    }
  }

  async function removePhoto() {
    setImage(null);
    setPendingPhoto(null);
    if (await patchProfile({ image: null })) {
      setMsg(t("profile_saved"));
      // Keep the avatar in the profile database, never in the auth cookie.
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

            {pendingPhoto && (
              <section className="avatar-editor" aria-label={lang === "ar" ? "تعديل الصورة" : "Crop profile photo"}>
                <div className="avatar-editor-controls">
                  <strong>{lang === "ar" ? "اختاري الجزء اللي هيظهر" : "Choose the visible part"}</strong>
                  <label className="label">
                    <span>{lang === "ar" ? "يمين / شمال" : "Horizontal position"}</span>
                    <input className="avatar-range" type="range" min={0} max={100} value={cropX} onChange={(e) => setCropX(Number(e.target.value))} />
                  </label>
                  <label className="label">
                    <span>{lang === "ar" ? "فوق / تحت" : "Vertical position"}</span>
                    <input className="avatar-range" type="range" min={0} max={100} value={cropY} onChange={(e) => setCropY(Number(e.target.value))} />
                  </label>
                  <label className="label">
                    <span>{lang === "ar" ? "التقريب" : "Zoom"}</span>
                    <input className="avatar-range" type="range" min={1} max={2.5} step={0.05} value={cropZoom} onChange={(e) => setCropZoom(Number(e.target.value))} />
                  </label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" className="btn btn-primary" disabled={photoSaving} onClick={() => void saveCroppedPhoto()}>
                      {photoSaving ? t("saving") : (lang === "ar" ? "حفظ الصورة" : "Save photo")}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => setPendingPhoto(null)}>{t("cancel")}</button>
                  </div>
                </div>
                <div className="avatar-editor-preview">
                  <div className="avatar-crop-preview">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pendingPhoto} alt={lang === "ar" ? "معاينة الصورة" : "Avatar preview"} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${cropX}% ${cropY}%`, transform: `scale(${cropZoom})`, transition: "transform .18s ease, object-position .18s ease" }} />
                  </div>
                  <span className="muted" style={{ fontSize: 12 }}>{lang === "ar" ? "معاينة دائرية" : "Circular preview"}</span>
                </div>
              </section>
            )}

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
