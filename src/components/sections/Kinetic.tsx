"use client";

import { useEffect, useRef } from "react";
import { gsap, scrub } from "@/lib/gsap";
import { kinetic } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/device";
import { CinematicStill } from "@/components/ui/CinematicStill";
import { Clouds } from "@/components/ui/Clouds";
import { WaterfallFx } from "./WaterfallFx";

const FALLS_FOCUS: [number, number] = [0.74, 0.5];

/**
 * Three statements over the moonlit waterfall. The falls pour (glints
 * running down the water, the pool glimmering), spray drifts off the pool,
 * and the frame drifts closer as you scroll; each line's letters flip up as
 * it scrolls into view. The copy sits light on the dark left half.
 */
export function Kinetic() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const lines = el.querySelectorAll<HTMLElement>("[data-kline]");
    if (prefersReducedMotion()) {
      gsap.set(el.querySelectorAll("[data-kchar]"), { opacity: 1 });
      el.querySelector<HTMLElement>("[data-kdash]")?.style.setProperty("transform", "none");
      return;
    }
    const dash = el.querySelector<HTMLElement>("[data-kdash]")!;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-falls]", { scale: 1.15, yPercent: -5 }, { scale: 1, yPercent: 5, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: scrub() } });
      // each line's letters flip up, left to right, as it scrolls into view
      lines.forEach((line) => {
        gsap.fromTo(
          line.querySelectorAll("[data-kchar]"),
          { opacity: 0, yPercent: 80, rotateX: -70 },
          { opacity: 1, yPercent: 0, rotateX: 0, stagger: { each: 0.035, from: "start" }, ease: "power3.out", scrollTrigger: { trigger: line, start: "top 92%", end: "top 55%", scrub: scrub() } },
        );
      });
      gsap.fromTo(dash, { scaleX: 0 }, { scaleX: 1, ease: "power2.out", scrollTrigger: { trigger: dash, start: "top 90%", end: "top 65%", scrub: scrub() } });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={section} id="statement" aria-label="We build, we automate, we scale" className="relative z-10 h-[120svh] min-h-[720px] overflow-hidden bg-ink-0">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div data-falls className="absolute inset-0 origin-[74%_50%] will-change-transform">
          {/* the falls pour (fast glints down the water), the pool glimmers */}
          <CinematicStill name="waterfall" focus={FALLS_FOCUS} glints={["flow"]} fxTop={0.28} fxLeftLg={0.45} flowSeconds={0.7}>
            <WaterfallFx focus={FALLS_FOCUS} />
          </CinematicStill>
        </div>
        {/* spray drifting off the pool */}
        <Clouds layers={[{ name: "near", top: "60%", height: "42%", opacity: 0.32, drift: 60, push: 6 }]} />
        {/* one layer: the edges sink into the page, the left half darkens */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#050506_0%,transparent_22%,transparent_78%,#050506_100%),linear-gradient(90deg,rgba(5,5,6,0.88)_0%,rgba(5,5,6,0.58)_36%,transparent_64%)] max-lg:bg-[linear-gradient(180deg,#050506_0%,rgba(5,5,6,0.45)_22%,rgba(5,5,6,0.3)_45%,transparent_65%,transparent_78%,#050506_100%)]" />
      </div>
      <div className="shell relative flex h-full flex-col items-start justify-start gap-[clamp(16px,2.2vw,32px)] pt-[22svh] lg:justify-center lg:pb-[6vh] lg:pt-0">
        {kinetic.map((k) => (
          <p key={k} data-kline className="t-display whitespace-nowrap text-[clamp(20px,3.4vw,58px)] [perspective:600px]">
            {k.split("").map((c, i) => (
              <span key={i} data-kchar className="inline-block text-[#eef1f5] opacity-0">
                {c === " " ? "\u00a0" : c}
              </span>
            ))}
          </p>
        ))}
        <span data-kdash className="dash mt-4 w-16 origin-left" style={{ transform: "scaleX(0)" }} />
      </div>
    </section>
  );
}
