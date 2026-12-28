import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Gamepad2, Github, HardDrive, MessageCircle, Music } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui";
import Reveal from "./Reveal";
import GithubCard from "./GithubCard";
import RobloxCard from "./RobloxCard";
import { curve } from "./DashSidebar";

export const ClaimBar = ({ className = "" }: { className?: string }) => {
  const [username, setUsername] = useState("");
  const navigate = useNavigate();
  const id = useId();
  const claim = (e: FormEvent) => {
    e.preventDefault();
    if (username.trim()) navigate(`/auth?username=${encodeURIComponent(username.trim())}`);
  };
  return (
    <form onSubmit={claim} className={`sl-glass flex h-[60px] w-full max-w-md items-center gap-2 rounded-[20px] pl-4 pr-2 ${className}`}>
      <label htmlFor={id} className="shrink-0 text-base font-medium text-white">sire.lol/<span className="sr-only"> username</span></label>
      <input
        id={id}
        name="username"
        autoComplete="off"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="username"
        autoCapitalize="none"
        spellCheck={false}
        className="h-11 min-w-0 flex-1 rounded-lg bg-transparent px-1 text-base text-white placeholder:text-white/55"
      />
      <Button type="submit">Claim</Button>
    </form>
  );
};

const LIGHTS = [["Deep", "#1d4ed8"], ["Ice", "#38bdf8"], ["Dusk", "#6d5dfc"]] as const;
const FIELD = "h-11 w-full min-w-0 rounded-lg border border-white/12 bg-black/30 px-3 text-base text-white placeholder:text-white/45 focus:border-blue-400";
const clean = (v: string) => v.replace(/[^a-z0-9_.-]/gi, "").slice(0, 39);

// A handle is looked up when the visitor leaves the field or presses Enter, not on every key.
const Handle = ({ label, onSet }: { label: string; onSet: (v: string) => void }) => {
  const id = useId();
  const [value, setValue] = useState("");
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs text-white/70">{label} username</label>
      <input id={id} value={value} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="optional" className={FIELD}
        onChange={(e) => setValue(clean(e.target.value))}
        onBlur={() => onSet(value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onSet(value); } }} />
    </div>
  );
};

const Slot = ({ children }: { children: string }) => (
  <div className="grid min-h-[132px] place-items-center rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-white/50">{children}</div>
);

// Three profile demos fanned in 3D; tapping a back one swings it to the front.
// The videos are only fetched once on screen; reduced motion leaves them to the visitor.
const DEMOS = ["mobile1", "mobile2", "mobile3"];

const HeroVideos = () => {
  const box = useRef<HTMLDivElement>(null);
  const [front, setFront] = useState(0);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const el = box.current;
    if (!el || still) return;
    const seen = new IntersectionObserver(([e]) => {
      el.querySelectorAll("video").forEach((v) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
    }, { threshold: 0.25 });
    seen.observe(el);
    return () => seen.disconnect();
  }, [still]);
  return (
    <div ref={box} className="relative [--fan:26%] [perspective:1400px] sm:[--fan:36%]">
      <div className="mx-auto aspect-video w-[78%] sm:w-[66%]" />
      {DEMOS.map((name, i) => {
        // 0 is in front, 1 sits to the right, 2 to the left
        const slot = (i - front + DEMOS.length) % DEMOS.length;
        const side = slot === 1 ? 1 : -1;
        return (
          <div
            key={name}
            className="absolute left-1/2 top-0 aspect-video w-[78%] overflow-hidden rounded-[18px] border border-white/15 bg-[#0d1322] shadow-[0_24px_60px_rgba(0,0,0,0.55)] transition-[transform,filter] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none sm:w-[66%] sm:rounded-[28px]"
            style={{
              zIndex: slot === 0 ? 2 : 1,
              filter: slot === 0 ? "none" : "brightness(0.5)",
              transform: slot === 0 ? "translateX(-50%)" : `translateX(calc(-50% + var(--fan) * ${side})) rotateY(${-22 * side}deg) scale(0.8)`,
            }}
          >
            <video muted loop playsInline preload="none" controls={still && slot === 0} poster={`/video/${name}-poster.jpg`} aria-label={`A sire.lol profile page, demo ${i + 1}`} className="h-full w-full object-cover">
              <source src={`/video/${name}-web.mp4`} type="video/mp4" />
            </video>
            {slot !== 0 && <button type="button" onClick={() => setFront(i)} aria-label={`Show demo ${i + 1}`} className="absolute inset-0 cursor-pointer" />}
          </div>
        );
      })}
    </div>
  );
};

const TITLE = "One link for everything".split(" ");

