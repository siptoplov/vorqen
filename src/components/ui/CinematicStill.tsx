"use client";

/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { STILL_PLACEHOLDER } from "@/lib/placeholders";

export type Glint = "sweep" | "flow" | "pulse";

/**
 * A full-resolution still brought to life without losing a pixel of it.
 * The light only ever touches the image's own highlights
 * (/media/fx/<name>.webp: the water, the V of light, chrome edges), and every
 * effect is a plain image layer moved or faded on the compositor — no
 * animated masks, no repaints:
 *
 * - pulse: the highlights breathing (opacity)
 * - flow:  three baked phases of glints along the river, cross-faded in a
 *          loop so the light reads as running downstream (scripts/mkfx.py)
 * - sweep: a soft band of light crossing the chrome; the band slides one way
 *          while the highlights inside it slide back, so they stay in place
 *
 * Every layer uses the same cover fit and focal point as the photo, so the
 * light stays pinned to its features at any viewport size. `fxTop` clips the
 * effect layers to the part of the frame that has highlights (the river
 * below the horizon), so the compositor never draws the empty sky, and
 * `fxLeftLg` does the same sideways on wide screens. Effects
 * pause while the image is off screen.
 */
export function CinematicStill({
  name,
  focus = [0.5, 0.5],
  glints = [],
  priority = false,
  // cover-fit 16:9: on anything taller than 16:9 the photo is as wide as
  // 16/9 of the height, so ask for that much, not the (narrower) viewport,
  // or phones get a small file stretched up and blurred
  sizes = "(max-aspect-ratio: 16/9) 178vh, 100vw",
  fxTop = 0,
  flowSeconds = 1.2,
  fxLeftLg = 0,
  children,
}: {
  name: string;
  focus?: [number, number];
  glints?: Glint[];
  priority?: boolean;
  sizes?: string;
  /** fraction of the height above which there is nothing to light */
  fxTop?: number;
  /** one glint period per this many seconds: shorter falls faster */
  flowSeconds?: number;
  /** on wide screens, fraction of the width left of which there is nothing to light */
  fxLeftLg?: number;
  /** extra layers (e.g. the pouring water), shown once the photo is in */
  children?: React.ReactNode;
}) {
  const fx = useRef<HTMLDivElement>(null);
  const pos = `${focus[0] * 100}% ${focus[1] * 100}%`;
  // the light only joins once the photo itself is there: on a slow line a
  // blurred preview shows first, never glints floating over black
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = fx.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => el.classList.toggle("fx-on", e.some((x) => x.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, [loaded]);

  const layer = (src: string, className = "") => (
    <img src={src} alt="" draggable={false} decoding="async" className={`absolute inset-0 h-full w-full object-cover ${className}`} style={{ objectPosition: pos }} />
  );

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      <Image
        src={`/media/${name}-hd.jpg`}
        alt=""
        fill
        priority={priority}
        // below the first screen the browser fetches each still as it comes near, not all at once
        loading={priority ? undefined : "lazy"}
        sizes={sizes}
        quality={priority ? 85 : 80}
        // the first screen goes first; the rest queue up behind it
        fetchPriority={priority ? "high" : "low"}
        placeholder={STILL_PLACEHOLDER[name] ? "blur" : "empty"}
        blurDataURL={STILL_PLACEHOLDER[name]}
        onLoad={() => setLoaded(true)}
        className="object-cover"
        style={{ objectPosition: pos }}
      />
      {loaded && children}
      {loaded && glints.length > 0 && (
        <div
          ref={fx}
          className="still-fx fx-clip absolute bottom-0 right-0 overflow-hidden"
          style={{ top: `${fxTop * 100}%`, ["--fxl-lg" as string]: fxLeftLg }}
        >
          {/* back to the full frame inside the clip, so the fit matches the photo */}
          <div className="fx-frame absolute" style={{ top: `${(-fxTop / (1 - fxTop)) * 100}%`, height: `${100 / (1 - fxTop)}%` }}>
            {glints.includes("pulse") && layer(`/media/fx/${name}.webp`, "fx-pulse")}
            {glints.includes("flow") && (
              <div className="absolute inset-0">
                {[0, 1, 2].map((k) => (
                  <div key={k} className="fx-flow absolute inset-0" style={{ animationDuration: `${flowSeconds}s`, animationDelay: `${(-((3 - k) % 3) * flowSeconds) / 3}s` }}>
                    {layer(`/media/fx/${name}-flow-${k}.webp`)}
                  </div>
                ))}
              </div>
            )}
            {glints.includes("sweep") && (
              <div className="fx-band absolute inset-y-0 left-0 w-[34%] overflow-hidden">
                <div className="fx-band-inner absolute inset-y-0 left-0 w-[294.12%]">{layer(`/media/fx/${name}.webp`)}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
