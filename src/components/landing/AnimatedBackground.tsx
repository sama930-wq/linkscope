"use client";
import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  r: number;
  red: boolean;
};

/**
 * Lightweight 3D-ish constellation behind the landing page.
 * - Canvas only (no WebGL / Three.js), so it stays fast.
 * - Reacts to pointer movement with depth parallax.
 * - Pauses when the tab is hidden and renders a single static frame when
 *   the visitor prefers reduced motion.
 */
export function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cv: HTMLCanvasElement = canvas;
    const context: CanvasRenderingContext2D = ctx;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;
    let last = performance.now();
    let dark = document.documentElement.classList.contains("dark");

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      cv.width = Math.floor(width * dpr);
      cv.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.round(Math.min(78, Math.max(30, width / 18)));
      particles = Array.from({ length: count }, () => {
        const z = 0.35 + Math.random() * 0.65;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          z,
          vx: (Math.random() - 0.5) * 0.24 * z,
          vy: (Math.random() - 0.5) * 0.24 * z,
          r: 1.1 + z * 1.8,
          red: Math.random() > 0.7,
        };
      });
    }

    function draw(move: boolean, dt: number) {
      context.clearRect(0, 0, width, height);

      if (move) {
        for (const p of particles) {
          p.x += p.vx * (dt / 16);
          p.y += p.vy * (dt / 16);
          if (p.x < -24) p.x = width + 24;
          if (p.x > width + 24) p.x = -24;
          if (p.y < -24) p.y = height + 24;
          if (p.y > height + 24) p.y = -24;
        }
      }

      const lineColor = dark ? "239,68,68" : "225,29,72";
      const dotColor = dark ? "255,255,255" : "39,39,42";
      const maxDist = 118;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < maxDist * maxDist) {
            const opacity =
              (1 - Math.sqrt(dist2) / maxDist) *
              // The white page needs a little more contrast than the dark one
              // for the constellation to stay visible.
              (dark ? 0.3 : 0.32) *
              Math.min(a.z, b.z);
            context.strokeStyle = `rgba(${lineColor},${opacity})`;
            context.lineWidth = 0.7;
            context.beginPath();
            context.moveTo(a.x + pointerX * a.z * 0.35, a.y + pointerY * a.z * 0.35);
            context.lineTo(b.x + pointerX * b.z * 0.35, b.y + pointerY * b.z * 0.35);
            context.stroke();
          }
        }
      }

      for (const p of particles) {
        const x = p.x + pointerX * p.z * 0.5;
        const y = p.y + pointerY * p.z * 0.5;
        context.beginPath();
        context.arc(x, y, p.r, 0, Math.PI * 2);
        context.fillStyle = p.red
          ? `rgba(${lineColor},${0.35 + p.z * 0.5})`
          : `rgba(${dotColor},${(dark ? 0.12 : 0.18) + p.z * (dark ? 0.3 : 0.32)})`;
        context.fill();
        if (p.red) {
          context.beginPath();
          context.arc(x, y, p.r * 4, 0, Math.PI * 2);
          context.fillStyle = `rgba(${lineColor},0.045)`;
          context.fill();
        }
      }
    }

    function frame(now: number) {
      const dt = Math.min(40, now - last);
      last = now;
      // The opaque intro covers the canvas, so skip drawing while it runs.
      // This keeps the opening animation smooth on slower phones.
      if (!document.documentElement.classList.contains("intro-run")) {
        pointerX += (targetX - pointerX) * 0.05;
        pointerY += (targetY - pointerY) * 0.05;
        draw(true, dt);
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function onPointerMove(e: PointerEvent) {
      targetX = (e.clientX / width - 0.5) * 22;
      targetY = (e.clientY / height - 0.5) * 22;
    }

    function onResize() {
      resize();
      if (reduceQuery.matches) draw(false, 0);
    }

    function onVisibility() {
      if (document.hidden) stop();
      else if (!reduceQuery.matches) start();
    }

    function onReduceChange() {
      if (reduceQuery.matches) {
        stop();
        draw(false, 0);
      } else {
        start();
      }
    }

    resize();
    if (reduceQuery.matches) draw(false, 0);
    else start();

    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.classList.contains("dark");
      if (reduceQuery.matches) draw(false, 0);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduceChange);

    return () => {
      stop();
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduceChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="bg-canvas" aria-hidden="true" />;
}
