"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/device";

export type VideoSource = { src: string; type: string; media?: string };
/** An ellipse of the frame, as fractions of its width/height (centre, radii). */
export type FreezeRegion = { x: number; y: number; rx: number; ry: number };

/**
 * A seamless video loop laid over a CinematicStill with the same cover fit
 * and focal point. The loop starts and ends on the still itself, so the photo
 * underneath is its poster and fallback and the fade-in is invisible. Nothing
 * downloads until the section nears the screen (preload="none" until the
 * first play()); it plays only while on screen. Reduced motion and data saver
 * keep the still.
 *
 * `freeze` holds parts of the frame still: the video's own first frame is
 * painted over them with a feathered edge, so a generated artefact there
 * never shows and the seam is invisible.
 */
export function LoopVideo({ sources, focus, freeze = [] }: { sources: VideoSource[]; focus: [number, number]; freeze?: FreezeRegion[] }) {
  const video = useRef<HTMLVideoElement>(null);
  const patch = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!v || prefersReducedMotion() || saveData) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) v.play().catch(() => {});
        else v.pause();
      },
      { rootMargin: "25% 0px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  // once the first frame is decoded, keep the frozen regions of it
  const paintFreeze = () => {
    const v = video.current;
    const c = patch.current;
    if (!v || !c || !freeze.length || c.dataset.painted) return;
    const w = v.videoWidth;
    const h = v.videoHeight;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const mask = document.createElement("canvas");
    mask.width = w;
    mask.height = h;
    const m = mask.getContext("2d");
    if (!ctx || !m) return;
    // soft ellipses: solid at the centre, feathered over the outer quarter
    for (const r of freeze) {
      m.setTransform(r.rx * w, 0, 0, r.ry * h, r.x * w, r.y * h);
      const g = m.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, "#000");
      g.addColorStop(0.76, "#000");
      g.addColorStop(1, "rgba(0,0,0,0)");
      m.fillStyle = g;
      m.fillRect(-1, -1, 2, 2);
    }
    ctx.drawImage(v, 0, 0, w, h);
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(mask, 0, 0);
    c.dataset.painted = "1";
  };

  const fit = `${focus[0] * 100}% ${focus[1] * 100}%`;
  const layer = "pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-1000";

  return (
    <>
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-hidden
        tabIndex={-1}
        onLoadedData={paintFreeze}
        onPlaying={() => setPlaying(true)}
        className={layer}
        style={{ objectPosition: fit, opacity: playing ? 1 : 0 }}
      >
        {sources.map((s) => (
          <source key={s.src} src={s.src} type={s.type} media={s.media} />
        ))}
      </video>
      {freeze.length > 0 && <canvas ref={patch} aria-hidden className={layer} style={{ objectPosition: fit, opacity: playing ? 1 : 0 }} />}
    </>
  );
}
