import { useEffect, useRef } from "react";

type Ctx = CanvasRenderingContext2D;
type Dot = { x: number; y: number; t: number };
type State = { x: number; y: number; on: boolean; click: boolean; now: number; trail: Dot[] };
type Frame = (ctx: Ctx, s: State) => void;

const TAU = Math.PI * 2;
const dot = (ctx: Ctx, x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const since = (s: State, ms: number) => s.trail.filter((d) => s.now - d.t < ms);

// A head of light with a tapering tail.
const comet = (): Frame => (ctx, s) => {
  const t = since(s, 260);
  ctx.lineCap = "round";
  for (let i = 1; i < t.length; i++) {
    const life = 1 - (s.now - t[i].t) / 260;
    ctx.strokeStyle = `rgba(190,220,255,${life * 0.8})`;
    ctx.lineWidth = life * 7;
    ctx.beginPath(); ctx.moveTo(t[i - 1].x, t[i - 1].y); ctx.lineTo(t[i].x, t[i].y); ctx.stroke();
  }
  ctx.fillStyle = "#fff";
  dot(ctx, s.x, s.y, 3.5);
};

// Three silk threads that lag behind each other.
const ribbon = (): Frame => {
  const lines = [0.34, 0.24, 0.16].map((ease, i) => ({ ease, hue: 205 + i * 45, pts: [] as { x: number; y: number }[] }));
  return (ctx, s) => {
    for (const l of lines) {
      const head = l.pts[l.pts.length - 1] || { x: s.x, y: s.y };
      l.pts.push({ x: head.x + (s.x - head.x) * l.ease, y: head.y + (s.y - head.y) * l.ease });
      if (l.pts.length > 22) l.pts.shift();
      ctx.lineWidth = 1.6;
      for (let i = 1; i < l.pts.length; i++) {
        ctx.strokeStyle = `hsla(${l.hue},95%,75%,${i / l.pts.length})`;
        ctx.beginPath(); ctx.moveTo(l.pts[i - 1].x, l.pts[i - 1].y); ctx.lineTo(l.pts[i].x, l.pts[i].y); ctx.stroke();
      }
    }
  };
};

// Two small moons circling the pointer; a click flings them wide.
const orbit = (): Frame => {
  let wide = 0;
  return (ctx, s) => {
    wide = s.click ? 1 : wide * 0.92;
    const a = s.now / 260, r = 15 + wide * 26;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 9; i++) {
        const b = a + k * Math.PI - i * 0.16;
        ctx.fillStyle = `rgba(${k ? "170,200,255" : "255,255,255"},${1 - i / 9})`;
        dot(ctx, s.x + Math.cos(b) * r, s.y + Math.sin(b) * r, 3 - i * 0.28);
      }
    }
  };
};

// A thin ring that glides after the pointer and snaps small on click.
const halo = (): Frame => {
  let hx = -100, hy = -100, size = 16;
  return (ctx, s) => {
    hx += (s.x - hx) * 0.18; hy += (s.y - hy) * 0.18;
    size = s.click ? 5 : size + (16 - size) * 0.12;
    ctx.strokeStyle = "rgba(255,255,255,.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(hx, hy, size, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#fff";
    dot(ctx, s.x, s.y, 2.5);
  };
};

