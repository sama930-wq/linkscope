"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type Stats = { users: number; links: number; clicks: number; brokenLinks: number; reportsOpen: number };

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="card" style={{ padding: 20 }}><div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 8, fontWeight: 600 }}>{label}</div><div style={{ fontSize: 30, fontWeight: 800, letterSpacing: -1 }}>{value}</div></div>;
}

export default function AdminPage() {
  const { t, dir, formatNumber } = useLanguage();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { (async () => {
    const res = await fetch("/api/admin/stats");
    const data = await res.json();
    if (data.ok) setStats(data.data);
    setLoading(false);
  })(); }, []);

  return (
    <div dir={dir} style={{ display: "grid", gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: -0.8 }}>{t("admin_overview")}</h1>
        <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("admin_overview_sub")}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
        <Stat label={t("platform_users")} value={stats ? formatNumber(stats.users) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("platform_links")} value={stats ? formatNumber(stats.links) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("total_clicks_platform")} value={stats ? formatNumber(stats.clicks) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("broken_links")} value={stats ? formatNumber(stats.brokenLinks) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("open_reports")} value={stats ? formatNumber(stats.reportsOpen) : (loading ? "…" : formatNumber(0))} />
      </div>
      <div className="card" style={{ padding: 22, lineHeight: 1.8, color: "var(--muted)" }}>
        {t("admin_note")}
      </div>
    </div>
  );
}
