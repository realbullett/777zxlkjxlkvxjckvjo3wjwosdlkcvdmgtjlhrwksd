import { useEffect, useId, useRef, useState } from "react";

// Bends what is behind a glass panel near its edges, like a lens. Sits inside the panel.
// Only Chromium accepts an SVG filter in backdrop-filter; elsewhere the panel stays frosted.
const CHROMIUM = typeof navigator !== "undefined" && /Chrome\//.test(navigator.userAgent);
const EDGE = 28;

// red says how far to shift sideways, green up or down; flat grey in the middle means no shift
function lensMap(w: number, h: number): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x"><stop offset="0" stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop offset="0" stop-color="#0f0"/><stop offset="1" stop-color="#000"/></linearGradient></defs><rect width="100%" height="100%" fill="#000"/><rect width="100%" height="100%" fill="url(#x)" style="mix-blend-mode:screen"/><rect width="100%" height="100%" fill="url(#y)" style="mix-blend-mode:screen"/><rect x="${EDGE}" y="${EDGE}" width="${Math.max(0, w - EDGE * 2)}" height="${Math.max(0, h - EDGE * 2)}" rx="${EDGE}" fill="rgb(128,128,0)" style="filter:blur(${EDGE / 2}px)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// The blur and colour boost live in the same filter: a separate blur() after url() draws boxes on the panel.
export default function LiquidLens({ bend, blur }: { bend: number; blur: number }) {
  const id = `lens${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const on = CHROMIUM && bend > 0;
  useEffect(() => {
    const panel = ref.current?.parentElement;
    if (!panel || !on) return;
    const watch = new ResizeObserver(() => setSize({ w: panel.offsetWidth, h: panel.offsetHeight }));
    watch.observe(panel);
    return () => watch.disconnect();
  }, [on]);
  useEffect(() => {
    const panel = ref.current?.parentElement;
    if (!panel || !on || !size.w) return;
    panel.style.setProperty("--lq", `url(#${id})`);
    return () => { panel.style.removeProperty("--lq"); };
  }, [on, id, size.w]);
  return (
    <svg ref={ref} aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
      {on && size.w > 0 && (
        <filter id={id} x="0" y="0" width={size.w} height={size.h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feImage href={lensMap(size.w, size.h)} x="0" y="0" width={size.w} height={size.h} result="map" />
          <feGaussianBlur in="SourceGraphic" stdDeviation={blur} edgeMode="duplicate" result="soft" />
          <feDisplacementMap in="soft" in2="map" scale={bend} xChannelSelector="R" yChannelSelector="G" />
          <feColorMatrix type="saturate" values="1.8" />
        </filter>
      )}
    </svg>
  );
}
