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

/** Phones and tablets: the page scrolls on the compositor, ahead of any script. */
export function touchScroll(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

/**
 * Scrub setting for scroll-linked motion. Desktops ease it a touch behind
 * the scroll, which reads as smooth under a stepping mouse wheel. On touch
 * screens (iOS Safari, in-app browsers) the page scrolls off the main thread
 * and scroll-tied transforms trail behind the finger, so the picture wobbles;
 * there each effect instead plays once, on time, as its section comes in.
 */
export function scrub(): boolean | number {
  if (typeof window === "undefined") return true;
  if (touchScroll()) return false;
  return window.matchMedia("(max-width: 1023px)").matches ? true : 0.6;
}

/** Mirrors --ease-expo: cubic-bezier(0.16, 1, 0.3, 1) */
export const EASE = [0.16, 1, 0.3, 1] as const;

export { gsap, ScrollTrigger };