// The recent path, wired into a little star map.
const web = (): Frame => (ctx, s) => {
  const t = since(s, 700).filter((_, i) => i % 3 === 0);
  ctx.lineWidth = 0.8;
  t.forEach((a, i) => {
    const life = 1 - (s.now - a.t) / 700;
    ctx.fillStyle = `rgba(255,255,255,${life})`;
    dot(ctx, a.x, a.y, 1.8);
    for (const b of t.slice(i + 1)) {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 70) continue;
      ctx.strokeStyle = `rgba(150,195,255,${life * (1 - d / 70)})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  });
};

// Characters that drop off the pointer as it moves.
const glyphs = (): Frame => {
  let drops: { x: number; y: number; c: string; life: number }[] = [];
  let lx = 0, ly = 0;
  return (ctx, s) => {
    if (s.on && Math.hypot(s.x - lx, s.y - ly) > 18) {
      lx = s.x; ly = s.y;
      drops.push({ x: s.x, y: s.y + 10, c: "01<>/{}*+#"[Math.floor(Math.random() * 10)], life: 1 });
    }
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "center";
    drops = drops.filter((d) => (d.life -= 0.022) > 0);
    for (const d of drops) {
      d.y += 0.9;
      ctx.fillStyle = `rgba(150,255,200,${d.life})`;
      ctx.fillText(d.c, d.x, d.y);
    }
  };
};

// Rings on water: small ones while moving, a big one on click.
const ripple = (): Frame => {
  let rings: { x: number; y: number; t: number; big: boolean }[] = [];
  let lx = 0, ly = 0;
  return (ctx, s) => {
    if (s.click) rings.push({ x: s.x, y: s.y, t: s.now, big: true });
    if (s.on && Math.hypot(s.x - lx, s.y - ly) > 46) { lx = s.x; ly = s.y; rings.push({ x: s.x, y: s.y, t: s.now, big: false }); }
    rings = rings.filter((r) => s.now - r.t < 700);
    for (const r of rings) {
      const k = (s.now - r.t) / 700;
      ctx.strokeStyle = `rgba(200,225,255,${(1 - k) * 0.8})`;
      ctx.lineWidth = r.big ? 2 : 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, k * (r.big ? 70 : 24), 0, TAU); ctx.stroke();
    }
  };
};

export const CURSORS: Record<string, () => Frame> = { comet, ribbon, orbit, halo, web, glyphs, ripple };

// A pointer that moves by itself, for the picker previews.
export const demoPoint = (w: number, h: number, now: number) => ({ x: w * (0.5 + 0.36 * Math.cos(now / 420)), y: h * (0.5 + 0.28 * Math.sin(now / 210)) });

export default function CursorExtra({ type, Bounded, demo }: { type: string; Bounded?: boolean; demo?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d"), make = CURSORS[type];
    if (!c || !ctx || !make) return;
    const size = () => {
      const r = Bounded && c.parentElement ? c.parentElement.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
      c.width = Math.round(r.width); c.height = Math.round(r.height);
    };
    size();
    const s: State = { x: -999, y: -999, on: false, click: false, now: 0, trail: [] };
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      s.x = e.clientX - r.left; s.y = e.clientY - r.top;
      s.on = s.x >= 0 && s.y >= 0 && s.x <= r.width && s.y <= r.height;
      s.trail.push({ x: s.x, y: s.y, t: performance.now() });
      if (s.trail.length > 90) s.trail.shift();
    };
    const press = (e: PointerEvent) => { move(e); s.click = true; };
    const lift = (e: PointerEvent) => { if (e.pointerType === "touch") s.on = false; };
    if (!demo) {
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerdown", press, { passive: true });
      window.addEventListener("pointerup", lift, { passive: true });
      window.addEventListener("pointercancel", lift, { passive: true });
    }
    let clicked = 0;
    window.addEventListener("resize", size);
    const frame = make();
    let raf = 0;
    const loop = (now: number) => {
      s.now = now;
      if (demo) {
        Object.assign(s, demoPoint(c.width, c.height, now), { on: true });
        s.trail.push({ x: s.x, y: s.y, t: now });
        if (s.trail.length > 90) s.trail.shift();
        if (now - clicked > 1600) { clicked = now; s.click = true; }
      }
      ctx.clearRect(0, 0, c.width, c.height);
      if (s.on) frame(ctx, s);
      s.click = false;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
      window.removeEventListener("resize", size);
    };
  }, [type, Bounded, demo]);
  return <canvas ref={ref} className={Bounded ? "absolute inset-0 h-full w-full pointer-events-none z-[2]" : "fixed inset-0 pointer-events-none z-[9999]"} />;
}
