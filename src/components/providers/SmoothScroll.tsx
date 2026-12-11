"use client";

import "lenis/dist/lenis.css";
import Lenis from "lenis";
import { createContext, useContext, useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/device";
import { onIntroDone } from "@/lib/scroll-store";

/**
 * Scrolling. A mouse wheel moves a page in jumps of a hundred pixels or more
 * per notch, which reads as flipping slides. On desktops and laptops Lenis
 * turns those notches into one continuous, eased glide; it is driven by
 * GSAP's ticker, so every scroll-linked effect moves in the same frame as
 * the page. Touch screens keep the native scroll (their own momentum is
 * already smooth and runs off the main thread), and so does reduced motion.
 */
type ScrollApi = {
  scrollTo: (target: string | number | HTMLElement, opts?: { offset?: number }) => void;
};

let lenis: Lenis | null = null;

function scrollTo(target: string | number | HTMLElement, opts?: { offset?: number }) {
  const reduced = prefersReducedMotion();
  let top: number;
  if (typeof target === "number") top = target;
  else {
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    top = el.getBoundingClientRect().top + window.scrollY;
  }
  top = Math.max(0, top + (opts?.offset ?? 0));
  if (lenis) lenis.scrollTo(top, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
}

const ScrollContext = createContext<ScrollApi>({ scrollTo });
export const useSmoothScroll = () => useContext(ScrollContext);

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    const wheel = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = prefersReducedMotion();
    if (!wheel || reduced) return;

    const l = new Lenis({ lerp: 0.12, smoothWheel: true, syncTouch: false, autoRaf: false });
    lenis = l;
    l.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => l.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // the page stays put under the preloader
    l.stop();
    const off = onIntroDone(() => l.start());

    return () => {
      off();
      gsap.ticker.remove(tick);
      l.destroy();
      lenis = null;
    };
  }, []);
  return <ScrollContext.Provider value={{ scrollTo }}>{children}</ScrollContext.Provider>;
}
