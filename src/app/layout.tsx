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
import { CursorGlow } from "@/components/system/CursorGlow";
import { ScrollRestoration } from "@/components/system/ScrollRestoration";
import { getRequestLang } from "@/lib/i18n-server";
import { cookies } from "next/headers";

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

  // Theme / intro / accent are mirrored into cookies so the server-rendered
  // <html> keeps them across refreshes and soft navigations (React would
  // otherwise overwrite classes added by the inline script, flashing the
  // wrong theme and replaying the intro).
  const cookieStore = await cookies();
  const isDark = cookieStore.get("ls-theme")?.value === "dark";
  const accentRaw = cookieStore.get("ls-accent")?.value;
  const accent = accentRaw && /^#[0-9a-fA-F]{6}$/.test(accentRaw) ? accentRaw : undefined;

  return (
    <html
      lang={lang}
      dir={dir}
      suppressHydrationWarning
      style={accent ? ({ "--accent-user": accent } as React.CSSProperties) : undefined}
      className={`${inter.variable} ${plexArabic.variable} ${workSans.variable} ${greatVibes.variable} ${reemKufi.variable} ${lang === "ar" ? "lang-ar" : "lang-en"}${isDark ? " dark" : ""}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if('scrollRestoration' in history)history.scrollRestoration='manual';var m=function(n){var p=document.cookie.split('; ');for(var i=0;i<p.length;i++){var kv=p[i].split('=');if(kv[0]===n)return kv.slice(1).join('=');}return null;};var t=m('ls-theme');if(!t){try{t=localStorage.getItem('ls-theme');}catch(e){}}var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(!t&&d))document.documentElement.classList.add('dark');var rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;var nav=performance.getEntriesByType('navigation')[0];var nt=nav?nav.type:'navigate';var sup=null;try{sup=sessionStorage.getItem('ls-intro-suppress');sessionStorage.removeItem('ls-intro-seen');}catch(e){}var ref='';try{ref=document.referrer?new URL(document.referrer).pathname:''}catch(e){}var came=nt!=='reload'&&/^\\/(login|register|forgot-password|dashboard|admin)/.test(ref)&&ref!==location.pathname;var play=!(rm||nt==='back_forward'||sup||seen||came)&&location.pathname==='/';window.__lsInitialPath=location.pathname;window.__lsIntroRun=play;if(!play){document.documentElement.classList.add('intro-skip');}else{document.documentElement.classList.add('intro-run');}if(sup){try{sessionStorage.removeItem('ls-intro-suppress');}catch(e){}}if(m('ls-intro-seen')!==null){document.cookie='ls-intro-seen=; path=/; max-age=0; samesite=lax';}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <div className="app-backdrop" aria-hidden="true" />
        <Providers initialLang={lang}>
          <ScrollRestoration />
          <CursorGlow />
          <PageTransition>{children}</PageTransition>
        </Providers>
      </body>
    </html>
  );
}
