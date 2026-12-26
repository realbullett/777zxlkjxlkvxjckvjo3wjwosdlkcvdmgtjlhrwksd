import { useEffect, useRef } from "react";
import { accentColor } from "./BackgroundEffect";

type Ctx = CanvasRenderingContext2D;
type Pointer = { x: number; y: number; down: boolean };
type Frame = (ctx: Ctx, w: number, h: number, p: Pointer) => void;

// Shared canvas plumbing: sizing, the pointer in canvas coordinates, one frame loop, cleanup.
function Canvas({ setup }: { setup: (color: (a: number) => string, w: number, h: number) => Frame }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx || !c.parentElement) return;
    const size = () => { c.width = c.parentElement!.clientWidth; c.height = c.parentElement!.clientHeight; };
    size();
    const p: Pointer = { x: -999, y: -999, down: false };
    const at = (e: PointerEvent, down: boolean) => {
      const r = c.getBoundingClientRect();
      p.x = e.clientX - r.left; p.y = e.clientY - r.top; p.down ||= down;
    };
    const move = (e: PointerEvent) => at(e, false);
    const press = (e: PointerEvent) => at(e, true);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    const frame = setup((a) => accentColor(a, c), c.width, c.height);
    let raf = 0;
    const loop = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      frame(ctx, c.width, c.height, p);
      p.down = false;
      raf = requestAnimationFrame(loop);
    };
    loop();
    const ro = new ResizeObserver(size);
    ro.observe(c.parentElement);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
    };
  }, [setup]);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none z-[1]" />;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

// Drifting points that wire themselves together, and to your cursor.
const constellation = (color: (a: number) => string, w: number, h: number): Frame => {
  const dots = Array.from({ length: w < 640 ? 38 : 80 }, () => ({ x: rand(0, w), y: rand(0, h), vx: rand(-0.25, 0.25), vy: rand(-0.25, 0.25) }));
  const line = color(1), dot = color(0.9);
  return (ctx, W, H, p) => {
    ctx.lineWidth = 1;
    ctx.strokeStyle = line;
    ctx.fillStyle = dot;
    dots.forEach((a, i) => {
      a.x = (a.x + a.vx + W) % W; a.y = (a.y + a.vy + H) % H;
      ctx.globalAlpha = 1;
      ctx.fillRect(a.x - 1, a.y - 1, 2.5, 2.5);
      for (const b of [...dots.slice(i + 1), p]) {
        const d = Math.hypot(a.x - b.x, a.y - b.y), reach = b === p ? 170 : 115;
        if (d > reach) continue;
        ctx.globalAlpha = (1 - d / reach) * (b === p ? 0.8 : 0.35);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  };
};

// Warm lights that wander and gather loosely around the cursor.
const fireflies = (_: unknown, w: number, h: number): Frame => {
  const glow = document.createElement("canvas");
  glow.width = glow.height = 32;
  const g = glow.getContext("2d")!;
  const fill = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  fill.addColorStop(0, "rgba(255,246,190,1)");
  fill.addColorStop(0.25, "rgba(220,255,120,.55)");
  fill.addColorStop(1, "rgba(180,255,80,0)");
  g.fillStyle = fill;
  g.fillRect(0, 0, 32, 32);
  const flies = Array.from({ length: w < 640 ? 22 : 45 }, () => ({ x: rand(0, w), y: rand(0, h), a: rand(0, 6.3), s: rand(0.2, 0.7), r: rand(10, 24), t: rand(0, 6.3) }));
  return (ctx, W, H, p) => {
    for (const f of flies) {
      f.a += rand(-0.15, 0.15); f.t += 0.03;
      const near = Math.hypot(p.x - f.x, p.y - f.y) < 220 ? 0.006 : 0;
      f.x = (f.x + Math.cos(f.a) * f.s + (p.x - f.x) * near + W) % W;
      f.y = (f.y + Math.sin(f.a) * f.s + (p.y - f.y) * near + H) % H;
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(f.t));
      ctx.drawImage(glow, f.x - f.r / 2, f.y - f.r / 2, f.r, f.r);
    }
    ctx.globalAlpha = 1;
  };
};

// Flying through stars; scrolling hits warp speed.
const warp = (color: (a: number) => string, w: number): Frame => {
  const stars = Array.from({ length: w < 640 ? 110 : 220 }, () => ({ a: rand(0, 6.3), d: rand(0, 1), tint: Math.random() < 0.35 }));
  const tint = color(1);
  let last = window.scrollY, boost = 0;
  return (ctx, W, H) => {
    boost = Math.min(1, boost * 0.93 + Math.abs(window.scrollY - last) / 250);
    last = window.scrollY;
    const far = Math.hypot(W, H) / 2;
    ctx.lineCap = "round";
    for (const s of stars) {
      const speed = (0.002 + boost * 0.03) * (0.3 + s.d);
      const from = s.d * s.d * far;
      s.d += speed;
      if (s.d > 1) { s.d = 0.05; s.a = rand(0, 6.3); }
      const to = Math.max(from + 1, s.d * s.d * far + boost * s.d * 60);
      ctx.globalAlpha = Math.min(1, s.d * 1.6);
      ctx.strokeStyle = s.tint ? tint : "#fff";
      ctx.lineWidth = 0.6 + s.d * 1.6;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(s.a) * from, H / 2 + Math.sin(s.a) * from);
      ctx.lineTo(W / 2 + Math.cos(s.a) * to, H / 2 + Math.sin(s.a) * to);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
};

// Rings on water: a few on their own, one wherever you click or tap.
const ripples = (color: (a: number) => string): Frame => {
  let rings = [0.35, 0.2, 0.05].map((age) => ({ x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight * 0.8, age }));
  const stroke = color(1);
  return (ctx, W, H, p) => {
    if (p.down) rings.push({ x: p.x, y: p.y, age: 0 });
    if (Math.random() < 0.02) rings.push({ x: rand(0, W), y: rand(0, H), age: 0 });
    ctx.strokeStyle = stroke;
    rings = rings.filter((r) => (r.age += 0.008) < 1);
    for (const r of rings) {
      for (let i = 0; i < 3; i++) {
        const t = r.age - i * 0.09;
        if (t <= 0) continue;
        ctx.globalAlpha = (1 - r.age) * (0.6 - i * 0.15);
        ctx.lineWidth = 2 - i * 0.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, t * 190, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  };
};

export const ConstellationEffect = () => <Canvas setup={constellation} />;
export const FirefliesEffect = () => <Canvas setup={fireflies} />;
export const WarpEffect = () => <Canvas setup={warp} />;
export const RipplesEffect = () => <Canvas setup={ripples} />;
