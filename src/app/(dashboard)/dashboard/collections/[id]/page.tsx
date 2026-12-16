"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useLanguage } from "@/lib/language-context";

type Collection = { id: string; name: string; description?: string | null; color?: string | null; _count?: { links: number } };
type LinkItem = { id: string; originalUrl: string; shortCode: string; title?: string | null; clickCount: number; status: string; createdAt: string };

export default function CollectionDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { t, dir, apiError, formatNumber } = useLanguage();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [items, setItems] = useState<LinkItem[]>([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [collectionRes, linksRes] = await Promise.all([
        fetch(`/api/collections/${id}`, { cache: "no-store" }),
        fetch(`/api/links?collectionId=${id}&limit=50`, { cache: "no-store" }),
      ]);
      const [collectionData, linksData] = await Promise.all([collectionRes.json(), linksRes.json()]);
      if (!collectionRes.ok || !collectionData.ok) throw new Error(apiError(collectionData));
      if (!linksRes.ok || !linksData.ok) throw new Error(apiError(linksData));
      setCollection(collectionData.data);
      setItems(linksData.data.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_generic"));
    } finally {
      setLoading(false);
    }
  }, [id, apiError, t]);

  useEffect(() => { load(); }, [load]);

  async function addLink(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalUrl: url, title: title || undefined, collectionId: id }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(apiError(data));
      setUrl("");
      setTitle("");
      setMessage(t("link_created"));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_generic"));
    } finally {
      setSaving(false);
    }
  }

  async function removeLink(linkId: string) {
    if (!confirm(t("confirm_delete"))) return;
    const res = await fetch(`/api/links/${linkId}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) { setError(apiError(data)); return; }
    setItems(current => current.filter(item => item.id !== linkId));
    setCollection(current => current ? { ...current, _count: { links: Math.max(0, (current._count?.links ?? 1) - 1) } } : current);
  }

  async function editLink(item: LinkItem) {
    const nextTitle = window.prompt(t("title"), item.title || "");
    if (nextTitle === null) return;
    const res = await fetch(`/api/links/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: nextTitle }),
    });
    const data = await res.json();
    if (!res.ok) { setError(apiError(data)); return; }
    setItems(current => current.map(link => link.id === item.id ? { ...link, title: nextTitle } : link));
  }

  return (
    <div dir={dir} style={{ display: "grid", gap: 18, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <Link href="/dashboard/collections" style={{ color: "var(--primary)", fontWeight: 700, fontSize: 13 }}>← {t("collections")}</Link>
          <h1 style={{ margin: "8px 0 0", fontSize: 30, fontWeight: 800 }}>{collection?.name || t("collection")}</h1>
          {collection?.description && <p style={{ margin: "6px 0 0", color: "var(--muted)" }}>{collection.description}</p>}
          <p style={{ margin: "6px 0 0", color: "var(--muted)", fontSize: 13 }}>{formatNumber(collection?._count?.links ?? items.length)} {t("links_count")}</p>
        </div>
        <button className="btn btn-secondary" onClick={load}>{t("search")}</button>
      </div>

      {message && <div className="card" style={{ padding: 12, color: "var(--primary)", fontWeight: 700 }}>{message}</div>}
      {error && <div className="card" style={{ padding: 12, color: "var(--danger)", fontWeight: 700 }}>{error}</div>}

      <section className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>{t("add_new_link")}</h2>
        <form onSubmit={addLink} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <label className="label"><span>{t("original_url")}</span><input className="input" type="url" required value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com" /></label>
          <label className="label"><span>{t("title")}</span><input className="input" value={title} onChange={e => setTitle(e.target.value)} /></label>
          <div style={{ display: "flex", alignItems: "end" }}><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? t("saving") : t("save")}</button></div>
        </form>
      </section>

      <section className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("loading")}</div> : items.length === 0 ? (
          <div style={{ padding: 28, color: "var(--muted)", textAlign: "center" }}>{t("no_results")}</div>
        ) : (
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table>
              <thead><tr><th>{t("title")}</th><th>{t("short_link")}</th><th>{t("clicks")}</th><th>{t("actions")}</th></tr></thead>
              <tbody>{items.map(item => (
                <tr key={item.id}>
                  <td style={{ minWidth: 180 }}>
                    <div style={{ fontWeight: 700 }}>{item.title || item.originalUrl}</div>
                    <a href={item.originalUrl} target="_blank" rel="noreferrer" style={{ color: "var(--muted)", fontSize: 12, wordBreak: "break-all" }}>{item.originalUrl}</a>
                  </td>
                  <td><a href={`/r/${item.shortCode}`} target="_blank" rel="noreferrer" style={{ color: "var(--primary)", fontWeight: 700 }}>/r/{item.shortCode}</a></td>
                  <td>{formatNumber(item.clickCount)}</td>
                  <td><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="btn btn-secondary" onClick={() => editLink(item)}>{t("edit")}</button>
                    <button className="btn btn-danger" onClick={() => removeLink(item.id)}>{t("delete")}</button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
