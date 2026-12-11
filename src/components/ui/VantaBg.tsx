"use client";

import { useEffect, useRef } from "react";
import { hasWebGL, prefersReducedMotion } from "@/lib/device";

type Effect = "net" | "fog";

const loaders: Record<Effect, () => Promise<{ default: (o: Record<string, unknown>) => { destroy: () => void } }>> = {
  net: () => import("vanta/dist/vanta.net.min"),
  fog: () => import("vanta/dist/vanta.fog.min"),
};

/**
 * A living WebGL backdrop from Vanta (three.js), kept cheap: three.js and the
 * effect load only when the section comes near, the scene exists only while
 * it is near the screen (destroyed again when far, so at most one runs at a
 * time), and touch screens, software GL and reduced motion get the plain
 * backdrop under it instead.
 */
export function VantaBg({ effect, options, className }: { effect: Effect; options?: Record<string, unknown>; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || window.matchMedia("(pointer: coarse)").matches || !hasWebGL()) return;
    let fx: { destroy: () => void } | null = null;
    let wanted = false;
    let loading = false;

    const start = async () => {
      if (fx || loading) return;
      loading = true;
      const [THREE, mod] = await Promise.all([import("three"), loaders[effect]()]);
      loading = false;
      if (!wanted || fx) return;
      fx = mod.default({
        el,
        THREE,
        mouseControls: true,
        touchControls: false,
        gyroControls: false,
        scale: 1,
        scaleMobile: 1,
        ...options,
      });
      el.classList.add("vanta-on");
    };
    const stop = () => {
      fx?.destroy();
      fx = null;
      el.classList.remove("vanta-on");
    };

    const io = new IntersectionObserver(
      (e) => {
        wanted = e.some((x) => x.isIntersecting);
        if (wanted) void start();
        else stop();
      },
      { rootMargin: "25% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      wanted = false;
      stop();
    };
  }, [effect, options]);

  return <div ref={ref} aria-hidden className={`vanta pointer-events-none absolute inset-0 ${className ?? ""}`} />;
}
