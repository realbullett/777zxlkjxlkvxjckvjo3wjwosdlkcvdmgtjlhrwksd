import { useEffect, useRef, useState } from "react";
import { avatarFallback } from "../lib/img";

interface Entry {
  username: string;
  alias?: string;
  description?: string;
  avatar_url?: string | null;
  bg?: string | null;
  clip?: string | null;
}

// A ring of real pages: it turns slowly, you can throw it, and the front one is yours to open.
const Ring = ({ rows }: { rows: Entry[] }) => {
  const stage = useRef<HTMLDivElement>(null);
  const turn = useRef({ angle: 0, speed: 0, x: 0, moved: 0, held: false, over: false });
  // small member lists are repeated so the ring stays closed
  const cards = Array.from({ length: Math.max(rows.length, 12) }, (_, i) => ({ E: rows[i % rows.length], copy: i >= rows.length }));
  const step = 360 / cards.length;

  useEffect(() => {
    const el = stage.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = () => {
      const t = turn.current;
      if (!t.held) {
        t.angle += t.speed;
        t.speed += ((still || t.over ? 0 : 0.06) - t.speed) * 0.04;
      }
      const items = el.children as unknown as HTMLElement[];
      const w = items[0].offsetWidth;
      const r = (w / 2 + 14) / Math.tan(Math.PI / cards.length);
      for (let i = 0; i < items.length; i++) {
        const a = i * step + t.angle;
        const front = Math.cos((a * Math.PI) / 180);
        items[i].style.transform = `translateZ(${-r}px) rotateY(${a}deg) translateZ(${r}px)`;
        items[i].style.opacity = String(Math.max(0, front) ** 1.4);
        items[i].style.pointerEvents = front > 0.6 ? "" : "none";
        items[i].style.zIndex = String(Math.round(front * 100) + 100);
      }
      raf = requestAnimationFrame(draw);
    };
    const seen = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(draw);
    });
    seen.observe(el);
    return () => { seen.disconnect(); cancelAnimationFrame(raf); };
  }, [cards.length, step]);

  const end = () => { turn.current.held = false; };
  return (
    <div
      ref={stage}
      className="relative mx-auto h-[380px] w-full cursor-grab touch-pan-y select-none [perspective:1500px] active:cursor-grabbing sm:h-[460px]"
      onPointerDown={(e) => Object.assign(turn.current, { held: true, x: e.clientX, moved: 0, speed: 0 })}
      onPointerMove={(e) => {
        const t = turn.current;
        if (!t.held) return;
        const dx = e.clientX - t.x;
        t.x = e.clientX;
        t.moved += Math.abs(dx);
        t.angle += dx * 0.22;
        t.speed = dx * 0.22;
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerEnter={() => { turn.current.over = true; }}
      onPointerLeave={() => { turn.current.over = false; end(); }}
      onClickCapture={(e) => { if (turn.current.moved > 6) e.preventDefault(); }}
    >
      {cards.map(({ E, copy }, i) => (
        <a
          key={i}
          href={`/${E.username}`}
          target="_blank"
          rel="noreferrer"
          draggable={false}
          tabIndex={copy ? -1 : undefined}
          aria-hidden={copy || undefined}
          onFocus={() => Object.assign(turn.current, { angle: -i * step, speed: 0, over: true })}
          onBlur={() => { turn.current.over = false; }}
          className="absolute left-1/2 top-0 -ml-[105px] flex h-[320px] w-[210px] flex-col justify-end overflow-hidden rounded-[28px] border border-white/20 bg-[linear-gradient(160deg,#16213d,#080c17)] p-5 text-left sm:-ml-[135px] sm:h-[400px] sm:w-[270px] [-webkit-box-reflect:below_6px_linear-gradient(transparent_72%,rgba(255,255,255,.18))]"
        >
          {/* a video background shows as one still frame (#t), so the ring never streams 16 videos */}
          {E.clip && <video src={`${E.clip}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} aria-hidden onError={(e) => { e.currentTarget.style.display = "none"; }} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />}
          {!E.clip && E.bg && <img src={String(E.bg)} alt="" loading="lazy" draggable={false} onError={(e) => { e.currentTarget.style.display = "none"; }} className="absolute inset-0 h-full w-full object-cover" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
          <span className="relative">
            <span className="mb-3 grid h-14 w-14 place-items-center overflow-hidden rounded-full border border-white/40 bg-blue-600 text-lg font-semibold">
              {E.avatar_url ? <img src={String(E.avatar_url)} alt="" loading="lazy" draggable={false} onError={avatarFallback} className="h-full w-full object-cover" /> : (E.alias || E.username)[0].toUpperCase()}
            </span>
            <span className="block truncate font-display text-2xl text-white">{E.alias || E.username}</span>
            <span className="block truncate font-mono text-xs text-white/70">sire.lol/{E.username}</span>
          </span>
        </a>
      ))}
    </div>
  );
};

export const Showcase = () => {
  const [rows, setRows] = useState<Entry[]>([]);
  useEffect(() => {
    fetch(`/api/leaderboard?period=all`)
      .then(async (R) => {
        const J = await R.json().catch(() => null);
        const Top = ((J?.entries || []) as Entry[]).slice(0, 30);
        const Art = (E: Entry) => !!(E.bg || E.clip);
        setRows([...Top.filter(Art), ...Top.filter((E) => !Art(E))].slice(0, 16));
      })
      .catch(() => {});
  }, []);

  if (!rows.length) return null;

  return (
    <section className="relative overflow-hidden py-16 sm:py-24">
      <h2 className="px-6 text-center font-display text-3xl font-normal tracking-[-0.025em] text-white sm:text-5xl">Spin through real pages</h2>
      <p className="mb-12 mt-3 px-6 text-center text-sm text-[var(--sl-text-2)]">Drag to turn. Open the one in front.</p>
      <Ring rows={rows} />
    </section>
  );
};
