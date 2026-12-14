"use client";
import { SessionProvider } from "next-auth/react";
import { LanguageProvider } from "@/lib/language-context";
import type { Lang } from "@/lib/i18n-shared";

export function Providers({
  children,
  initialLang = "en",
}: {
  children: React.ReactNode;
  initialLang?: Lang;
}) {
  return (
    <SessionProvider>
      <LanguageProvider initialLang={initialLang}>{children}</LanguageProvider>
    </SessionProvider>
  );
}
