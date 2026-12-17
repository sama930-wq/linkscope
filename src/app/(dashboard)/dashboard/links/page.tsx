"use client";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type Tag = { id: string; name: string };
type Collection = { id: string; name: string; color?: string | null };
type LinkItem = {
  id: string; originalUrl: string; shortCode: string; title?: string | null; description?: string | null;
  notes?: string | null; status: string; isFavorite: boolean; isActive: boolean; clickCount: number;
  lastCheckedAt?: string | null; createdAt: string; collection?: Collection | null;
  tags: { tag: Tag }[];
};

function statusBadge(status: string, t: (k: string) => string) {
  const map: Record<string, [string, string]> = { HEALTHY: ["badge-green", t("healthy")], BROKEN: ["badge-red", t("broken")], WARNING: ["badge-yellow", t("warning")], UNKNOWN: ["badge-gray", t("unknown")] };
  const [cls, label] = map[status] || ["badge-gray", status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

const emptyForm = { originalUrl: "", title: "", notes: "", tags: "", collectionId: "", isFavorite: false };

type LinksPageCache = { key: string; items: LinkItem[]; collections: Collection[] };
let linksPageCache: LinksPageCache | null = null;

export default function LinksPage() {
  const { t, dir, apiError, formatDateTime, formatNumber } = useLanguage();
  const [items, setItems] = useState<LinkItem[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [collectionId, setCollectionId] = useState("");
  const [sort, setSort] = useState("newest");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<LinkItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (collectionId) params.set("collectionId", collectionId);
    if (sort) params.set("sort", sort);
    try {
      const [lRes, cRes] = await Promise.all([
        fetch(`/api/links?${params.toString()}`, { cache: "no-store" }),
        fetch("/api/collections", { cache: "no-store" }),
      ]);
      const [l, c] = await Promise.all([lRes.json(), cRes.json()]);
      if (l.ok) setItems(l.data.items || []);
      if (c.ok) setCollections(c.data || []);
      if (l.ok && c.ok) {
        linksPageCache = {
          key: params.toString(),
          items: l.data.items || [],
          collections: c.data || [],
        };
      }
    } catch {
      setErr(t("error_generic"));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (collectionId) params.set("collectionId", collectionId);
    if (sort) params.set("sort", sort);
    const key = params.toString();

    // Restore the last rendered list immediately on browser Back/client
    // navigation. Mutations call load() and replace this cache with fresh data.
    if (linksPageCache?.key === key) {
      setItems(linksPageCache.items);
      setCollections(linksPageCache.collections);
      setLoading(false);
      return;
    }
    load();
  }, [status, collectionId, sort]); // eslint-disable-line

  useEffect(() => {
    const refreshAfterReturn = async () => {
      if (document.visibilityState !== "visible") return;
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      if (collectionId) params.set("collectionId", collectionId);
      if (sort) params.set("sort", sort);
      try {
        const res = await fetch(`/api/links?${params.toString()}`, { cache: "no-store" });
        const data = await res.json();
        // Give the redirect endpoint a moment to persist its click event
        // before reading the latest count from the database.
        await new Promise(resolve => setTimeout(resolve, 900));
        const latestRes = await fetch(`/api/links?${params.toString()}`, { cache: "no-store" });
        const latest = await latestRes.json();
        if (latest.ok) {
          const freshItems = latest.data.items || [];
          setItems(freshItems);
          linksPageCache = { key: params.toString(), items: freshItems, collections };
        } else if (data.ok) {
          const freshItems = data.data.items || [];
          setItems(freshItems);
          linksPageCache = { key: params.toString(), items: freshItems, collections };
        }
      } catch {}
    };
    // Keep click totals live even when a short link is opened in another tab
    // or by another visitor. The server remains the source of truth.
    const pollClicks = async () => {
      if (document.visibilityState !== "visible") return;
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      if (collectionId) params.set("collectionId", collectionId);
      if (sort) params.set("sort", sort);
      try {
        const res = await fetch(`/api/links?${params.toString()}`, { cache: "no-store" });
        const data = await res.json();
        if (!data.ok) return;
        const freshItems = data.data.items || [];
        setItems(freshItems);
        linksPageCache = { key: params.toString(), items: freshItems, collections };
      } catch {}
    };
    const interval = window.setInterval(pollClicks, 3000);
    window.addEventListener("focus", refreshAfterReturn);
    document.addEventListener("visibilitychange", refreshAfterReturn);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshAfterReturn);
      document.removeEventListener("visibilitychange", refreshAfterReturn);
    };
  }, [q, status, collectionId, sort, collections]);

  function openCreate() { setEditing(null); setForm(emptyForm); setShowForm(true); setErr(null); }
  function openEdit(item: LinkItem) {
    setEditing(item);
    setForm({ originalUrl: item.originalUrl, title: item.title || "", notes: item.notes || "", tags: item.tags.map(x=>x.tag.name).join(", "), collectionId: item.collection?.id || "", isFavorite: item.isFavorite });
    setShowForm(true); setErr(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setErr(null);
    const payload = {
      originalUrl: form.originalUrl,
      title: form.title || undefined,
      notes: form.notes || undefined,
      tags: form.tags.split(",").map(s=>s.trim()).filter(Boolean),
      collectionId: form.collectionId || null,
      isFavorite: form.isFavorite,
    };
    const url = editing ? `/api/links/${editing.id}` : "/api/links";
    const method = editing ? "PATCH" : "POST";
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setErr(apiError(data)); return; }
    setShowForm(false); setMsg(editing ? t("link_updated") : t("link_created"));
    setTimeout(()=>setMsg(null), 2500);
    load();
  }

  async function remove(id: string) {
    if (!confirm(t("confirm_delete"))) return;
    const res = await fetch(`/api/links/${id}`, { method: "DELETE" });
    if (res.ok) { setMsg(t("link_deleted")); setTimeout(()=>setMsg(null), 2500); load(); }
  }
  async function check(id: string) {
    setMsg(t("loading"));
    const res = await fetch(`/api/links/${id}/check`, { method: "POST" });
    if (res.ok) { setMsg(t("check_done")); load(); } else { setMsg(t("error_generic")); }
    setTimeout(()=>setMsg(null), 2000);
  }
  async function copyShort(code: string) {
    const url = `${window.location.origin}/r/${code}`;
    await navigator.clipboard.writeText(url);
    setMsg(t("copied")); setTimeout(()=>setMsg(null), 1500);
  }

  const filtered = useMemo(() => items, [items]);

  return (
    <div dir={dir} style={{ display: "grid", gap: 18, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: -0.8 }}>{t("links")}</h1>
          <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("manage_links")}</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ {t("add_link")}</button>
      </div>

      {msg && <div className="card" style={{ padding: "12px 16px", borderColor: "rgba(220,38,38,.2)", color: "var(--primary)", fontWeight: 700 }}>{msg}</div>}

      <div className="card" style={{ padding: 16, display: "grid", gap: 12 }}>
        <div className="links-filters">
          <input className="input" placeholder={t("search_links")} value={q} onChange={(e)=>setQ(e.target.value)} onKeyDown={(e)=>{ if(e.key==='Enter') load(); }} />
          <select className="input" value={status} onChange={(e)=>setStatus(e.target.value)}>
            <option value="">{t("all_status")}</option>
            <option value="HEALTHY">{t("healthy")}</option>
            <option value="BROKEN">{t("broken")}</option>
            <option value="WARNING">{t("warning")}</option>
            <option value="UNKNOWN">{t("unknown")}</option>
          </select>
          <select className="input" value={collectionId} onChange={(e)=>setCollectionId(e.target.value)}>
            <option value="">{t("all_collections")}</option>
            {collections.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input" value={sort} onChange={(e)=>setSort(e.target.value)}>
            <option value="newest">{t("sort_newest")}</option>
            <option value="oldest">{t("sort_oldest")}</option>
            <option value="clicks">{t("sort_clicks")}</option>
            <option value="status">{t("sort_status")}</option>
          </select>
          <button className="btn btn-secondary" onClick={load}>{t("search")}</button>
        </div>
      </div>

      {showForm && (
        <div className="card" style={{ padding: 22 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{editing ? t("edit") : t("add_new_link")}</h2>
            <button className="btn btn-ghost" onClick={()=>setShowForm(false)}>{t("cancel")}</button>
          </div>
          <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
              <label className="label"><span>{dir === "rtl" ? "الرابط" : "Link"}</span><input className="input" required type="url" value={form.originalUrl} onChange={e=>setForm({...form, originalUrl:e.target.value})} placeholder="https://example.com" /></label>
              <label className="label"><span>{t("title")}</span><input className="input" value={form.title} onChange={e=>setForm({...form, title:e.target.value})} /></label>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
              <label className="label"><span>{t("collection")}</span>
                <select className="input" value={form.collectionId} onChange={e=>setForm({...form, collectionId:e.target.value})}>
                  <option value="">{t("none")}</option>
                  {collections.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="label"><span>{t("tags")}</span><input className="input" value={form.tags} onChange={e=>setForm({...form, tags:e.target.value})} placeholder={t("tags_hint")} /></label>
            </div>
            <label className="label"><span>{t("notes")}</span><textarea className="input" rows={3} value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})} /></label>
            <label style={{ display: "flex", gap: 10, alignItems: "center", fontWeight: 600 }}><input type="checkbox" checked={form.isFavorite} onChange={e=>setForm({...form, isFavorite:e.target.checked})} /> {t("favorite")}</label>
            {err && <div style={{ color: "var(--danger)", fontWeight: 600 }}>{err}</div>}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button disabled={saving} className="btn btn-primary" type="submit">{saving ? t("saving") : t("save")}</button>
              <button type="button" className="btn btn-secondary" onClick={()=>setShowForm(false)}>{t("cancel")}</button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 24, color: "var(--muted)" }}>{t("loading")}</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 32, color: "var(--muted)", textAlign: "center" }}>{t("no_results")}</div>
        ) : (
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>{t("title")}</th>
                  <th>{t("short_link")}</th>
                  <th>{t("status")}</th>
                  <th>{t("clicks")}</th>
                  <th className="col-checked">{t("last_checked")}</th>
                  <th>{t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td className="link-title-cell" style={{ minWidth: 260 }}>
                      <div style={{ fontWeight: 700, marginBottom: 4, overflowWrap: "anywhere" }}>{l.title || `/r/${l.shortCode}`}</div>
                      <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                        {l.collection && <span className="badge badge-gray">{l.collection.name}</span>}
                        {l.tags?.map(x => <span key={x.tag.id} className="badge badge-gray">#{x.tag.name}</span>)}
                      </div>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <a href={`/r/${l.shortCode}`} target="_blank" rel="noreferrer" onClick={() => {
                        setItems(current => {
                          const next = current.map(item => item.id === l.id ? { ...item, clickCount: item.clickCount + 1 } : item);
                          if (linksPageCache) linksPageCache = { ...linksPageCache, items: next };
                          return next;
                        });
                      }} style={{ color: "var(--primary)", fontWeight: 700 }}>/r/{l.shortCode}</a>
                    </td>
                    <td>{statusBadge(l.status, t)}</td>
                    <td style={{ fontWeight: 700 }}>{formatNumber(l.clickCount)}</td>
                    <td className="col-checked" style={{ color: "var(--muted)", fontSize: 13, whiteSpace: "nowrap" }}>{l.lastCheckedAt ? formatDateTime(l.lastCheckedAt) : t("never")}</td>
                    <td>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", minWidth: 280 }}>
                        <button className="btn btn-secondary" style={{ padding: "8px 10px" }} onClick={()=>copyShort(l.shortCode)}>{t("copy")}</button>
                        <button className="btn btn-secondary" style={{ padding: "8px 10px" }} onClick={()=>check(l.id)}>{t("check")}</button>
                        <a className="btn btn-secondary" style={{ padding: "8px 10px" }} href={`/api/links/${l.id}/qr?format=svg`} target="_blank" rel="noreferrer">{t("qr")}</a>
                        <button className="btn btn-secondary" style={{ padding: "8px 10px" }} onClick={()=>openEdit(l)}>{t("edit")}</button>
                        <button className="btn btn-danger" style={{ padding: "8px 10px" }} onClick={()=>remove(l.id)}>{t("delete")}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
