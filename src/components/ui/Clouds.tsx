"use client";

import { useEffect, useRef } from "react";
import { gsap, scrub } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/device";

// push: how far scrolling past the scene slides the bank, in % of its width
type Layer = { name: "mid" | "near"; top: string; height: string; opacity: number; drift: number; push?: number };

const DEFAULT: Layer[] = [
  { name: "mid", top: "26%", height: "46%", opacity: 0.7, drift: 46, push: 8 },
  { name: "near", top: "48%", height: "58%", opacity: 0.8, drift: 26, push: 14 },
];

/**
 * Cloud banks drifting through the scene. Each layer is a horizontally
 * tileable cloud texture (two copies side by side) sliding on its own clock,
 * the near bank faster than the far one, and slid a little further as you
 * scroll past. Transforms only, paused off screen: no filters, no blend modes.
 */
export function Clouds({ layers = DEFAULT, className }: { layers?: Layer[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => el.classList.toggle("clouds-on", e.some((x) => x.isIntersecting)));
    io.observe(el);
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) return;
      const trigger = el.closest("section") ?? el;
      el.querySelectorAll<HTMLElement>("[data-push]").forEach((c) => {
        const k = Number(c.dataset.push);
        gsap.fromTo(c, { xPercent: k }, { xPercent: -k, ease: "none", scrollTrigger: { trigger, start: "top bottom", end: "bottom top", scrub: scrub() } });
      });
    }, el);
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className={`clouds pointer-events-none absolute inset-0 overflow-hidden ${className ?? ""}`}>
      {layers.map((l) => (
        <div key={l.name} data-push={l.push ?? 0} className="absolute -inset-x-[20%] will-change-transform" style={{ top: l.top, height: l.height }}>
          <div
            className="cloud-strip absolute inset-y-0 left-0 w-[200%]"
            style={{
              backgroundImage: `url(/media/clouds/${l.name}.webp)`,
              backgroundSize: "50% 100%",
              backgroundRepeat: "repeat-x",
              animationDuration: `${l.drift}s`,
              // on the animated layer itself: opacity on the wrapper would
              // force an extra off-screen pass for the whole bank
              opacity: l.opacity,
            }}
          />
        </div>
      ))}
    </div>
  );
}
