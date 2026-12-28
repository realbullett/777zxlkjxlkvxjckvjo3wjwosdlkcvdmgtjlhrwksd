import { CSSProperties, useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import NameFx from "./NameFx";
import { FONTS } from "../lib/fonts";
import { LOOKS, SKIES, type Look } from "../lib/looks";

// The real profile-page effects, playing on one stage the visitor can change.
const NAMES = ["glow", "wave", "scramble", "magnet", "sparkle", "rainbow"];
const FACES = ["Unbounded", "Orbitron", "Cinzel", "Pacifico", "Bebas Neue", "Space Mono"];
const Chips = ({ label, items, value, pick }: { label: string; items: string[]; value: string; pick: (v: string) => void }) => (
  <div role="group" aria-label={label} className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
    <span className="w-24 shrink-0 text-sm text-[var(--sl-text-3)]">{label}</span>
    {items.map((v) => (
      <button key={v} type="button" aria-pressed={v === value} onClick={() => pick(v)}
        className={`min-h-10 shrink-0 rounded-full border px-4 text-sm capitalize transition-colors ${v === value ? "border-transparent bg-white text-black" : "border-white/15 text-[var(--sl-text-2)] hover:border-white/40 hover:text-white"}`}>
        {v}
      </button>
    ))}
  </div>
);

export const Features = () => {
  const [look, setLook] = useState<Look>(LOOKS.Midnight);
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const seen = useInView(stage, { amount: 0.3 });
  const active = Object.keys(LOOKS).find((k) => JSON.stringify(LOOKS[k]) === JSON.stringify(look)) || "";

  // tries the looks on by itself until the visitor takes over
  useEffect(() => {
    if (touched || !seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const list = Object.values(LOOKS);
    const t = setInterval(() => setLook((l) => list[(list.findIndex((x) => x.sky === l.sky) + 1) % list.length]), 4200);
    return () => clearInterval(t);
  }, [touched, seen]);

  const set = (patch: Partial<Look>) => { setTouched(true); setLook((l) => ({ ...l, ...patch })); };
  const Sky = SKIES[look.sky];
  const shown = name || "yourname";
  const font = FONTS.find((f) => f.name === look.face)?.family;

  return (
    <section className="px-4 py-16 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-5xl">
        <h2 className="text-center font-display text-4xl font-normal tracking-[-0.025em] text-white sm:text-6xl">Make it look like you</h2>
        <p className="mx-auto mt-4 max-w-md text-center text-[var(--sl-text-2)]">These are the real page effects. Type your name and try them.</p>

        <div
          ref={stage}
          style={{ "--bg-effect-color": look.color, boxShadow: `0 40px 120px -40px ${look.color}66` } as CSSProperties}
          className="relative mt-10 grid h-[420px] place-items-center overflow-hidden rounded-[32px] border border-white/15 bg-[#05070d] transition-shadow duration-700 sm:h-[500px]"
        >
          <div aria-hidden="true" className="absolute inset-0 transition-[background] duration-700" style={{ background: `radial-gradient(70% 60% at 50% 110%, ${look.color}40, transparent 70%)` }} />
          {seen && <Sky key={look.sky + look.color} />}
          <div className="relative z-10 w-full px-4 text-center">
            <div style={{ fontFamily: font }} className="text-[clamp(2.25rem,9vw,5.5rem)] leading-tight text-white">
              <span key={look.fx + shown} className={`inline-block max-w-full break-all ${look.fx === "sparkle" ? "" : `display-effect-${look.fx}`}`}>
                <NameFx effect={look.fx} text={shown} count={14} />
              </span>
            </div>
            <label className="mx-auto mt-8 flex w-full max-w-xs items-center gap-1 rounded-full border border-white/20 bg-black/55 px-5 py-3 text-left text-sm backdrop-blur focus-within:border-white/60">
              <span className="text-white/60">sire.lol/</span>
              <input value={name} maxLength={16} spellCheck={false} autoComplete="off" aria-label="Preview your name" placeholder="yourname"
                onChange={(e) => { setTouched(true); setName(e.target.value.replace(/\s/g, "")); }}
                className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-white/35" />
            </label>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <Chips label="Looks" items={Object.keys(LOOKS)} value={active} pick={(k) => set(LOOKS[k])} />
          <Chips label="Background" items={Object.keys(SKIES)} value={look.sky} pick={(sky) => set({ sky: sky as Look["sky"] })} />
          <Chips label="Name" items={NAMES} value={look.fx} pick={(fx) => set({ fx })} />
          <Chips label="Font" items={FACES} value={look.face} pick={(face) => set({ face })} />
        </div>
        <p className="mt-6 text-center text-sm text-[var(--sl-text-2)]">Save your look as a template, or install one someone else made. Matrix and Hearts are Premium.</p>
      </div>
    </section>
  );
};
