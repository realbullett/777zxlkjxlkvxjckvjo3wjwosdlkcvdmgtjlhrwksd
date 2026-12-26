import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui";
import HeroS from "./HeroS";
import Reveal from "./Reveal";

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

export const Hero = () => (
  <>
    <section id="hero" className="relative px-6 pt-28 pb-8 lg:flex lg:min-h-[88vh] lg:items-center lg:pt-24">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
        <div className="order-2 lg:order-1">
          <h1 className="font-display text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] text-white sm:text-7xl">
            {TITLE.map((w, i) => (
              <span key={w}><span className="sl-word" style={{ animationDelay: `${0.25 + i * 0.09}s` }}>{w}</span>{" "}</span>
            ))}
          </h1>
          <p className="sl-rise mt-5 max-w-md text-base leading-relaxed text-[var(--sl-text-2)] sm:text-lg" style={{ animationDelay: ".7s" }}>the free biolink platform — your page, your files, your link.</p>
          <div className="sl-rise" style={{ animationDelay: ".85s" }}><ClaimBar className="mt-7" /></div>
        </div>
        <div className="order-1 lg:order-2"><HeroS /></div>
      </div>
    </section>
    <section className="relative px-6 pb-12 lg:pb-20">
      <div className="mx-auto max-w-5xl">
        <Reveal tilt><HeroVideos /></Reveal>
      </div>
    </section>
  </>
);
