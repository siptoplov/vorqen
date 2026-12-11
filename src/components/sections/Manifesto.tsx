"use client";

import { Fragment, useEffect, useRef } from "react";
import { gsap, scrub } from "@/lib/gsap";
import { manifesto } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/device";
import { CinematicStill } from "@/components/ui/CinematicStill";
import { Clouds } from "@/components/ui/Clouds";

/**
 * The mountain valley with the V of light. It rises out of the black the
 * hero sinks into, through a bank of mist drifting across the seam, so the
 * two screens read as one landscape. Everything scrolls with the page: the
 * valley comes up still drifting toward you and settles, the mist slides
 * aside, and the words light up one by one with the scroll. On its own
 * clock the light runs down the river and the clouds drift.
 */
export function Manifesto() {
  const section = useRef<HTMLElement>(null);
  const words = manifesto.split(" ");

  useEffect(() => {
    const el = section.current;
    const para = el?.querySelector<HTMLElement>("[data-words]");
    if (!el || !para) return;
    const ws = para.querySelectorAll<HTMLElement>("[data-word]");
    if (prefersReducedMotion()) {
      gsap.set(ws, { opacity: 1 });
      gsap.set("[data-manifesto-meta]", { opacity: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      // arriving: the valley comes up out of the dark still drifting toward
      // you and settles as the section reaches the top
      gsap.fromTo("[data-m-depth]", { scale: 1.22, yPercent: -6 }, { scale: 1, yPercent: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top top", scrub: scrub() } });
      // the mist across the seam drifts aside as you pass through it
      gsap.fromTo("[data-m-mist]", { xPercent: 6 }, { xPercent: -10, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top top", scrub: scrub() } });
      // the words light up one by one with the scroll
      gsap.fromTo(ws, { opacity: 0.08, yPercent: 30 }, { opacity: 1, yPercent: 0, stagger: 0.08, ease: "none", scrollTrigger: { trigger: para, start: "top 85%", end: "top 35%", scrub: scrub() } });
      gsap.fromTo("[data-manifesto-meta]", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: para, start: "top 40%", once: true } });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={section} id="manifesto" aria-label="Манифест" className="relative z-10 h-[115svh] min-h-[720px] bg-ink-0">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div data-m-depth className="absolute inset-0 origin-[50%_62%] will-change-transform">
          <div className="hero-drift absolute inset-0 origin-[50%_62%]">
            <CinematicStill name="mountain-v" focus={[0.5, 0.6]} glints={["flow"]} fxTop={0.3} />
          </div>
        </div>
        <Clouds />
        {/* rises out of black at the top, settles back into it at the foot */}
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(180deg, #050506 0%, rgba(5,5,6,0.75) 14%, rgba(5,5,6,0.25) 34%, rgba(5,5,6,0.12) 58%, rgba(5,5,6,0.4) 82%, #050506 100%)" }}
        />
      </div>
      {/* mist drifting across the seam between the two screens */}
      <div aria-hidden data-m-mist className="pointer-events-none absolute inset-x-[-12%] top-[-12vh] z-[1] h-[34vh] will-change-transform">
        <Clouds
          layers={[
            { name: "mid", top: "10%", height: "80%", opacity: 0.35, drift: 70 },
            { name: "near", top: "30%", height: "70%", opacity: 0.3, drift: 44 },
          ]}
        />
      </div>

      <div className="shell relative z-10 flex h-full flex-col items-center justify-center pb-[6svh] text-center">
        <p className="t-label mb-10 flex items-center gap-5">
          <span className="text-fg">02</span>
          <span className="h-px w-10 bg-line-2" />
          <span data-scramble>Growth / Manifesto</span>
        </p>
        <p data-words className="max-w-[15ch] text-[clamp(40px,6.6vw,118px)] font-light leading-[1] tracking-[-0.045em] [text-shadow:0_2px_40px_rgba(0,0,0,0.5)]">
          {words.map((w, i) => (
            <Fragment key={i}>
              <span data-word className="inline-block opacity-[0.08] will-change-[transform,opacity]">
                {w}
              </span>
              {/* the space lives outside the inline-block, where it can't collapse */}
              {i < words.length - 1 && " "}
            </Fragment>
          ))}
        </p>
        <div data-manifesto-meta className="mt-10 flex flex-col items-center gap-6 opacity-0">
          <span className="dash" />
          <span className="t-label">More than IT / Your growth</span>
        </div>
      </div>
    </section>
  );
}
