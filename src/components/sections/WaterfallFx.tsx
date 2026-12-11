"use client";

import { useEffect, useRef, useState } from "react";

/** waterfall-hd.jpg, and the strips cut from it by scripts/mkfx.py (falls()) */
const FRAME = { w: 2000, h: 1125 };
const FALLS = [
  { name: "main", x0: 1466, y0: 350, x1: 1586, y1: 716, speeds: [1.1, 1.7] },
  { name: "low", x0: 1410, y0: 694, x1: 1538, y1: 806, speeds: [0.75, 1.15] },
];

type Box = { left: number; top: number; width: number; height: number };

/**
 * The water actually pouring. Each fall is a strip cut from the photo and
 * made to loop vertically; two copies slide down over the fall at different
 * speeds, under a fixed mask of where the water is, so the rock around it
 * never moves. Placed with the same cover fit and focal point as the photo.
 * Transforms only, on the compositor; paused off screen.
 */
export function WaterfallFx({ focus }: { focus: [number, number] }) {
  const root = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      const s = Math.max(W / FRAME.w, H / FRAME.h);
      const ox = (W - FRAME.w * s) * focus[0];
      const oy = (H - FRAME.h * s) * focus[1];
      setBoxes(FALLS.map((f) => ({ left: ox + f.x0 * s, top: oy + f.y0 * s, width: (f.x1 - f.x0) * s, height: (f.y1 - f.y0) * s })));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const io = new IntersectionObserver((e) => el.classList.toggle("falls-on", e.some((x) => x.isIntersecting)));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [focus]);

  return (
    <div ref={root} aria-hidden className="pointer-events-none absolute inset-0">
      {boxes.map((b, i) => {
        const f = FALLS[i]!;
        const mask = `url(/media/fx/fall-${f.name}-mask.png)`;
        return (
          <div
            key={f.name}
            className="absolute overflow-hidden"
            style={{ ...b, WebkitMaskImage: mask, maskImage: mask, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}
          >
            {f.speeds.map((sec, k) => (
              <div
                key={k}
                className="fall-strip absolute inset-x-0 top-0 h-[200%]"
                style={{
                  backgroundImage: `url(/media/fx/fall-${f.name}.webp)`,
                  backgroundSize: "100% 50%",
                  backgroundRepeat: "repeat-y",
                  animationDuration: `${sec}s`,
                  animationDelay: `${-k * 0.37}s`,
                  opacity: k ? 0.55 : 0.95,
                }}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}
