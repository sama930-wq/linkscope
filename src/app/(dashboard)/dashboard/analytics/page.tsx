"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from "recharts";

type Overview = {
  totals: { links: number; clicks: number; uniqueVisitors: number; brokenLinks: number };
  clicksOverTime: { date: string; clicks: number; unique: number }[];
  topLinks: { id: string; title: string | null; shortCode: string; clicks: number; originalUrl: string }[];
  devices: { name: string; value: number }[];
  referrers: { host: string; clicks: number }[];
  countries: { country: string; clicks: number }[];
};

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ color: "var(--muted)", fontSize: 13, marginBottom: 8, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: -1 }}>{value}</div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { t, dir, deviceLabel, countryLabel, formatNumber, formatDate } = useLanguage();
  const [range, setRange] = useState("7d");
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/analytics/overview?range=${range}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("analytics");
        const json = await res.json();
        if (json.ok) setData(json.data);
      } catch (error) {
        if (!(error instanceof Error && error.name === "AbortError")) {
          console.error("Analytics could not be loaded", error);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [range]);

  const devices = (data?.devices ?? []).map((d) => ({
    name: deviceLabel(d.name),
    value: d.value,
  }));

  return (
    <div dir={dir} style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 16, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, letterSpacing: -0.8 }}>{t("analytics_title")}</h1>
          <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("analytics_sub")}</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[["7d", t("range_7d")], ["30d", t("range_30d")], ["90d", t("range_90d")]].map(([v, label]) => (
            <button key={v} onClick={() => setRange(v)} className={range === v ? "btn btn-primary" : "btn btn-secondary"} style={{ padding: "10px 14px" }}>{label}</button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
        <Stat label={t("total_links")} value={data ? formatNumber(data.totals.links) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("total_clicks")} value={data ? formatNumber(data.totals.clicks) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("unique_visitors")} value={data ? formatNumber(data.totals.uniqueVisitors) : (loading ? "…" : formatNumber(0))} />
        <Stat label={t("broken_links")} value={data ? formatNumber(data.totals.brokenLinks) : (loading ? "…" : formatNumber(0))} />
      </div>

      <div className="card" style={{ padding: 22 }}>
        <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 800 }}>{t("clicks_over_time")}</h2>
        <div style={{ width: "100%", height: 320 }}>
          {loading ? <div className="muted">{t("loading")}</div> : (data?.clicksOverTime?.length ? (
            <ResponsiveContainer>
              <AreaChart data={data.clicksOverTime}>
                <defs>
                  <linearGradient id="gClicks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  stroke="var(--muted)"
                  reversed={dir === "rtl"}
                  tickFormatter={(v) =>
                    formatDate(String(v), { month: "short", day: "numeric" })
                  }
                />
                <YAxis tick={{ fontSize: 12 }} stroke="var(--muted)" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10 }}
                  labelFormatter={(v) =>
                    formatDate(String(v), { weekday: "short", month: "short", day: "numeric" })
                  }
                />
                <Area type="monotone" dataKey="clicks" stroke="#dc2626" fill="url(#gClicks)" strokeWidth={2.5} name={t("clicks")} />
                <Area type="monotone" dataKey="unique" stroke="#737373" fill="transparent" strokeWidth={2} name={t("unique_visitors")} />
              </AreaChart>
            </ResponsiveContainer>
          ) : <div className="muted" style={{ padding: 24, textAlign: "center" }}>{t("no_data")}</div>)}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>{t("top_links")}</h2>
          {data?.topLinks?.length ? (
            <div style={{ display: "grid", gap: 10 }}>
              {data.topLinks.map((l) => (
                <div key={l.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.title || l.originalUrl}</div>
                    <div style={{ color: "var(--muted)", fontSize: 12 }}>/r/{l.shortCode}</div>
                  </div>
                  <div style={{ fontWeight: 800, color: "var(--primary)" }}>{formatNumber(l.clicks)}</div>
                </div>
              ))}
            </div>
          ) : <div className="muted">{t("no_data")}</div>}
        </div>

        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>{t("devices")}</h2>
          <div style={{ width: "100%", height: 260 }}>
            {devices.length ? (
              <ResponsiveContainer>
                <BarChart data={devices} layout="vertical" margin={{ left: 10, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis type="number" tick={{ fontSize: 12 }} stroke="var(--muted)" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} stroke="var(--muted)" width={90} orientation={dir === "rtl" ? "right" : "left"} />
                  <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10 }} />
                  <Bar dataKey="value" fill="#dc2626" radius={[0, 6, 6, 0]} name={t("clicks")} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="muted" style={{ padding: 24, textAlign: "center" }}>{t("no_data")}</div>}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>{t("referrers")}</h2>
          {data?.referrers?.length ? (
            <div style={{ display: "grid", gap: 10 }}>
              {data.referrers.map((r, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontWeight: 600 }}>{!r.host || r.host === "direct" ? t("direct_traffic") : r.host}</span>
                  <span style={{ color: "var(--muted)", fontWeight: 700 }}>{formatNumber(r.clicks)}</span>
                </div>
              ))}
            </div>
          ) : <div className="muted">{t("no_data")}</div>}
        </div>
        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 800 }}>{t("countries")}</h2>
          {data?.countries?.length ? (
            <div style={{ display: "grid", gap: 10 }}>
              {data.countries.map((c, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontWeight: 600 }}>{countryLabel(c.country)}</span>
                  <span style={{ color: "var(--muted)", fontWeight: 700 }}>{formatNumber(c.clicks)}</span>
                </div>
              ))}
            </div>
          ) : <div className="muted">{t("no_data")}</div>}
        </div>
      </div>
    </div>
  );
}
