"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/device";
import { markIntroDone } from "@/lib/scroll-store";
import { Emblem, EMBLEM_RATIO, Wordmark } from "@/components/ui/Brand";
import { EMBLEM_GHOST } from "./ghost";

/**
 * A short, honest intro: the emblem resolves out of its faint ghost with one
 * pass of light while the first screen actually loads (the key visual is
 * decoded and the fonts are in), then everything hands over at once. Never
 * shorter than a beat, never longer than a few seconds on a slow network.
 * Opacity and transform only.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const html = document.documentElement;
    const reduced = prefersReducedMotion();
    let done = false;

    const ready = () => {
      const img = document.querySelector<HTMLImageElement>("#top img");
      const decoded = img ? (img.complete ? img.decode() : new Promise((r) => img.addEventListener("load", r, { once: true })).then(() => img.decode())) : Promise.resolve();
      return Promise.all([decoded.catch(() => {}), document.fonts?.ready]);
    };
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const ctx = gsap.context(() => {
      const mark = el.querySelector("[data-mark]");
      const sweep = el.querySelector("[data-sweep]");
      const word = el.querySelector("[data-word]");
      const meta = el.querySelectorAll("[data-meta]");

      const exit = () => {
        if (done) return;
        done = true;
        markIntroDone();
        gsap
          .timeline({
            onComplete: () => {
              html.classList.remove("is-loading");
              setGone(true);
            },
          })
          .to(bar.current, { scaleX: 1, duration: 0.3, ease: "power2.out" }, 0)
          .to([mark, word, meta], { opacity: 0, y: -10, duration: 0.45, ease: "power2.in" }, 0.1)
          .to(el, { opacity: 0, duration: 0.6, ease: "power2.inOut" }, 0.3);
      };

      if (reduced) {
        gsap.set([mark, word, meta], { opacity: 1 });
        void Promise.race([ready(), wait(2500)]).then(exit);
        return;
      }

      gsap
        .timeline({ defaults: { ease: "expo.out" } })
        .to(meta, { opacity: 1, duration: 0.6 }, 0)
        .fromTo(mark, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.1 }, 0.05)
        .fromTo(sweep, { xPercent: -100 }, { xPercent: 170, duration: 1.1, ease: "power2.inOut" }, 0.35)
        .fromTo(word, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.9 }, 0.45);
      // the bar creeps toward the end while the first screen loads
      gsap.fromTo(bar.current, { scaleX: 0 }, { scaleX: 0.9, duration: 2.4, ease: "power2.out" });

      void Promise.all([Promise.race([ready(), wait(3500)]), wait(1200)]).then(exit);
    }, el);

    return () => ctx.revert();
  }, []);

  if (gone) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[120] flex items-center justify-center bg-ink-0" role="status" aria-live="polite" aria-label="Загрузка">
      <div className="relative flex w-[min(62vw,380px)] flex-col items-center">
        <div className="relative w-[58%]" style={{ aspectRatio: `${EMBLEM_RATIO}` }}>
          {/* faint ghost, inlined so it paints with the very first frame */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={EMBLEM_GHOST} alt="" aria-hidden className="absolute inset-0 h-full w-full opacity-[0.07]" />
          <div data-mark className="absolute inset-0 opacity-0">
            <Emblem className="h-full w-full" />
            {/* one pass of light across the chrome: a band slides under a fixed emblem mask */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{
                WebkitMaskImage: "url(/brand/emblem.webp)",
                maskImage: "url(/brand/emblem.webp)",
                WebkitMaskSize: "100% 100%",
                maskSize: "100% 100%",
              }}
            >
              <div data-sweep className="absolute inset-y-0 left-0 w-[60%] bg-[linear-gradient(105deg,transparent_25%,rgba(255,255,255,0.9)_50%,transparent_75%)]" />
            </div>
          </div>
        </div>
        <div data-word className="mt-[12%] w-full opacity-0">
          <Wordmark className="block h-auto w-full" />
        </div>
      </div>

      <div data-meta className="t-label absolute bottom-8 left-[var(--pad-x)] opacity-0">VORQEN © 2026</div>
      <div data-meta className="absolute bottom-8 right-[var(--pad-x)] opacity-0">
        <span className="relative block h-px w-24 overflow-hidden bg-white/10">
          <span ref={bar} className="absolute inset-0 origin-left bg-white/80" style={{ transform: "scaleX(0)" }} />
        </span>
      </div>
    </div>
  );
}
