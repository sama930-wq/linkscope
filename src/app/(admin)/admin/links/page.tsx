"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type LinkItem = { id: string; title?: string | null; originalUrl: string; shortCode: string; status: string; clickCount: number; createdAt: string; user?: { name: string; email: string } };

export default function AdminLinksPage() {
  const { t, dir, formatDate, formatNumber } = useLanguage();
  const [items, setItems] = useState<LinkItem[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  async function load(query = "") {
    setLoading(true);
    const res = await fetch(`/api/admin/links${query ? `?q=${encodeURIComponent(query)}` : ""}`);
    const data = await res.json();
    if (data.ok) setItems(data.data || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const statusBadge = (status: string) => {
    const map: Record<string, string> = { HEALTHY: "badge-green", BROKEN: "badge-red", WARNING: "badge-yellow", UNKNOWN: "badge-gray" };
    const label: Record<string, string> = { HEALTHY: t("healthy"), BROKEN: t("broken"), WARNING: t("warning"), UNKNOWN: t("unknown") };
    return <span className={`badge ${map[status] || "badge-gray"}`}>{label[status] || status}</span>;
  };

  return (
    <div dir={dir} style={{ display: "grid", gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: -0.8 }}>{t("links")}</h1>
        <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("admin_links_sub")}</p>
      </div>
      <div className="card" style={{ padding: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder={t("search")} value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter') load(q); }} />
        <button className="btn btn-secondary" onClick={()=>load(q)}>{t("search")}</button>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("loading")}</div> : items.length === 0 ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("no_results")}</div> : (
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table>
              <thead><tr><th>{t("title")}</th><th>{t("owner")}</th><th>{t("status")}</th><th>{t("clicks")}</th><th>{t("created")}</th></tr></thead>
              <tbody>
                {items.map(l => (
                  <tr key={l.id}>
                    <td style={{ minWidth: 260 }}>
                      <div style={{ fontWeight: 700, marginBottom: 4 }}>{l.title || l.originalUrl}</div>
                      <a href={l.originalUrl} target="_blank" rel="noreferrer" style={{ color: "var(--muted)", fontSize: 12, wordBreak: "break-all" }}>{l.originalUrl}</a>
                      <div style={{ marginTop: 6 }}><a href={`/r/${l.shortCode}`} target="_blank" rel="noreferrer" style={{ color: "var(--primary)", fontSize: 12, fontWeight: 700 }}>/r/{l.shortCode}</a></div>
                    </td>
                    <td><div style={{ fontWeight: 600 }}>{l.user?.name}</div><div style={{ color: "var(--muted)", fontSize: 12 }}>{l.user?.email}</div></td>
                    <td>{statusBadge(l.status)}</td>
                    <td style={{ fontWeight: 700 }}>{formatNumber(l.clickCount)}</td>
                    <td style={{ color: "var(--muted)", fontSize: 13 }}>{formatDate(l.createdAt)}</td>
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
