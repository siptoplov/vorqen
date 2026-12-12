"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, scrub, touchScroll } from "@/lib/gsap";
import { hero } from "@/lib/content";
import { prefersReducedMotion, useInView } from "@/lib/device";
import { onIntroDone } from "@/lib/scroll-store";
import { Tagline, Wordmark } from "@/components/ui/Brand";
import { Magnetic } from "@/components/ui/Magnetic";
import { IconArrow } from "@/components/ui/Icons";
import { CinematicStill } from "@/components/ui/CinematicStill";
import { Dust } from "@/components/ui/Dust";
import { useSmoothScroll } from "@/components/providers/SmoothScroll";

/**
 * First screen: the key visual and the copy are one block that scrolls away
 * together, like the rest of the page. It lives without help from the
 * scroll: light runs over the chrome, the frame breathes forward very
 * slowly, dust drifts, and a soft light follows the cursor. At its foot the
 * picture sinks into black, where the mountain valley rises out of the mist.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const [intro, setIntro] = useState(false);
  const visible = useInView(section);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => onIntroDone(() => setIntro(true)), []);

  // when the preloader hands over, the whole screen comes up at once
  useEffect(() => {
    const el = section.current;
    if (!el || !intro) return;
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) {
        gsap.set("[data-hero-in]", { opacity: 1 });
        return;
      }
      gsap.fromTo("[data-hero-stage]", { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 1.6, ease: "expo.out" });
      gsap.fromTo("[data-hero-in]", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 1.1, delay: 0.25, ease: "expo.out" });
    }, el);
    return () => ctx.revert();
  }, [intro]);

  // leaving: the picture keeps moving with the page but sinks deeper and
  // darker as it goes, and the copy lifts away a little faster
  useEffect(() => {
    const el = section.current;
    // on touch screens the hero simply scrolls away (a scroll-tied fade there trails the finger)
    if (!el || prefersReducedMotion() || touchScroll()) return;
    const ctx = gsap.context(() => {
      const leave = { trigger: el, start: "top top", end: "bottom top", scrub: scrub() };
      gsap.to("[data-hero-depth]", { scale: 1.16, yPercent: 8, ease: "none", scrollTrigger: leave });
      gsap.to("[data-hero-shade]", { opacity: 0.8, ease: "none", scrollTrigger: leave });
      gsap.to("[data-hero-lift]", { yPercent: -10, opacity: 0, ease: "none", scrollTrigger: { ...leave, end: "65% top" } });
    }, el);
    return () => ctx.revert();
  }, []);

  // cold light that trails the pointer across the picture (desktop, on screen)
  useEffect(() => {
    const l = light.current;
    if (!l || !visible || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const host = section.current!;
    const pos = { x: innerWidth * 0.5, y: innerHeight * 0.45 };
    const cur = { ...pos };
    let raf = 0;
    const loop = () => {
      cur.x += (pos.x - cur.x) * 0.08;
      cur.y += (pos.y - cur.y) * 0.08;
      l.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-50%, -50%)`;
      if (Math.abs(pos.x - cur.x) + Math.abs(pos.y - cur.y) > 0.5) raf = requestAnimationFrame(loop);
      else raf = 0;
    };
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      pos.x = e.clientX - r.left;
      pos.y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [visible]);

  return (
    <section ref={section} id="top" aria-label="VORQEN" className="relative h-[var(--hero-h)] w-full overflow-hidden">
      <div aria-hidden data-hero-depth className="pointer-events-none absolute inset-0 z-0 origin-[49%_40%] will-change-transform">
        <div data-hero-stage className="absolute inset-x-0 top-0 h-[64%] opacity-0 will-change-transform lg:h-full">
          {/* on narrow screens the 16:9 frame is shown wider than the
              viewport so the whole emblem fits; its edges fade into black */}
          <div className="hero-drift absolute left-1/2 top-1/2 aspect-video w-[168%] -translate-x-1/2 -translate-y-1/2 lg:left-0 lg:top-0 lg:aspect-auto lg:h-full lg:w-full lg:translate-x-0 lg:translate-y-0">
            {/* the original full-resolution key visual; light runs over its chrome */}
            <CinematicStill
              name="hero"
              focus={[0.49, 0.5]}
              glints={["sweep", "pulse"]}
              priority
              sizes="(min-width:1024px) and (max-aspect-ratio: 16/9) 178vh, (min-width:1024px) 100vw, 170vw"
            />
            <div className="absolute inset-x-0 top-0 h-[22%] bg-gradient-to-b from-ink-0 to-transparent lg:hidden" />
            <div className="absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-ink-0 to-transparent lg:hidden" />
          </div>
        </div>
        <Dust count={36} />
        <div
          ref={light}
          className="absolute left-0 top-0 hidden h-[70vmin] w-[70vmin] rounded-full will-change-transform lg:block"
          style={{ background: "radial-gradient(closest-side, rgba(232,240,255,0.1), rgba(232,240,255,0.03) 50%, transparent)" }}
        />
        {/* legibility scrims; the foot sinks fully into black */}
        <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(5,5,6,0.78)_0%,rgba(5,5,6,0.25)_32%,transparent_55%)] lg:block" />
        <div className="absolute inset-x-0 bottom-0 h-[62%] bg-[linear-gradient(0deg,#050506_42%,rgba(5,5,6,0.7)_70%,transparent)] lg:h-[42%] lg:bg-[linear-gradient(0deg,#050506,rgba(5,5,6,0.7)_45%,transparent)]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink-0/80 to-transparent" />
        <div data-hero-shade className="absolute inset-0 bg-ink-0 opacity-0 will-change-[opacity]" />
      </div>

      <div data-hero-lift className="relative z-10 flex h-full flex-col will-change-transform">
        {/* short phones (≤640px tall) drop the tagline row so the buttons
            are on screen without scrolling */}
        <div className="shell flex flex-1 flex-col justify-end pb-9 pt-28 max-lg:[@media(max-height:640px)]:pb-5 lg:justify-center lg:pb-[6vh]">
          <div data-hero-in className="max-w-[420px] text-center opacity-0 lg:text-left">
            <div className="max-lg:[@media(max-height:640px)]:hidden">
              <Tagline className="justify-center max-lg:text-[8.5px] lg:justify-start" />
            </div>
            <span className="dash mx-auto mt-8 hidden lg:block lg:mx-0" />
            <h1 className="mt-5 block text-[clamp(23px,2.7vw,44px)] font-light leading-[1.1] tracking-[-0.035em] max-lg:[@media(max-height:640px)]:mt-0 lg:mt-8">
              {hero.title}
            </h1>
            <p className="t-body mt-3 max-lg:text-[14px] lg:mt-5">{hero.sub}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 lg:mt-10 lg:justify-start lg:gap-3">
              <Magnetic>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo("#contact");
                  }}
                  className="btn btn-chrome sweep max-lg:!h-12 max-lg:!px-5 max-lg:!text-[14px] max-[380px]:!h-11 max-[380px]:!px-4 max-[380px]:!text-[13px]"
                >
                  {hero.ctaPrimary}
                  <IconArrow size={18} className="arrow" />
                </a>
              </Magnetic>
              <Magnetic>
                <a
                  href="#services"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo("#services");
                  }}
                  className="btn btn-ghost sweep max-lg:!h-12 max-lg:!px-5 max-lg:!text-[14px] max-[380px]:!h-11 max-[380px]:!px-4 max-[380px]:!text-[13px]"
                >
                  {hero.ctaSecondary}
                </a>
              </Magnetic>
            </div>
          </div>
        </div>

        {/* right rail */}
        <div data-hero-in className="pointer-events-none absolute right-[var(--pad-x)] top-[40%] hidden flex-col items-end gap-3 text-right opacity-0 lg:flex">
          <span className="t-label text-[9px]">Digital products · AI · Automation</span>
          <span className="t-label text-[9px] text-fg-3">Est. 2026 — Worldwide</span>
        </div>

        {/* giant wordmark across the foot of the frame */}
        <div
          data-hero-in
          className="pointer-events-none absolute inset-x-0 top-[54%] px-[var(--pad-x)] opacity-0 max-lg:[@media(max-height:640px)]:top-[48%] lg:bottom-[5vh] lg:top-auto"
        >
          <Wordmark className="mx-auto block h-auto w-[82%] max-w-[1296px] lg:w-full" />
        </div>

        <button
          type="button"
          data-hero-in
          onClick={() => scrollTo("#manifesto")}
          className="absolute bottom-[calc(6vh+min(9vw,150px)+28px)] right-[var(--pad-x)] hidden flex-col items-center gap-3 opacity-0 lg:flex"
          aria-label="Scroll — прокрутить вниз"
          data-cursor="Scroll"
        >
          <span className="t-label text-[9px]">Scroll</span>
          <span className="relative block h-12 w-px overflow-hidden bg-white/10">
            <span className="absolute left-1/2 top-0 h-2 w-[3px] -translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(232,240,255,0.9)] [animation:scroll-dot_2.2s_cubic-bezier(0.65,0,0.35,1)_infinite]" />
          </span>
        </button>
      </div>
      <style>{`@keyframes scroll-dot{0%{transform:translate(-50%,-10px);opacity:0}20%{opacity:1}80%{opacity:1}100%{transform:translate(-50%,50px);opacity:0}}`}</style>
    </section>
  );
}
