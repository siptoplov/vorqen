"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/device";

/** The design system's only light: --color-glow (#E8F0FF), cold white. */
const SMOKE_RGB = "232, 240, 255";
/** Pointer travel, in px, between two puffs. Smaller = denser trail. */
const SPACING = 5;
/** Hard cap on live puffs, so a frantic mouse can't flood the frame. */
const MAX_PUFFS = 320;

type Puff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  from: number; // size at birth, px
  to: number; // size at death, px
  alpha: number;
  rot: number;
  spin: number;
  seed: number;
  sprite: number;
};

/** A few irregular soft puffs, drawn once and reused as stamps. */
function makeSprites(count: number, size = 128): HTMLCanvasElement[] {
  return Array.from({ length: count }, () => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d")!;
    const mid = size / 2;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * size * 0.2;
      const x = mid + Math.cos(a) * d;
      const y = mid + Math.sin(a) * d;
      const r = size * (0.16 + Math.random() * 0.14);
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${SMOKE_RGB}, 0.14)`);
      grad.addColorStop(0.5, `rgba(${SMOKE_RGB}, 0.06)`);
      grad.addColorStop(1, `rgba(${SMOKE_RGB}, 0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
    }
    return c;
  });
}

/**
 * The pointer stays the system cursor; a trail of cold smoke peels off it.
 * Puffs are laid evenly along the path the pointer travels, inherit a little
 * of its speed, then swell, rise and curl in a slow flow field as they fade.
 * The loop runs only while smoke is on screen, so a resting mouse costs
 * nothing. Off for touch screens and for reduced motion.
 */
export function Cursor() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const sprites = makeSprites(4);
    const puffs: Puff[] = [];
    let dpr = 1;
    const resize = () => {
      // smoke is soft: past 1.5× the extra pixels buy nothing
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(innerWidth * dpr);
      cv.height = Math.round(innerHeight * dpr);
    };
    resize();

    let raf = 0;
    let last = 0;
    let time = 0;
    // last pointer sample, smoothed pointer velocity (px/s), travel since the last puff
    let px = NaN;
    let py = NaN;
    let pt = 0;
    let vx = 0;
    let vy = 0;
    let carry = 0;

    const spawn = (x: number, y: number, speed: number) => {
      if (puffs.length >= MAX_PUFFS) return;
      const fast = Math.min(1, speed / 1800);
      const a = Math.random() * Math.PI * 2;
      const kick = 8 + Math.random() * 18;
      puffs.push({
        x,
        y,
        vx: vx * 0.08 + Math.cos(a) * kick,
        vy: vy * 0.08 + Math.sin(a) * kick - 8,
        age: 0,
        life: 1.1 + Math.random() * 0.9,
        from: 16 + Math.random() * 10 + fast * 14,
        to: 90 + Math.random() * 60 + fast * 50,
        alpha: 0.45 + Math.random() * 0.25,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.2,
        seed: Math.random() * 100,
        sprite: (Math.random() * sprites.length) | 0,
      });
    };

    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      time += dt;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const drag = Math.pow(0.3, dt);
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i]!;
        p.age += dt;
        if (p.age >= p.life) {
          // swap-remove: the tail was already stepped this frame
          puffs[i] = puffs[puffs.length - 1]!;
          puffs.pop();
          continue;
        }
        const t = p.age / p.life;
        // two slow sine fields curl the plume; a steady lift makes it rise
        p.vx += Math.sin(p.y * 0.013 + time * 1.4 + p.seed) * 38 * dt;
        p.vy += (Math.cos(p.x * 0.011 - time * 1.2 + p.seed) * 28 - 34) * dt;
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        const size = p.from + (p.to - p.from) * (1 - Math.pow(1 - t, 3));
        const fade = t < 0.08 ? t / 0.08 : Math.pow(1 - (t - 0.08) / 0.92, 1.7);
        ctx.globalAlpha = p.alpha * fade;
        const cos = Math.cos(p.rot) * dpr;
        const sin = Math.sin(p.rot) * dpr;
        ctx.setTransform(cos, sin, -sin, cos, p.x * dpr, p.y * dpr);
        ctx.drawImage(sprites[p.sprite]!, -size / 2, -size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      raf = puffs.length ? requestAnimationFrame(frame) : 0;
      if (!raf) {
        last = 0;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const x = e.clientX;
      const y = e.clientY;
      if (Number.isNaN(px)) {
        px = x;
        py = y;
        pt = e.timeStamp;
        return;
      }
      const dx = x - px;
      const dy = y - py;
      const dist = Math.hypot(dx, dy);
      const secs = Math.max(0.008, (e.timeStamp - pt) / 1000);
      vx = vx * 0.6 + (dx / secs) * 0.4;
      vy = vy * 0.6 + (dy / secs) * 0.4;
      const speed = Math.hypot(vx, vy);
      // lay puffs at even steps along the segment since the last event
      let s = SPACING - carry;
      let n = 0;
      while (s <= dist && n < 14) {
        spawn(px + (dx * s) / dist, py + (dy * s) / dist, speed);
        s += SPACING;
        n++;
      }
      carry = n === 14 ? 0 : carry + dist - n * SPACING;
      px = x;
      py = y;
      pt = e.timeStamp;
      if (n) wake();
    };
    // re-entering the window must not draw a streak from where it left
    const forget = () => {
      px = NaN;
      carry = 0;
      vx = vy = 0;
    };
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) forget();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("blur", forget);
    document.addEventListener("mouseout", onOut);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      window.removeEventListener("blur", forget);
      document.removeEventListener("mouseout", onOut);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[100] hidden h-full w-full [@media(hover:hover)_and_(pointer:fine)]:block"
    />
  );
}
