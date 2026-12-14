import * as cheerio from "cheerio";
import { assertSafeUrl } from "./url-safety";

export type LinkMetadata = {
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  faviconUrl: string | null;
  siteName: string | null;
};

function absoluteUrl(base: URL, value?: string | null) {
  if (!value) return null;
  try {
    return new URL(value, base).toString();
  } catch {
    return null;
  }
}

export async function extractMetadata(target: string): Promise<LinkMetadata> {
  const url = await assertSafeUrl(target);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent": "LinkScopeBot/1.0 (+https://linkscope.app)",
        accept: "text/html,application/xhtml+xml",
      },
    });
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return { title: url.hostname, description: null, imageUrl: null, faviconUrl: absoluteUrl(url, "/favicon.ico"), siteName: url.hostname };
    }
    const html = await res.text();
    const $ = cheerio.load(html);
    const pick = (...selectors: string[]) => {
      for (const s of selectors) {
        const el = $(s).first();
        const v = el.attr("content") || el.attr("href") || el.text();
        if (v && v.trim()) return v.trim();
      }
      return null;
    };
    const title = pick('meta[property="og:title"]', 'meta[name="twitter:title"]', "title") || url.hostname;
    const description = pick('meta[property="og:description"]', 'meta[name="description"]', 'meta[name="twitter:description"]');
    const image = absoluteUrl(url, pick('meta[property="og:image"]', 'meta[name="twitter:image"]'));
    const siteName = pick('meta[property="og:site_name"]') || url.hostname;
    const iconHref = pick('link[rel="icon"]', 'link[rel="shortcut icon"]', 'link[rel="apple-touch-icon"]');
    const faviconUrl = absoluteUrl(url, iconHref) || absoluteUrl(url, "/favicon.ico");
    return { title, description, imageUrl: image, faviconUrl, siteName };
  } finally {
    clearTimeout(timeout);
  }
}
