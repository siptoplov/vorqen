"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/device";

type Tag = "h1" | "h2" | "h3" | "p" | "span" | "div";

/**
 * Heading reveal: the whole heading rises into place in one piece as it
 * enters the viewport (or when `play` flips true). One element, opacity and
 * transform only.
 */
export function SplitReveal({
  as: As = "p",
  children,
  className,
  delay = 0,
  play,
  start = "top 90%",
}: {
  as?: Tag;
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** if provided, animation waits for this to become true instead of ScrollTrigger */
  play?: boolean;
  start?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const tween = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.style.visibility = "visible";
      return;
    }
    const ctx = gsap.context(() => {
      gsap.set(el, { visibility: "visible" });
      tween.current = gsap.fromTo(
        el,
        { opacity: 0, y: 32 },
        {
          opacity: 1,
          y: 0,
          duration: 1.2,
          delay,
          ease: "expo.out",
          paused: play !== undefined,
          scrollTrigger: play === undefined ? { trigger: el, start, once: true } : undefined,
        },
      );
    }, el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (play) tween.current?.play();
  }, [play]);

  return (
    // @ts-expect-error polymorphic ref
    <As ref={ref} data-split className={className}>
      {children}
    </As>
  );
}

/** Fades-up every [data-reveal] descendant with a stagger when the container enters. */
export function useRevealGroup(ref: React.RefObject<HTMLElement | null>, opts?: { stagger?: number; start?: string; y?: number }) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>("[data-reveal]");
    if (prefersReducedMotion()) {
      gsap.set(items, { opacity: 1, y: 0 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { opacity: 0, y: opts?.y ?? 40 },
        {
          opacity: 1,
          y: 0,
          duration: 1.4,
          ease: "expo.out",
          stagger: opts?.stagger ?? 0.1,
          scrollTrigger: { trigger: el, start: opts?.start ?? "top 88%", once: true },
        },
      );
    }, el);
    return () => ctx.revert();
  }, [ref, opts?.stagger, opts?.start, opts?.y]);
}
