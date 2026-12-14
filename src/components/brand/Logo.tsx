"use client";
import Link from "next/link";
import { useLanguage } from "@/lib/language-context";

export function Logo({ href = "/", size = 22 }: { href?: string; size?: number }) {
  const { lang } = useLanguage();
  const text = lang === "ar" ? "لينك سكوب" : "LinkScope";

  return (
    <Link href={href} style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: size }}>
      <span style={{ width: size * 1.35, height: size * 1.35, borderRadius: 9, background: "var(--primary)", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 16px rgba(220,38,38,.25)", flex: "0 0 auto" }}>
        <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      </span>
      <span className="brand-word">{text}</span>
    </Link>
  );
}
