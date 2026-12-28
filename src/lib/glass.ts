import type { CSSProperties } from "react";

// Stored as "blur,tint,shine,bend". Empty means the panel is not glass.
export type Glass = { blur: number; tint: number; shine: number; bend: number };
export const GLASS_DEFAULT: Glass = { blur: 10, tint: 8, shine: 80, bend: 0 };

export function parseGlass(v?: string | null): Glass | null {
  const m = /^(\d{1,3}),(\d{1,3}),(\d{1,3})(?:,(\d{1,3}))?$/.exec(v || "");
  if (!m) return null;
  return { blur: Math.min(40, +m[1]), tint: Math.min(60, +m[2]), shine: Math.min(100, +m[3]), bend: Math.min(100, +(m[4] || 0)) };
}
export const writeGlass = (g: Glass) => `${g.blur},${g.tint},${g.shine},${g.bend}`;

// Extra styles for the panel; goes with the "panel-glass" class. The tint takes the panel colour.
export function glassStyle(g: Glass, accent?: string | null): CSSProperties {
  const c = accent || "#ffffff";
  const rgb = c.startsWith("#")
    ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
    : (c.match(/[\d.]+/g) || ["255", "255", "255"]).slice(0, 3);
  return { backgroundColor: `rgba(${rgb.join(",")},${g.tint / 100})`, "--gb": `${g.blur}px`, "--gs": g.shine / 100 } as CSSProperties;
}
