/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useRef } from "react";
import { useInView } from "motion/react";
import { Link } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Hero, ClaimBar } from "./components/Hero";
import { Features } from "./components/Features";
import { Showcase } from "./components/Showcase";
import { Comparison } from "./components/Comparison";
import { FAQ } from "./components/FAQ";
import SireBackdrop from "./components/SireBackdrop";
import Reveal from "./components/Reveal";
import SEO from "./components/SEO";
import Logo from "./components/Logo";
import { avatarFallback } from "./lib/img";

export default function App() {
  const [avatars, setAvatars] = useState<string[]>([]);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const marqueeInView = useInView(marqueeRef, { once: true, margin: "200px" });

  useEffect(() => {
    if (!marqueeInView) return;
    fetch(`/api/leaderboard?period=all`).then(async (R) => {
      const J = await R.json().catch(() => null);
      const Rows = J?.entries || [];
      const Urls = Rows.map((E: any) => E.avatar_url).filter(Boolean).sort(() => Math.random() - 0.5) as string[];
      setAvatars(Urls.slice(0, 30));
    }).catch(() => {});
  }, [marqueeInView]);

  return (
    <div className="relative min-h-screen font-sans selection:bg-blue-500/30">
      <SEO title="sire.lol — free biolink | one link for everything" description="create your free biolink on sire.lol — drop your links, host your files, tell your story. no templates, no bullshit." path="/" />
      <SireBackdrop quiet />
      <Navbar />
      
      <main
        className="sl-home"
        onPointerMove={(e) => {
          // feeds the hover spotlight on whichever card is under the pointer
          const card = (e.target as HTMLElement).closest<HTMLElement>(".sl-surface, .sl-glass");
          if (!card) return;
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - r.left}px`);
          card.style.setProperty("--my", `${e.clientY - r.top}px`);
        }}
      >
        <Hero />
        
        <Showcase />

        <Reveal><Features /></Reveal>

        <Reveal><Comparison /></Reveal>

        <Reveal><FAQ /></Reveal>

        <section ref={marqueeRef} className="px-6 py-16 sm:py-24">
          <div className="sl-glass mx-auto max-w-5xl overflow-hidden rounded-[28px] px-6 py-12 text-center sm:px-12">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">one biolink.</h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[var(--sl-text-2)]">drop your links, host your files, tell your story. no templates, no bullshit.</p>
            {avatars.length > 0 && (
              <div className="mt-6 overflow-hidden" aria-hidden="true">
                <div className="marquee-track flex w-max py-2">
                  {avatars.concat(avatars).map((url, i) => (
                    <img key={i} src={url} alt="" loading="lazy" onError={avatarFallback} className="mr-4 h-12 w-12 shrink-0 rounded-full border border-white/15 object-cover" />
                  ))}
                </div>
              </div>
            )}
            <ClaimBar className="mx-auto mt-8 text-left" />
          </div>
        </section>
      </main>

      <footer className="px-6 py-8 text-center text-xs text-[var(--sl-text-3)]">
        <Logo ClassName="h-6 w-6 mx-auto" />
        <nav aria-label="Legal" className="mt-3 flex justify-center gap-2 text-sm text-[var(--sl-text-2)]">
          <Link to="/privacy" className="flex min-h-11 items-center px-3 hover:text-white">Privacy</Link>
          <Link to="/terms" className="flex min-h-11 items-center px-3 hover:text-white">Terms</Link>
        </nav>
        <p className="mt-2">© 2026 sire.lol — refined identity</p>
      </footer>
    </div>
  );
}

