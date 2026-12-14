"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/lib/language-context";

type Overview = {
  totals: { links: number; clicks: number; uniqueVisitors: number; brokenLinks: number };
  topLinks: { id: string; title: string | null; shortCode: string; clicks: number; originalUrl: string }[];
};
type LinkItem = { id: string; title: string | null; originalUrl: string; shortCode: string; status: string; clickCount: number; createdAt: string };

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 8, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1 }}>{value}</div>
      {hint && <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 8 }}>{hint}</div>}
    </div>
  );
}

function statusBadge(status: string, t: (k: string) => string) {
  const map: Record<string, [string, string]> = {
    HEALTHY: ["badge-green", t("healthy")],
    BROKEN: ["badge-red", t("broken")],
    WARNING: ["badge-yellow", t("warning")],
    UNKNOWN: ["badge-gray", t("unknown")],
  };
  const [cls, label] = map[status] || ["badge-gray", status];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export default function DashboardPage() {
  const { t, dir, formatNumber } = useLanguage();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [recent, setRecent] = useState<LinkItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [oRes, lRes] = await Promise.all([
          fetch("/api/analytics/overview?range=7d&summary=1"),
          fetch("/api/links?limit=5&sort=newest"),
        ]);
        const o = await oRes.json();
        const l = await lRes.json();
        if (o.ok) setOverview(o.data);
        if (l.ok) setRecent(l.data.items || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div dir={dir} style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: -0.8 }}>{t("overview")}</h1>
          <p style={{ margin: "8px 0 0", color: "var(--muted)", lineHeight: 1.7 }}>{t("overview_sub")}</p>
        </div>
        <Link href="/dashboard/links" className="btn btn-primary">{t("manage_links")}</Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
        <Stat label={t("total_links")} value={overview ? formatNumber(overview.totals.links) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("clicks_7d")} value={overview ? formatNumber(overview.totals.clicks) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("unique_7d")} value={overview ? formatNumber(overview.totals.uniqueVisitors) : (loading ? "…" : formatNumber(0))} hint={t("privacy_hint")} />
        <Stat label={t("broken_links")} value={overview ? formatNumber(overview.totals.brokenLinks) : (loading ? "…" : formatNumber(0))} hint={(overview?.totals.brokenLinks ?? 0) > 0 ? t("needs_attention") : t("all_clear")} />
      </div>

      <div className="card" style={{ padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>{t("recent_links")}</h2>
          <Link href="/dashboard/links" style={{ color: "var(--primary)", fontSize: 14, fontWeight: 700 }}>{t("view_all")}</Link>
        </div>
        {loading ? (
          <div style={{ color: "var(--muted)", padding: 20 }}>{t("loading")}</div>
        ) : recent.length === 0 ? (
          <div style={{ padding: 28, color: "var(--muted)", textAlign: "center", border: "1px dashed var(--border)", borderRadius: 14, lineHeight: 1.8 }}>
            {t("no_links_yet")}
            <div style={{ marginTop: 14 }}><Link href="/dashboard/links" className="btn btn-primary">{t("add_link")}</Link></div>
          </div>
        ) : (
          <div style={{ display: "grid" }}>
            {recent.map((l) => (
              <div key={l.id} style={{ display: "flex", justifyContent: "space-between", gap: 14, padding: "14px 0", borderBottom: "1px solid var(--border)", alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.title || l.originalUrl}</div>
                  <div style={{ color: "var(--muted)", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 4 }}>{l.originalUrl}</div>
                </div>
                <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 13, flexWrap: "wrap" }}>
                  {statusBadge(l.status, t)}
                  <span style={{ color: "var(--muted)", fontWeight: 600 }}>{formatNumber(l.clickCount)} {t("clicks")}</span>
                  <a href={`/r/${l.shortCode}`} target="_blank" rel="noreferrer" style={{ color: "var(--primary)", fontWeight: 700 }}>/r/{l.shortCode}</a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
