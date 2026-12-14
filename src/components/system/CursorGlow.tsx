"use client";
import { useEffect } from "react";

/**
 * Small, dependency-free helper that makes any element marked with
 * `data-glow` light up with the brand colour around the mouse cursor.
 *
 * It only writes two CSS custom properties on the hovered element (batched in
 * a single animation frame), so menu interactions stay smooth and never
 * trigger React re-renders.
 */
export function CursorGlow() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let current: HTMLElement | null = null;
    let x = 0;
    let y = 0;

    function paint() {
      frame = 0;
      if (!current) return;
      current.style.setProperty("--glow-x", `${x}px`);
      current.style.setProperty("--glow-y", `${y}px`);
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const target =
        (event.target as Element | null)?.closest<HTMLElement>("[data-glow]") ??
        null;
      if (!target) return;
      if (current && current !== target) current.classList.remove("is-glowing");
      current = target;
      target.classList.add("is-glowing");
      const rect = target.getBoundingClientRect();
      x = event.clientX - rect.left;
      y = event.clientY - rect.top;
      if (!frame) frame = window.requestAnimationFrame(paint);
    }

    function onOut(event: PointerEvent) {
      const target =
        (event.target as Element | null)?.closest<HTMLElement>("[data-glow]") ??
        null;
      if (!target) return;
      const next = event.relatedTarget as Node | null;
      if (next && target.contains(next)) return;
      target.classList.remove("is-glowing");
      if (current === target) current = null;
    }

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onOut);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
      if (frame) window.cancelAnimationFrame(frame);
      current?.classList.remove("is-glowing");
    };
  }, []);

  return null;
}
