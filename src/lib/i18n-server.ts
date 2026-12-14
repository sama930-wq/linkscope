import { cookies, headers } from "next/headers";
import type { Lang } from "@/lib/i18n-shared";

/**
 * Resolve the language for the current request.
 *
 * Priority:
 *  1. The user's explicit choice (`ls-lang` cookie, set by the language toggle).
 *  2. The browser's preferred language (`Accept-Language`).
 *  3. English.
 *
 * Reading cookies/headers makes the app render per-request, which is what we
 * want: the first byte is already in the right language and direction, so
 * there is no flash of the wrong language on load.
 */
export async function getRequestLang(): Promise<Lang> {
  const cookieStore = await cookies();
  const saved = cookieStore.get("ls-lang")?.value;
  if (saved === "ar" || saved === "en") return saved;

  const headerStore = await headers();
  const accept = headerStore.get("accept-language") || "";
  const first = accept.split(",")[0]?.trim().toLowerCase() || "";
  return first.startsWith("ar") ? "ar" : "en";
}

export async function isArabicRequest() {
  return (await getRequestLang()) === "ar";
}
