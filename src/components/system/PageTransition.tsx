"use client";
import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * A very light page transition: the new route fades in while rising a few
 * pixels. The animation is applied idiomatically through a CSS class and is
 * skipped on the first load (so the landing intro is never faded in), and it
 * is disabled entirely for visitors who prefer reduced motion.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const wrapper = useRef<HTMLDivElement | null>(null);
  const previousPath = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;

    const el = wrapper.current;
    if (!el) return;

    // Restart the CSS animation without remounting the tree (which would
    // reset the dashboard shell, menus and scroll listeners).
    el.classList.remove("page-transition");
    void el.offsetWidth;
    el.classList.add("page-transition");

    const clear = (event: AnimationEvent) => {
      if (event.target === el && event.animationName === "pageIn") {
        el.classList.remove("page-transition");
      }
    };
    el.addEventListener("animationend", clear);
    return () => el.removeEventListener("animationend", clear);
  }, [pathname]);

  return <div ref={wrapper}>{children}</div>;
}
