"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type Report = { id: string; reason: string; details?: string | null; status: string; createdAt: string; link?: { title?: string | null; originalUrl: string; shortCode: string } | null; reporter?: { name: string; email: string } | null };

export default function AdminReportsPage() {
  const { t, dir, formatDate } = useLanguage();
  const [items, setItems] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/reports");
    const data = await res.json();
    if (data.ok) setItems(data.data || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function updateStatus(id: string, status: string) {
    await fetch("/api/admin/reports", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    load();
  }

  const statusLabel = (s: string) => {
    const map: Record<string, string> = {
      OPEN: t("report_open"),
      REVIEWED: t("report_reviewed"),
      RESOLVED: t("report_resolved"),
      DISMISSED: t("report_dismissed"),
    };
    return map[s] || s;
  };
  const badge = (s: string) => {
    const map: Record<string, string> = { OPEN: "badge-yellow", REVIEWED: "badge-gray", RESOLVED: "badge-green", DISMISSED: "badge-red" };
    return <span className={`badge ${map[s] || "badge-gray"}`}>{statusLabel(s)}</span>;
  };

  return (
    <div dir={dir} style={{ display: "grid", gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: -0.8 }}>{t("reports")}</h1>
        <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("admin_reports_sub")}</p>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("loading")}</div> : items.length === 0 ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("no_reports")}</div> : (
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table>
              <thead><tr><th>{t("links")}</th><th>{t("reason")}</th><th>{t("report_status")}</th><th>{t("created")}</th><th>{t("actions")}</th></tr></thead>
              <tbody>
                {items.map(r => (
                  <tr key={r.id}>
                    <td style={{ minWidth: 240 }}>
                      <div style={{ fontWeight: 700 }}>{r.link?.title || r.link?.originalUrl || "-"}</div>
                      {r.link?.shortCode && <div style={{ color: "var(--primary)", fontSize: 12, marginTop: 4 }}>/r/{r.link.shortCode}</div>}
                      {r.reporter && <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>{r.reporter.name} ({r.reporter.email})</div>}
                    </td>
                    <td><div style={{ fontWeight: 600 }}>{r.reason}</div>{r.details && <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>{r.details}</div>}</td>
                    <td>{badge(r.status)}</td>
                    <td style={{ color: "var(--muted)", fontSize: 13 }}>{formatDate(r.createdAt)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button className="btn btn-secondary" style={{ padding: "8px 10px" }} onClick={()=>updateStatus(r.id, "REVIEWED")}>{t("mark_reviewed")}</button>
                        <button className="btn btn-secondary" style={{ padding: "8px 10px" }} onClick={()=>updateStatus(r.id, "RESOLVED")}>{t("mark_resolved")}</button>
                        <button className="btn btn-danger" style={{ padding: "8px 10px" }} onClick={()=>updateStatus(r.id, "DISMISSED")}>{t("dismiss")}</button>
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
