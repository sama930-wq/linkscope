"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language-context";

type User = { id: string; name: string; email: string; role: "USER" | "ADMIN"; createdAt: string; _count?: { links: number } };

export default function AdminUsersPage() {
  const { t, dir, formatDate, apiError } = useLanguage();
  const [users, setUsers] = useState<User[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  async function load(query = "") {
    setLoading(true);
    const res = await fetch(`/api/admin/users${query ? `?q=${encodeURIComponent(query)}` : ""}`);
    const data = await res.json();
    if (data.ok) setUsers(data.data || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function toggleRole(u: User) {
    const role = u.role === "ADMIN" ? "USER" : "ADMIN";
    const res = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: u.id, role }) });
    const data = await res.json();
    if (data.ok) { setMsg(t("save")); setTimeout(()=>setMsg(null), 1500); load(q); }
    else setMsg(apiError(data));
  }

  return (
    <div dir={dir} style={{ display: "grid", gap: 18 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: -0.8 }}>{t("users")}</h1>
        <p style={{ margin: "8px 0 0", color: "var(--muted)" }}>{t("admin_users_sub")}</p>
      </div>
      {msg && <div className="card" style={{ padding: "10px 14px", color: "var(--primary)", fontWeight: 700 }}>{msg}</div>}
      <div className="card" style={{ padding: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder={t("search")} value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{ if(e.key==='Enter') load(q); }} />
        <button className="btn btn-secondary" onClick={()=>load(q)}>{t("search")}</button>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("loading")}</div> : users.length === 0 ? <div style={{ padding: 24, color: "var(--muted)" }}>{t("no_users")}</div> : (
          <div className="table-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table>
              <thead><tr><th>{t("name")}</th><th>{t("email")}</th><th>{t("role")}</th><th>{t("links")}</th><th>{t("joined")}</th><th>{t("actions")}</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 700 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${u.role === "ADMIN" ? "badge-red" : "badge-gray"}`}>{u.role === "ADMIN" ? t("role_admin") : t("role_user")}</span></td>
                    <td>{u._count?.links ?? 0}</td>
                    <td style={{ color: "var(--muted)", fontSize: 13 }}>{formatDate(u.createdAt)}</td>
                    <td><button className="btn btn-secondary" style={{ padding: "8px 10px" }} onClick={()=>toggleRole(u)}>{u.role === "ADMIN" ? t("make_user") : t("make_admin")}</button></td>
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
