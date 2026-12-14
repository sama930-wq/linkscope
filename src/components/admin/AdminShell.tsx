"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { useLanguage } from "@/lib/language-context";

const items = [
  { href: "/admin", key: "overview" },
  { href: "/admin/users", key: "users" },
  { href: "/admin/links", key: "links" },
  { href: "/admin/reports", key: "reports" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t, dir } = useLanguage();
  const pathname = usePathname();
  return (
    <DashboardShell>
      <div dir={dir} style={{ display: "grid", gap: 18 }}>
        <div className="card" style={{ padding: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
          {items.map((it) => {
            const active = pathname === it.href;
            return <Link key={it.href} href={it.href} className={active ? "btn btn-primary" : "btn btn-secondary"} style={{ padding: "10px 14px" }}>{t(it.key)}</Link>;
          })}
        </div>
        {children}
      </div>
    </DashboardShell>
  );
}
