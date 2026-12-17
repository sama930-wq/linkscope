"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useLanguage } from "@/lib/language-context";

type Collection = { id: string; name: string; description?: string | null; color?: string | null; _count?: { links: number } };
type LinkItem = { id: string; originalUrl: string; shortCode: string; title?: string | null; clickCount: number; status: string; createdAt: string; collection?: { id: string; name: string } | null };

export default function CollectionDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { t, dir, apiError, formatNumber } = useLanguage();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [items, setItems] = useState<LinkItem[]>([]);
  const [availableLinks, setAvailableLinks] = useState<LinkItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingExisting, setAddingExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "most-clicks" | "least-clicks" | "title">("newest");

  const sortLabels: Record<typeof sortBy, string> = dir === "rtl"
    ? {
        newest: "الأحدث",
        oldest: "الأقدم",
        "most-clicks": "الأكثر نقرًا",
        "least-clicks": "الأقل نقرًا",
        title: "الاسم أبجديًا",
      }
    : {
        newest: "Newest",
        oldest: "Oldest",
        "most-clicks": "Most clicks",
        "least-clicks": "Fewest clicks",
        title: "Name (A–Z)",
      };

  const sortedItems = [...items].sort((a, b) => {
    switch (sortBy) {
      case "oldest":
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      case "most-clicks":
        return b.clickCount - a.clickCount;
      case "least-clicks":
        return a.clickCount - b.clickCount;
      case "title":
        return (a.title || a.shortCode).localeCompare(b.title || b.shortCode);
      case "newest":
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const load = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const [collectionRes, linksRes, allLinksRes] = await Promise.all([
        fetch(`/api/collections/${id}`, { cache: "no-store" }),
        fetch(`/api/links?collectionId=${id}&limit=50`, { cache: "no-store" }),
        fetch("/api/links?limit=50", { cache: "no-store" }),
      ]);
      const [collectionData, linksData, allLinksData] = await Promise.all([collectionRes.json(), linksRes.json(), allLinksRes.json()]);
      if (!collectionRes.ok || !collectionData.ok) throw new Error(apiError(collectionData));
      if (!linksRes.ok || !linksData.ok) throw new Error(apiError(linksData));
      setCollection(collectionData.data);
      setItems(linksData.data.items || []);
      if (allLinksRes.ok && allLinksData.ok) {
        setAvailableLinks((allLinksData.data.items || []).filter((link: LinkItem) => link.collection?.id !== id));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_generic"));
    } finally {
      if (showLoader) setLoading(false);
    }
  }, [id, apiError, t]);

  useEffect(() => {
    load();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") load(false);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [load]);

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
      await load(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_generic"));
    } finally {
      setSaving(false);
    }
  }

  async function addSelectedLinks() {
    if (!selectedIds.length) return;
    setAddingExisting(true);
    setError(null);
    try {
      const results = await Promise.all(selectedIds.map(linkId => fetch(`/api/links/${linkId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectionId: id }),
      })));
      const failed = results.find(res => !res.ok);
      if (failed) throw new Error("Some links could not be added. Please refresh and try again.");
      setSelectedIds([]);
      setMessage("Links added to this collection.");
      await load(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_generic"));
    } finally {
      setAddingExisting(false);
    }
  }

  async function removeLink(linkId: string) {
    if (!confirm("Remove this link from the collection? The saved link itself will not be deleted.")) return;
    const res = await fetch(`/api/links/${linkId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionId: null }),
    });
    const data = await res.json();
    if (!res.ok) { setError(apiError(data)); return; }
    setItems(current => current.filter(item => item.id !== linkId));
    setCollection(current => current ? { ...current, _count: { links: Math.max(0, (current._count?.links ?? 1) - 1) } } : current);
    await load(false);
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
        <button className="btn btn-secondary" onClick={() => load()}>{t("search")}</button>
      </div>

      {message && <div className="card" style={{ padding: 12, color: "var(--primary)", fontWeight: 700 }}>{message}</div>}
      {error && <div className="card" style={{ padding: 12, color: "var(--danger)", fontWeight: 700 }}>{error}</div>}

      <section className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>Add existing saved links</h2>
        {availableLinks.length === 0 ? (
          <p style={{ margin: 0, color: "var(--muted)" }}>No ungrouped links available. You can still create a new link below.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gap: 8, maxHeight: 240, overflowY: "auto" }}>
              {availableLinks.map(link => (
                <label key={link.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: 10, border: "1px solid var(--border)", borderRadius: 10, cursor: "pointer" }}>
                  <input type="checkbox" checked={selectedIds.includes(link.id)} onChange={e => setSelectedIds(current => e.target.checked ? [...current, link.id] : current.filter(value => value !== link.id))} />
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: 700, overflowWrap: "anywhere" }}>{link.title || `/r/${link.shortCode}`}</span>
                  </span>
                </label>
              ))}
            </div>
            <div><button className="btn btn-primary" type="button" disabled={!selectedIds.length || addingExisting} onClick={addSelectedLinks}>{addingExisting ? t("saving") : `Add selected links (${selectedIds.length})`}</button></div>
          </div>
        )}
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>{t("add_new_link")}</h2>
        <form onSubmit={addLink} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <label className="label"><span>{dir === "rtl" ? "الرابط" : "Link"}</span><input className="input" type="url" required value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com" /></label>
          <label className="label"><span>{t("title")}</span><input className="input" value={title} onChange={e => setTitle(e.target.value)} /></label>
          <div style={{ display: "flex", alignItems: "end" }}><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? t("saving") : t("save")}</button></div>
        </form>
      </section>

      <section className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: 16, borderBottom: "1px solid var(--border)" }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{dir === "rtl" ? "ترتيب الروابط" : "Sort links"}</h2>
          <select className="input" aria-label={dir === "rtl" ? "ترتيب الروابط" : "Sort links"} value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} style={{ width: "auto", minWidth: 170 }}>
            {Object.entries(sortLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        {loading ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("loading")}</div> : items.length === 0 ? (
          <div style={{ padding: 28, color: "var(--muted)", textAlign: "center" }}>{t("no_results")}</div>
        ) : (
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table>
              <thead><tr><th>{t("title")}</th><th>{t("short_link")}</th><th>{t("clicks")}</th><th>{t("actions")}</th></tr></thead>
              <tbody>{sortedItems.map(item => (
                <tr key={item.id}>
                  <td style={{ minWidth: 180, fontWeight: 700, overflowWrap: "anywhere" }}>{item.title || `/r/${item.shortCode}`}</td>
                  <td><a href={`/r/${item.shortCode}`} target="_blank" rel="noreferrer" onClick={() => { setItems(current => current.map(link => link.id === item.id ? { ...link, clickCount: link.clickCount + 1 } : link)); window.setTimeout(() => load(false), 1200); }} style={{ color: "var(--primary)", fontWeight: 700 }}>/r/{item.shortCode}</a></td>
                  <td>{formatNumber(item.clickCount)}</td>
                  <td><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="btn btn-secondary" onClick={() => editLink(item)}>{t("edit")}</button>
                    <button className="btn btn-danger" onClick={() => removeLink(item.id)}>Remove from collection</button>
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