// Sample pages the hero cycles through. Illustrative, not real accounts.
const SAMPLES = [
  { name: "kira", color: "#2563eb", line: "drawing things at 3am", discord: "Playing Blox Fruits", song: "Night Drive", file: "brushes.zip" },
  { name: "vex", color: "#0ea5e9", line: "scripts, mostly", discord: "In Visual Studio Code", song: "Static", file: "loader.lua" },
  { name: "noor", color: "#6d5dfc", line: "clips every friday", discord: "Streaming on Twitch", song: "Afterglow", file: "montage.mp4" },
];
const EASE = [0.22, 1, 0.36, 1] as const;
const CARD = "flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[.045] p-4 text-left";

// The link opens and the page unfolds out of it, then folds back and opens as someone else.
const Unfold = () => {
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.3 });
  const still = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (still || !seen) return;
    const t = setTimeout(() => {
      if (open) setOpen(false);
      else setOpen(true);
    }, open ? 5200 : 500);
    return () => clearTimeout(t);
  }, [open, seen, still]);
  const shown = open || still;
  const who = SAMPLES[at];
  // lies back a little and stands up as you scroll to it
  const { scrollYProgress } = useScroll({ target: box, offset: ["start end", "start 0.2"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [16, 0]);

  // each card starts tucked under the address and travels out to its place
  const card = (x: number, y: number, i: number) => ({
    initial: false,
    animate: shown ? { x: 0, y: 0, scale: 1, opacity: 1 } : { x, y, scale: 0.6, opacity: 0 },
    transition: { duration: 0.75, ease: EASE, delay: shown && !still ? 0.25 + i * 0.09 : 0 },
  });

  return (
    <div ref={box} aria-hidden="true" className="mx-auto w-full max-w-4xl [perspective:1400px]">
      <motion.div style={still ? undefined : { rotateX }} className="origin-top">
        <div className="mx-auto mb-3 flex w-fit items-center gap-2 rounded-full border border-white/15 bg-[#0b1020] px-5 py-2.5 font-mono text-sm text-white">
          <span className="h-2 w-2 rounded-full transition-colors duration-500" style={{ background: who.color }} />
          sire.lol/{who.name}
        </div>
        <motion.div
          initial={false}
          animate={{ clipPath: shown ? "inset(0% 0% 0% 0% round 28px)" : "inset(0% 38% 100% 38% round 28px)" }}
          transition={{ duration: 0.8, ease: EASE }}
          onAnimationComplete={() => { if (!shown) setAt((n) => (n + 1) % SAMPLES.length); }}
          className="rounded-[28px] border border-white/10 p-3 sm:p-5"
          style={{ background: `radial-gradient(80% 90% at 50% 0%, ${who.color}40, transparent 70%), #080c17` }}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <motion.div {...card(0, -60, 0)} className={`${CARD} col-span-2 flex-col justify-center !py-8 !text-center sm:row-span-2`}>
              <span className="grid h-20 w-20 place-items-center rounded-full text-3xl font-semibold text-white" style={{ background: who.color }}>{who.name[0].toUpperCase()}</span>
              <span className="block font-display text-4xl text-white">{who.name}</span>
              <span className="block text-sm text-white/65">{who.line}</span>
            </motion.div>
            <motion.div {...card(-140, -40, 1)} className={`${CARD} col-span-2`}>
              <MessageCircle size={20} strokeWidth={1.5} className="shrink-0" />
              <span className="min-w-0"><span className="block text-sm font-semibold">Discord</span><span className="block truncate text-xs text-white/60">{who.discord}</span></span>
              <span className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" />
            </motion.div>
            <motion.div {...card(60, -120, 2)} className={CARD}>
              <Github size={20} strokeWidth={1.5} className="shrink-0" />
              <span className="min-w-0"><span className="block text-sm font-semibold">GitHub</span><span className="block truncate text-xs text-white/60">@{who.name}</span></span>
            </motion.div>
            <motion.div {...card(-60, -120, 3)} className={CARD}>
              <Gamepad2 size={20} strokeWidth={1.5} className="shrink-0" />
              <span className="min-w-0"><span className="block text-sm font-semibold">Roblox</span><span className="block truncate text-xs text-white/60">@{who.name}</span></span>
            </motion.div>
            <motion.div {...card(140, -200, 4)} className={`${CARD} col-span-2`}>
              <Music size={20} strokeWidth={1.5} className="shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{who.song}</span>
                <span className="mt-2 block h-1 rounded-full bg-white/15">
                  <motion.span className="block h-full origin-left rounded-full" style={{ background: who.color }} initial={false} animate={{ scaleX: shown ? 0.8 : 0 }} transition={{ duration: shown && !still ? 5 : 0, ease: "linear" }} />
                </span>
              </span>
            </motion.div>
            <motion.div {...card(-140, -200, 5)} className={`${CARD} col-span-2`}>
              <HardDrive size={20} strokeWidth={1.5} className="shrink-0" />
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{who.file}</span><span className="block truncate text-xs text-white/60">sire.lol/f/{who.name}</span></span>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};

export const Hero = () => (
  <>
    <section id="hero" className="relative overflow-x-clip px-4 pb-16 pt-28 text-center sm:px-8 sm:pt-32">
      <h1 className="text-balance font-display text-5xl font-normal leading-[1.02] tracking-[-0.03em] text-white sm:text-7xl">Your link, unfolded.</h1>
      <p className="mx-auto mt-5 max-w-md text-balance text-base text-[var(--sl-text-2)]">A page for your Discord, games, music and files. Free.</p>
      <ClaimBar className="mx-auto mt-8 text-left" />
      <div className="mt-10"><Unfold /></div>
    </section>
    <section className="relative px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-5xl"><Reveal tilt><HeroVideos /></Reveal></div>
    </section>
    <Builder />
  </>
);

// The visitor edits a page before signing up, from a panel with the dashboard's curved edge.
const Builder = () => {
  const [name, setName] = useState("");
  const [github, setGithub] = useState("");
  const [roblox, setRoblox] = useState("");
  const [light, setLight] = useState<string>(LIGHTS[0][1]);
  const navigate = useNavigate();
  const nameId = useId();
  const panel = useRef<HTMLFormElement>(null);
  const [shape, setShape] = useState({ d: "", w: 0, h: 0 });
  useEffect(() => {
    const el = panel.current!;
    const wide = window.matchMedia("(min-width: 1024px)");
    const watch = new ResizeObserver(() => {
      const w = el.offsetWidth, h = el.offsetHeight;
      setShape({ d: wide.matches ? curve(w, h, 28) : "", w, h });
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const shown = name || "yourname";
  const claim = (e: FormEvent) => {
    e.preventDefault();
    navigate(name ? `/auth?username=${encodeURIComponent(name)}` : "/auth");
  };

  return (
    <section className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-3 px-3 py-16 sm:py-24 lg:grid-cols-[400px_minmax(0,1fr)]">
      <form ref={panel} onSubmit={claim} style={shape.d ? { clipPath: `path("${shape.d}")` } : undefined} className="sl-glass before:hidden relative flex flex-col justify-center gap-4 rounded-[24px] p-5 lg:pl-7 lg:pr-14">
        {shape.d && (
          <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0" width={shape.w} height={shape.h} fill="none">
            <path d={shape.d} stroke="rgba(191,219,254,.6)" strokeWidth={2} />
          </svg>
        )}
        <h2 className="text-balance font-display text-3xl font-normal leading-[1.1] tracking-[-0.025em] text-white sm:text-4xl">Build it before you sign up.</h2>
        <p className="text-sm leading-relaxed text-[var(--sl-text-2)]">Add your handles and your real GitHub and Roblox land on the page.</p>
        <div>
          <label htmlFor={nameId} className="mb-1.5 block text-xs text-white/70">Page address</label>
          <div className="flex items-center gap-2">
            <span className="shrink-0 font-mono text-sm text-white/70">sire.lol/</span>
            <input id={nameId} name="username" value={name} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="yourname" className={FIELD}
              onChange={(e) => setName(clean(e.target.value).slice(0, 16))} />
          </div>
        </div>
        <Handle label="GitHub" onSet={setGithub} />
        <Handle label="Roblox" onSet={setRoblox} />
        <fieldset>
          <legend className="mb-1.5 text-xs text-white/70">Light</legend>
          <div className="flex gap-2">
            {LIGHTS.map(([label, color]) => (
              <button key={color} type="button" onClick={() => setLight(color)} aria-pressed={light === color} className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/12 text-xs text-white/80 aria-pressed:border-white/60 aria-pressed:bg-white/10">
                <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: color }} />{label}
              </button>
            ))}
          </div>
        </fieldset>
        <Button type="submit">Claim this page</Button>
      </form>

      <div aria-label="Preview of your page" role="region" className="relative grid min-h-[560px] place-items-center overflow-hidden rounded-[24px] border border-white/10 px-4 py-10 transition-[background] duration-500"
        style={{ background: `radial-gradient(70% 55% at 50% 0%, ${light}66, transparent 75%), radial-gradient(60% 40% at 50% 110%, ${light}40, transparent 75%), #070a13` }}>
        <div className="w-full max-w-xl text-center">
          <span aria-hidden="true" className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-white/25 text-4xl font-semibold text-white" style={{ background: light }}>{shown[0].toUpperCase()}</span>
          <p className="mt-4 truncate font-display text-5xl font-normal tracking-[-0.03em] text-white sm:text-7xl">{shown}</p>
          <p className="mt-1 truncate font-mono text-xs text-white/60">sire.lol/{shown}</p>
          <div className="mt-8 grid items-stretch gap-3 text-left sm:grid-cols-2">
            {github ? <GithubCard config={{ username: github }} /> : <Slot>Your GitHub repos and followers</Slot>}
            {roblox ? <RobloxCard config={{ username: roblox }} /> : <Slot>Your Roblox avatar and limiteds</Slot>}
          </div>
        </div>
      </div>
    </section>
  );
};
