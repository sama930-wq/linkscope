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
  phase: number;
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
    // Reused between frames so the hot loop does not allocate new arrays.
    const buckets = 8;
    const segments: number[][] = Array.from({ length: buckets }, () => []);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      // On phones a 1.5x backing store keeps the dots crisp while giving the
      // browser far fewer pixels to clear on every frame.
      dpr = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.5 : 2);
      cv.width = Math.floor(width * dpr);
      cv.height = Math.floor(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.round(Math.min(78, Math.max(30, width / 18)));
      particles = Array.from({ length: count }, () => {
        const z = 0.35 + Math.random() * 0.65;
        // Drift in px/second so the motion is light and feels the same on
        // 60Hz and 120Hz screens.
        const speed = (10 + Math.random() * 22) * z;
        const angle = Math.random() * Math.PI * 2;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          z,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.1 + z * 1.8,
          red: Math.random() > 0.7,
          phase: Math.random() * Math.PI * 2,
        };
      });
    }

    function draw(move: boolean, dt: number, time: number) {
      context.clearRect(0, 0, width, height);

      if (move) {
        const seconds = dt / 1000;
        for (const p of particles) {
          p.x += p.vx * seconds;
          p.y += p.vy * seconds;
          if (p.x < -24) p.x = width + 24;
          if (p.x > width + 24) p.x = -24;
          if (p.y < -24) p.y = height + 24;
          if (p.y > height + 24) p.y = -24;
        }
      }

      const lineColor = dark ? "239,68,68" : "225,29,72";
      const dotColor = dark ? "255,255,255" : "39,39,42";
      const maxDist = 118;
      const maxDist2 = maxDist * maxDist;
      const maxLineAlpha = dark ? 0.3 : 0.32;
      for (const seg of segments) seg.length = 0;

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const ax = a.x + pointerX * a.z * 0.35;
        const ay = a.y + pointerY * a.z * 0.35;
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 >= maxDist2) continue;
          const opacity =
            (1 - Math.sqrt(dist2) / maxDist) *
            // The white page needs a little more contrast than the dark one
            // for the constellation to stay visible.
            maxLineAlpha *
            Math.min(a.z, b.z);
          // Quantising the alpha lets us stroke hundreds of segments in only
          // a handful of paths instead of one draw call per line.
          const bucket = Math.min(
            buckets - 1,
            Math.floor((opacity / maxLineAlpha) * buckets),
          );
          segments[bucket].push(
            ax,
            ay,
            b.x + pointerX * b.z * 0.35,
            b.y + pointerY * b.z * 0.35,
          );
        }
      }

      context.lineWidth = 0.7;
      for (let bucket = 0; bucket < buckets; bucket++) {
        const seg = segments[bucket];
        if (seg.length === 0) continue;
        const alpha = ((bucket + 0.5) / buckets) * maxLineAlpha;
        context.strokeStyle = `rgba(${lineColor},${alpha.toFixed(3)})`;
        context.beginPath();
        for (let k = 0; k < seg.length; k += 4) {
          context.moveTo(seg[k], seg[k + 1]);
          context.lineTo(seg[k + 2], seg[k + 3]);
        }
        context.stroke();
      }

      const twinkleBase = time * 0.001;
      for (const p of particles) {
        const x = p.x + pointerX * p.z * 0.5;
        const y = p.y + pointerY * p.z * 0.5;
        // A very slow shimmer keeps the field alive without looking busy.
        const twinkle = 0.9 + 0.1 * Math.sin(twinkleBase * 0.8 + p.phase);
        context.beginPath();
        context.arc(x, y, p.r, 0, Math.PI * 2);
        context.fillStyle = p.red
          ? `rgba(${lineColor},${(0.35 + p.z * 0.5) * twinkle})`
          : `rgba(${dotColor},${((dark ? 0.12 : 0.18) + p.z * (dark ? 0.3 : 0.32)) * twinkle})`;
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
        // Frame-rate independent easing: the constellation follows the
        // pointer quickly but never snaps to it.
        const ease = 1 - Math.exp(-dt / 120);
        pointerX += (targetX - pointerX) * ease;
        pointerY += (targetY - pointerY) * ease;
        draw(true, dt, now);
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
      if (reduceQuery.matches) draw(false, 0, performance.now());
    }

    function onVisibility() {
      if (document.hidden) stop();
      else if (!reduceQuery.matches) start();
    }

    function onReduceChange() {
      if (reduceQuery.matches) {
        stop();
        draw(false, 0, performance.now());
      } else {
        start();
      }
    }

    resize();
    // Paint the first constellation frame immediately, underneath the intro.
    // The animation loop can stay paused visually while the intro is covering
    // the page, so the background is already ready when the overlay disappears.
    draw(false, 0, performance.now());
    if (!reduceQuery.matches && !document.hidden) start();

    const themeObserver = new MutationObserver(() => {
      dark = document.documentElement.classList.contains("dark");
      if (reduceQuery.matches) draw(false, 0, performance.now());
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
