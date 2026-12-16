"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/language-context";

type Col = { id: string; name: string; description?: string | null; color?: string | null; _count?: { links: number } };

export default function CollectionsPage() {
  const { t, dir, apiError } = useLanguage();
  const [items, setItems] = useState<Col[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#dc2626");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/collections");
    const data = await res.json();
    if (data.ok) setItems(data.data || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const res = await fetch("/api/collections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description: description || null, color }) });
    const data = await res.json();
    setSaving(false);
    if (res.ok) { setName(""); setDescription(""); setMsg(t("collection_created")); setTimeout(()=>setMsg(null), 1500); load(); }
    else setMsg(apiError(data));
  }
  async function remove(id: string) {
    if (!confirm(t("delete_collection_confirm"))) return;
    const res = await fetch(`/api/collections/${id}`, { method: "DELETE" });
    if (res.ok) { setMsg(t("collection_deleted")); setTimeout(()=>setMsg(null), 1500); load(); }
  }

  return (
    <div dir={dir} style={{ display: "grid", gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: -0.8 }}>{t("collections")}</h1>
        <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("f1_d")}</p>
      </div>
      {msg && <div className="card" style={{ padding: "12px 16px", color: "var(--primary)", fontWeight: 700 }}>{msg}</div>}

      <div className="card" style={{ padding: 22 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>{t("add_collection")}</h2>
        <form onSubmit={create} style={{ display: "grid", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
            <label className="label"><span>{t("collection_name")}</span><input className="input" required value={name} onChange={e=>setName(e.target.value)} /></label>
            <label className="label"><span>{t("description")}</span><input className="input" value={description} onChange={e=>setDescription(e.target.value)} /></label>
            <label className="label"><span>{t("color")}</span><input className="input" type="color" value={color} onChange={e=>setColor(e.target.value)} style={{ height: 46, padding: 6 }} /></label>
          </div>
          <div><button disabled={saving} className="btn btn-primary" type="submit">{saving ? t("creating") : t("create")}</button></div>
        </form>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        {loading ? <div className="muted">{t("loading")}</div> : items.length === 0 ? <div className="card" style={{ padding: 24, color: "var(--muted)" }}>{t("no_collections")}</div> : items.map((c) => (
          <div key={c.id} className="card card-hover" style={{ padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "start" }}>
              <Link href={`/dashboard/collections/${c.id}`} style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0, flex: 1 }}>
                <span style={{ width: 12, height: 12, borderRadius: 999, background: c.color || "var(--primary)", flex: "0 0 auto" }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 17 }}>{c.name}</div>
                  <div style={{ color: "var(--muted)", fontSize: 13, marginTop: 4 }}>{c._count?.links ?? 0} {t("links_count")}</div>
                </div>
              </Link>
              <button className="btn btn-danger" style={{ padding: "8px 10px" }} onClick={()=>remove(c.id)}>{t("delete")}</button>
            </div>
            {c.description && <p style={{ margin: "12px 0 0", color: "var(--muted)", lineHeight: 1.7, fontSize: 14 }}>{c.description}</p>}
            <Link href={`/dashboard/collections/${c.id}`} style={{ display: "inline-flex", marginTop: 12, color: "var(--primary)", fontWeight: 700, fontSize: 13 }}>{t("open")} →</Link>
          </div>
        ))}
      </div>
    </div>
  );
}
