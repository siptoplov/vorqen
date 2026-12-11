"""Bake the cheap light-effect layers from the highlight masks.

The site never animates a CSS mask (a masked layer is re-composited as an
off-screen surface every frame). Instead the moving light is baked here:

- fx/<name>-flow-{0,1,2}.webp: the water highlights multiplied by soft
  glint bands, each phase shifted a third of a period downstream. Cross-
  fading the three in a loop reads as light running along the river, using
  nothing but opacity on the compositor.
- rays.webp: the dawn rays behind the rising emblem, with the radial falloff
  baked in, so the scene only rotates and fades a plain image.

Usage: python3 scripts/mkfx.py
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "public" / "media"
FLOW = {
    # name: (period in mask px, tilt in degrees from horizontal bands)
    "mountain-v": (34, 4),
    "valley": (38, 4),
    "waterfall": (22, 0),
}

# waterfall-hd.jpg (from the client, 2000x1125): its highlight mask is built
# here from the photo itself, inside the regions that hold water, as
# (x0, y0, x1, y1, luminance floor) in source pixels
WATERFALL = [
    (1470, 360, 1580, 710, 0.42),  # the main fall
    (1410, 690, 1530, 850, 0.45),  # the lower cascades
    (1755, 470, 1800, 570, 0.40),  # the thin fall on the right cliff
    (1080, 830, 1680, 1070, 0.30),  # the light on the pool
]


def waterfall_mask() -> None:
    src = Image.open(ROOT / "waterfall-hd.jpg").convert("L")
    w, h = src.size
    lum = np.asarray(src).astype(np.float32) / 255.0
    a = np.zeros_like(lum)
    for x0, y0, x1, y1, floor in WATERFALL:
        reg = lum[y0:y1, x0:x1]
        v = np.clip((reg - floor) / (1 - floor), 0, 1) ** 1.3
        # feather the region edges so no box ever shows
        fy = np.minimum(np.arange(y1 - y0), np.arange(y1 - y0)[::-1]) / 18.0
        fx = np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1]) / 18.0
        feather = np.clip(np.minimum.outer(fy, fx), 0, 1)
        a[y0:y1, x0:x1] = np.maximum(a[y0:y1, x0:x1], v * feather)
    out = Image.fromarray((a * 255).astype(np.uint8), "L").resize((w // 2, h // 2), Image.LANCZOS)
    rgba = np.zeros((h // 2, w // 2, 4), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = np.asarray(out)
    Image.fromarray(rgba, "RGBA").save(ROOT / "fx" / "waterfall.webp", "WEBP", quality=85, method=6)


# the falling water itself: a loop of clean falling water, taken from the
# upper main fall (no rock in it), slides down over each fall (WaterfallFx.tsx)
# under a fixed mask of where the water is. Regions are (x0, y0, x1, y1).
WATER_SRC = (1488, 380, 1568, 600)
FALLS = {
    "main": (1466, 350, 1586, 716),
    "low": (1410, 694, 1538, 806),
}


def falls() -> None:
    src = Image.open(ROOT / "waterfall-hd.jpg").convert("RGB")
    rgb = np.asarray(src).astype(np.float32)
    lum = rgb.mean(axis=2) / 255.0
    sx0, sy0, sx1, sy1 = WATER_SRC
    water = Image.fromarray(rgb[sy0:sy1, sx0:sx1].astype(np.uint8), "RGB")
    for name, (x0, y0, x1, y1) in FALLS.items():
        w, h = x1 - x0, y1 - y0
        o = h // 5
        tex = np.asarray(water.resize((w, h + o), Image.LANCZOS)).astype(np.float32)
        # cross-fade the extra rows into the top, so the strip tiles
        loop = tex[:h].copy()
        t = (np.arange(o) / o)[:, None, None]
        loop[:o] = tex[:o] * t + tex[h : h + o] * (1 - t)
        # a touch brighter than the still under it, so the moving water reads
        loop = (loop - 128) * 1.12 + 128 + 14
        Image.fromarray(loop.clip(0, 255).astype(np.uint8), "RGB").save(ROOT / "fx" / f"fall-{name}.webp", "WEBP", quality=90, method=6)
        # where the water is (bright), feathered softly on every side
        m = np.clip((lum[y0:y1, x0:x1] - 0.32) / 0.38, 0, 1)
        fy = np.clip(np.minimum(np.arange(h), np.arange(h)[::-1]) / (h * 0.18), 0, 1)
        fx = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / (w * 0.2), 0, 1)
        m = m * np.minimum.outer(fy, fx) ** 1.5
        # CSS masks read alpha, so white with the mask in the alpha channel
        rgba = np.zeros(m.shape + (4,), np.uint8)
        rgba[..., :3] = 255
        rgba[..., 3] = (m * 255).astype(np.uint8)
        Image.fromarray(rgba, "RGBA").save(ROOT / "fx" / f"fall-{name}-mask.png", optimize=True)


def flow(name: str, period: float, tilt: float) -> None:
    src = Image.open(ROOT / "fx" / f"{name}.webp").convert("RGBA")
    a = np.asarray(src).astype(np.float32)[..., 3] / 255.0
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    t = np.deg2rad(tilt)
    u = y * np.cos(t) + x * np.sin(t)
    for k in range(3):
        phase = 2 * np.pi * (u / period - k / 3)
        band = 0.5 + 0.5 * np.cos(phase)  # raised cosine: blends into motion
        band = band**2.2  # tighter glints, still soft enough to interpolate
        out = np.clip(a * (0.08 + 0.92 * band) * 1.15, 0, 1)
        rgba = np.zeros((h, w, 4), np.uint8)
        rgba[..., :3] = 255
        rgba[..., 3] = (out * 255).round().astype(np.uint8)
        Image.fromarray(rgba, "RGBA").save(ROOT / "fx" / f"{name}-flow-{k}.webp", "WEBP", quality=82, method=6)


def rays(size: int = 1024) -> None:
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    c = (size - 1) / 2
    dx, dy = x - c, y - c
    r = np.hypot(dx, dy) / c
    ang = (np.degrees(np.arctan2(dx, -dy)) + 360) % 9  # one ray every 9°
    ray = np.clip(1 - np.abs(ang - 0.75) / 0.9, 0, 1)  # ~1.5° wide, soft edge
    falloff = np.interp(r, [0, 0.08, 0.35, 0.7, 1], [1, 1, 0.5, 0, 0])
    alpha = ray * falloff * 0.5
    rgba = np.zeros((size, size, 4), np.uint8)
    rgba[..., 0], rgba[..., 1], rgba[..., 2] = 232, 240, 255
    rgba[..., 3] = (np.clip(alpha, 0, 1) * 255).round().astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(ROOT / "rays.webp", "WEBP", quality=80, method=6)


if __name__ == "__main__":
    waterfall_mask()
    falls()
    for n, (p, tl) in FLOW.items():
        flow(n, p, tl)
    rays()
    print("done")
