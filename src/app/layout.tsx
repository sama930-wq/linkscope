import type { Metadata } from "next";
import {
  Great_Vibes,
  IBM_Plex_Sans_Arabic,
  Inter,
  Reem_Kufi,
  Work_Sans,
} from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PageTransition } from "@/components/system/PageTransition";
import { ScrollRestoration } from "@/components/system/ScrollRestoration";
import { getRequestLang } from "@/lib/i18n-server";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});
const workSans = Work_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});
const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-script",
  display: "swap",
});
const reemKufi = Reem_Kufi({
  subsets: ["arabic"],
  weight: ["500", "600", "700"],
  variable: "--font-brand-ar",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getRequestLang();
  if (lang === "ar") {
    return {
      title: "LinkScope — ذكاء الروابط",
      description:
        "احفظ كل رابط، اختصره، افحص حالته، وقِس نقراته الحقيقية في مكان واحد.",
      applicationName: "LinkScope",
    };
  }
  return {
    title: "LinkScope — Smart Link Intelligence",
    description: "Save, shorten, check and measure every link in one place.",
    applicationName: "LinkScope",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getRequestLang();
  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={lang}
      dir={dir}
      suppressHydrationWarning
      className={`${inter.variable} ${plexArabic.variable} ${workSans.variable} ${greatVibes.variable} ${reemKufi.variable} ${lang === "ar" ? "lang-ar" : "lang-en"}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('ls-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(!t&&d))document.documentElement.classList.add('dark');var s=sessionStorage.getItem('ls-intro-seen');var rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(s||rm)document.documentElement.classList.add('intro-skip');}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <Providers initialLang={lang}>
          <ScrollRestoration />
          <PageTransition>{children}</PageTransition>
        </Providers>
      </body>
    </html>
  );
}
