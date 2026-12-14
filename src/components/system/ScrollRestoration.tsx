"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const KEY_PREFIX = "ls-scroll:";

/**
 * Keeps the visitor where they were on a hard refresh.
 *
 * - Saves the scroll offset for the current route while scrolling.
 * - On a reload (not on normal client-side navigation) it restores that
 *   offset a few times while the page settles, because fonts, images and
 *   charts can change the document height after hydration.
 */
export function ScrollRestoration() {
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    const key = `${KEY_PREFIX}${pathname}`;

    const save = () => {
      frame = 0;
      try {
        sessionStorage.setItem(key, String(window.scrollY));
      } catch {}
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(save);
    };
    const saveImmediately = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      try { sessionStorage.setItem(key, String(window.scrollY)); } catch {}
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", saveImmediately);
    window.addEventListener("beforeunload", saveImmediately);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", saveImmediately);
      window.removeEventListener("beforeunload", saveImmediately);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    const navigation = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type !== "reload") return;

    const key = `${KEY_PREFIX}${window.location.pathname}`;
    let saved = 0;
    try {
      saved = Number(sessionStorage.getItem(key));
    } catch {
      saved = 0;
    }
    if (!Number.isFinite(saved) || saved <= 0) return;

    let attempts = 0;
    let timer = 0;
    const settle = () => {
      window.scrollTo({ top: saved, left: 0, behavior: "instant" });
      attempts += 1;
      if (attempts < 14) timer = window.setTimeout(settle, 120);
    };
    timer = window.setTimeout(settle, 60);

    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
