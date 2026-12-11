"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;
if (typeof window !== "undefined" && !registered) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1.2 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  registered = true;
}

/**
 * Scrub setting for scroll-linked motion. Desktops ease it a touch behind
 * the scroll, which reads as smooth under a stepping mouse wheel; touch
 * screens follow the finger exactly (their momentum is already smooth, and
 * an extra catch-up loop there only costs frames).
 */
export function scrub(): true | number {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(pointer: coarse), (max-width: 1023px)").matches ? true : 0.6;
}

/** Mirrors --ease-expo: cubic-bezier(0.16, 1, 0.3, 1) */
export const EASE = [0.16, 1, 0.3, 1] as const;

export { gsap, ScrollTrigger };
