import { useEffect, useRef } from "react";

// The Logo.tsx S, stacked into a solid block of glass that draws itself and turns with the pointer.
const S = "M18 6H8l-2 2v3l2 2h8l2 2v3l-2 2H6";
const DEPTH = 14;
const line = { d: S, pathLength: 1, strokeLinecap: "square" as const, strokeLinejoin: "miter" as const, fill: "none" };

export default function HeroS() {
  const stage = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // no point animating once it has scrolled away
    const seen = new IntersectionObserver(([e]) => root.current?.classList.toggle("sl-paused", !e.isIntersecting));
    if (root.current) seen.observe(root.current);
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
        if (stage.current) stage.current.style.transform = `rotateX(${8 - y * 24}deg) rotateY(${-20 + x * 44}deg)`;
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, []);
  return (
    <div ref={root} className="sl-hs" aria-hidden="true">
      <div className="sl-hs-float">
        <div ref={stage} className="sl-hs-stage">
          {Array.from({ length: DEPTH }, (_, i) => (
            <svg key={i} viewBox="2 2 20 20" style={{ transform: `translateZ(${(i - DEPTH) * 3.5}px)` }}>
              <path {...line} className="sl-hs-draw" stroke={`hsl(222 72% ${9 + i * 1.6}%)`} strokeWidth="3.2" />
            </svg>
          ))}
          <svg viewBox="2 2 20 20">
            <defs>
              <linearGradient id="sl-hs-face" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="20" y2="21">
                <stop offset="0" stopColor="#93c5fd" /><stop offset=".45" stopColor="#2563eb" /><stop offset="1" stopColor="#1e3a8a" />
              </linearGradient>
            </defs>
            <path {...line} className="sl-hs-draw" stroke="url(#sl-hs-face)" strokeWidth="3.2" />
            <path {...line} className="sl-hs-draw" stroke="#dbeafe" strokeOpacity=".35" strokeWidth=".12" />
            <path {...line} className="sl-hs-light" stroke="#fff" strokeWidth=".32" />
          </svg>
        </div>
      </div>
    </div>
  );
}
