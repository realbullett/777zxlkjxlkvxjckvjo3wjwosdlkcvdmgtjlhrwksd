import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui";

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

// the video is only fetched once its frame is on screen; reduced motion leaves it to the visitor
const HeroVideo = () => {
  const ref = useRef<HTMLVideoElement>(null);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const v = ref.current;
    if (!v || still) return;
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.25 });
    seen.observe(v);
    return () => seen.disconnect();
  }, [still]);
  return (
    <video ref={ref} muted loop playsInline preload="none" controls={still} poster="/video/mobile1-poster.jpg" aria-label="A sire.lol profile page" className="aspect-video w-full rounded-[28px] border border-white/15 bg-[#0d1322] object-cover">
      <source src="/video/mobile1-web.mp4" type="video/mp4" />
    </video>
  );
};

export const Hero = () => (
  <section id="hero" className="relative px-6 pt-28 pb-12 lg:pt-36 lg:pb-20">
    <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div>
        <h1 className="font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.02em] text-white sm:text-6xl">One link for everything</h1>
        <p className="mt-5 max-w-md text-base leading-relaxed text-[var(--sl-text-2)] sm:text-lg">the free biolink platform — your page, your files, your link. no fluff, no limits.</p>
        <ClaimBar className="mt-7" />
      </div>
      <HeroVideo />
    </div>
  </section>
);
