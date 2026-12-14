"use client";
import { useLanguage } from "@/lib/language-context";

export function LoadingScreen() {
  const { t } = useLanguage();
  return (
    <div className="loading-screen">
      <div className="spinner" aria-hidden="true" />
      <span>{t("loading")}</span>
    </div>
  );
}
