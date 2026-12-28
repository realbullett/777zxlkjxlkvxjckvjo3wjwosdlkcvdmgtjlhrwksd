import { useEffect, useRef, type ReactNode, useState } from "react";
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform, animate, MotionConfig, type MotionValue } from "motion/react";
import SEO from "../components/SEO";
import ChromeHero from "../components/ChromeHero";
import "./portfolio.css";

// ponytail: content lives in these arrays; no CMS for one person's page.
const A = "/portfolio/";

const CHAPTERS = [
  ["games", "Games", "3 Roblox games"],
  ["websites", "Websites", "Four live sites"],
  ["tedx", "TEDx", "Lead organizer"],
  ["leadership", "Leadership", "Head and Best Prefect"],
  ["content", "Content", "63.1K likes"],
  ["business", "Obc.hq", "Websites made to order"],
];

const GAMES = [
  {
    name: "Tower of Keyboard",
    status: "Live on Roblox",
    live: true,
    text: "Climb themed towers built from keyboard keys, with pets, trails, leaderboards and key sounds you can swap.",
    shots: ["tok-1", "tok-2"],
  },
  {
    name: "Blast Buddies",
    status: "In development",
    live: false,
    text: "A bomb-arena battle for one to four players, with bots, eight maps and anti-cheat that runs on the server.",
    shots: ["blast-1", "blast-2"],
  },
  {
    name: "Barnacle Bay",
    status: "In development",
    live: false,
    text: "Co-op for up to six: scrub the barnacles off a giant sleeping sea creature and dive for critters.",
    shots: ["barnacle-1", "barnacle-2"],
  },
];

const SITES = [
  { name: "sire.lol", role: "Developer", href: "https://www.sire.lol", img: "sire", text: "A link-in-bio platform: your page, your files and your links behind one address." },
  { name: "Tabib", role: "tabib.cc", href: "https://tabib.cc", img: "tabib", text: "A health assistant that takes symptoms in Arabic or English, checks medications and prepares a report for your doctor." },
  { name: "Roman", role: "Website", href: "https://roman-nu-dusky.vercel.app", img: "roman", text: "The website for Roman, an AI coding agent that runs as a native Windows app." },
  { name: "TEDxMES Youth 2026", role: "Event site", href: "https://tedxmesindianschoolyouth.com", img: "tedx-web", text: "The site for The Voices You Borrow: the theme, the speakers, the team and the partners." },
];

const EASE = [0.16, 1, 0.3, 1] as const;
const SMOOTH = { stiffness: 140, damping: 30, mass: 0.4 };
const STEP = { off: { opacity: 0, y: 22 }, on: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } };

/** Words rise out of a mask one after another. */
function Words({ text, delay = 0 }: { text: string; delay?: number }) {
  const still = useReducedMotion();
  return (
    <motion.span initial={still ? false : "off"} whileInView="on" viewport={{ once: true, margin: "-40px" }} transition={{ delayChildren: delay, staggerChildren: 0.045 }}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="pf-word">
          <motion.span variants={{ off: { y: "110%" }, on: { y: "0%", transition: { duration: 0.75, ease: EASE } } }}>{w}</motion.span>{" "}
        </span>
      ))}
    </motion.span>
  );
}

function Chapter({ id, title, lead, children }: { id: string; title: string; lead: string; children: ReactNode }) {
  return (
    <section id={id} className="pf-chapter">
      <div className="pf-head">
        <h2>{title}</h2>
        <p>
          <Words text={lead} delay={0.2} />
        </p>
      </div>
      {children}
    </section>
  );
}

function Rise({ children, className = "", delay = 0 }: { key?: string; children: ReactNode; className?: string; delay?: number }) {
  const still = useReducedMotion();
  return (
    <motion.div className={className} initial={still ? false : { opacity: 0, y: 44, scale: 0.97 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.85, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/** Game cards pin and stack; each one sinks back as the next slides over it. */
function GameStack({ still }: { still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start 0.2", "end 0.8"] });
  return (
    <div ref={ref} className="pf-stack">
      {GAMES.map((g, i) => (
        <GameCard key={g.name} g={g} i={i} p={p} still={still} />
      ))}
    </div>
  );
}

function GameCard({ g, i, p, still }: { key?: string; g: (typeof GAMES)[number]; i: number; p: MotionValue<number>; still: boolean }) {
  const scale = useTransform(p, [i / GAMES.length, 1], [1, still ? 1 : 1 - (GAMES.length - 1 - i) * 0.06]);
  return (
    <motion.article className="pf-card pf-game" style={{ top: `calc(72px + ${i * 18}px)`, scale }}>
      <motion.div className="pf-game-text" initial={still ? false : "off"} whileInView="on" viewport={{ once: true, margin: "-60px" }} transition={{ staggerChildren: 0.09 }}>
        <motion.span variants={STEP} className={g.live ? "pf-tag pf-tag-live" : "pf-tag"}>{g.status}</motion.span>
        <motion.h3 variants={STEP}>{g.name}</motion.h3>
        <motion.p variants={STEP}>{g.text}</motion.p>
      </motion.div>
      <motion.div className="pf-shots" initial={still ? false : "off"} whileInView="on" viewport={{ once: true, margin: "-40px" }} transition={{ delayChildren: 0.2, staggerChildren: 0.12 }}>
        {g.shots.map((s) => (
          <span key={s} className="pf-shot">
            <motion.img variants={{ off: { scale: 1.25, opacity: 0 }, on: { scale: 1, opacity: 1, transition: { duration: 1.1, ease: EASE } } }} src={`${A}${s}.webp`} alt={`${g.name} screenshot`} loading="lazy" />
          </span>
        ))}
      </motion.div>
    </motion.article>
  );
}

function Count({ to, decimals = 0, suffix }: { to: number; decimals?: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const still = useReducedMotion();
  useEffect(() => {
    if (!seen || still) return;
    const run = animate(0, to, { duration: 1.6, ease: "easeOut", onUpdate: (v) => ref.current && (ref.current.textContent = v.toFixed(decimals) + suffix) });
    return () => run.stop();
  }, [seen, still, to, decimals, suffix]);
  return <span ref={ref}>{to.toFixed(decimals) + suffix}</span>;
}

const Out = ({ href, children, solid = false }: { href: string; children: ReactNode; solid?: boolean }) => (
  <a className={solid ? "pf-btn pf-btn-solid" : "pf-btn"} href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

function Shot({ img, w, h, alt, cap }: { img: string; w: number; h: number; alt: string; cap: string }) {
  return (
    <Rise className="pf-photo">
      <figure>
        <img src={`${A}${img}.webp`} alt={alt} width={w} height={h} loading="lazy" />
        <figcaption>{cap}</figcaption>
      </figure>
    </Rise>
  );
}

function Clip({ name, w, h, label }: { name: string; w: number; h: number; label: string }) {
  return (
    <Rise className="pf-photo">
      <figure>
        <video src={`${A}${name}.mp4`} poster={`${A}${name}.jpg`} width={w} height={h} controls playsInline preload="none" aria-label={label} />
        <figcaption>{label}</figcaption>
      </figure>
    </Rise>
  );
}

export default function Portfolio() {
  const still = !!useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, SMOOTH);
  const [active, setActive] = useState("");
  useEffect(() => {
    // a chapter is "current" while it crosses the middle of the screen
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -54% 0px" });
    document.querySelectorAll(".pf-chapter, .pf-top").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.scrollBehavior;
    if (!still) root.style.scrollBehavior = "smooth";
    return () => void (root.style.scrollBehavior = before);
  }, [still]);

  return (
    <MotionConfig reducedMotion="user">
    <div className="pf" id="top">
      {/* noindex until the owner of the page says it is ready to be found */}
      <SEO title="Afthab Basheer Abdulla — portfolio" description="Games, websites, events, leadership and content by Afthab Basheer Abdulla (obc)." path="/obc/portfolio" noindex />
      <nav className="pf-nav" aria-label="Main">
        <a className="pf-logo" href="#top">obc</a>
        {["Games", "Websites", "TEDx", "Leadership", "Content"].map((n) => {
          const on = active === n.toLowerCase();
          return (
            <a key={n} className={on ? "pf-nav-link pf-nav-on" : "pf-nav-link"} href={`#${n.toLowerCase()}`} aria-current={on ? "location" : undefined}>
              {on && <motion.i layoutId="pf-pill" className="pf-pill" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span>{n}</span>
            </a>
          );
        })}
        <a className="pf-nav-cta" href="#business">Hire me</a>
        <motion.i className="pf-progress" style={{ scaleX: progress }} aria-hidden="true" />
      </nav>
      <div className="pf-top">
        <ChromeHero photo={`${A}me.webp`} alt="Afthab, rendered as a chrome sculpture">
          <div className="pf-intro">
            <p>I make games, websites and events.</p>
            <a className="pf-btn pf-btn-solid" href="#games">See my work</a>
          </div>
        </ChromeHero>
      </div>

      <main>
        <nav className="pf-chapters" aria-label="Chapters">
          {CHAPTERS.map(([id, label, sub]) => (
            <a key={id} href={`#${id}`}>{label} <small>{sub}</small></a>
          ))}
        </nav>

        <Chapter id="games" title="Games" lead="I design and build Roblox games.">
          <GameStack still={still} />
        </Chapter>

        <Chapter id="websites" title="Websites" lead="Things on the internet that people can use.">
          <div className="pf-grid">
            {SITES.map((s, i) => (
              <Rise key={s.name} delay={i * 0.08}>
                <a className="pf-card pf-site" href={s.href} target="_blank" rel="noopener noreferrer">
                  <img src={`${A}${s.img}.webp`} alt={`${s.name} home page`} width={1100} height={688} loading="lazy" />
                  <span className="pf-tag">{s.role}</span>
                  <h3>{s.name}</h3>
                  <p>{s.text}</p>
                </a>
              </Rise>
            ))}
          </div>
        </Chapter>

        <Chapter id="tedx" title="TEDx" lead="Putting ideas on a stage.">
          <div className="pf-split">
          <Rise className="pf-card pf-feature">
            <h3>Lead organizer, 2026</h3>
            <p>TEDxMES Indian School Youth, "The Voices You Borrow". Seven voices, 20 November 2026, Doha. I also built the event's website.</p>
            <div className="pf-actions">
              <Out solid href="https://tedxmesindianschoolyouth.com">Event site</Out>
              <Out href="https://www.instagram.com/p/Df5cmW-irSE/">See the post</Out>
            </div>
          </Rise>
          <Rise className="pf-card pf-feature">
            <h3>Curation sub-committee, 2025</h3>
            <p>Grade 11, on the team that curated TEDxYouth@MESIndianSchool.</p>
          </Rise>
          </div>
          <div className="pf-gallery">
            <Shot img="tedx-award" w={1118} h={838} alt="Afthab holding the TEDx award on stage with school leadership" cap="Receiving the lead organizer award" />
            <Shot img="tedx-poster" w={800} h={1000} alt="Lead organizer announcement poster for Afthab Basheer" cap="Lead organizer announcement" />
            <Shot img="tedx-stage" w={900} h={900} alt="Afthab and a co-host speaking on the TEDx stage" cap="Hosting on the TEDx stage" />
            <Shot img="tedx-certs" w={900} h={945} alt="TEDx trophy and certificate of distinction" cap="Certificate of distinction" />
          </div>
        </Chapter>

        <Chapter id="leadership" title="Leadership" lead="M.E.S Indian School, Doha, Qatar.">
          <div className="pf-split">
          <Rise className="pf-card pf-feature">
            <h3>Head Prefect</h3>
            <p>Grades 11 and 12. Awarded Best Prefect for 2026-2027.</p>
            <Out href="https://thepeninsulaqatar.com/article/17/08/2026/mes-indian-school-marks-indian-independence-day">In The Peninsula Qatar</Out>
          </Rise>
          <div>
            <Shot img="best-prefect" w={900} h={756} alt="Best Prefect plaque and trophy presented to Afthab Basheer Abdulla" cap="Best Prefect, 2026-2027" />
          </div>
          </div>
          <Rise className="pf-sub">
            <h3>On stage</h3>
            <p>Anchoring, welcome addresses and votes of thanks, including the school's annual day.</p>
          </Rise>
          <div className="pf-videos">
            <Clip name="welcome" w={540} h={970} label="Welcome address, annual day 2026" />
            <div>
              <Clip name="annual-day" w={960} h={430} label="Anchoring the annual day" />
              <Shot img="anchoring" w={675} h={877} alt="Afthab anchoring with a co-host" cap="Anchoring a school event" />
            </div>
          </div>
        </Chapter>

        <Chapter id="content" title="Content" lead="I make videos and motion graphics.">
          <div className="pf-stats">
            <Rise className="pf-card">
              <strong><Count to={63.1} decimals={1} suffix="K" /></strong>
              <span>likes on TikTok</span>
            </Rise>
            <Rise className="pf-card" delay={0.08}>
              <strong><Count to={300} suffix="K+" /></strong>
              <span>views</span>
            </Rise>
          </div>
          <Rise className="pf-actions">
            <Out href="https://vt.tiktok.com/ZSt8svaWw/">Watch on TikTok</Out>
            <Out href="https://www.instagram.com/reel/Dfr1AC3toN7/">Logo animation</Out>
          </Rise>
        </Chapter>

        <Chapter id="business" title="Obc.hq" lead="My online business.">
          <Rise className="pf-card pf-feature pf-row">
            <div>
            <h3>Websites and animations, made to order</h3>
            <p>I build sites, motion graphics and more for people and companies.</p>
            </div>
            <div className="pf-actions">
              <Out solid href="https://www.instagram.com/obc.hq/">Message me on Instagram</Out>
              <Out href="https://www.tiktok.com/@obc.hq">TikTok</Out>
            </div>
          </Rise>
        </Chapter>

        <footer className="pf-foot">
          <p>
            <Words text="Want something made?" />
          </p>
          <div className="pf-actions">
            <Out href="https://www.instagram.com/obc.hq/">Contact @obc.hq</Out>
            <a className="pf-btn" href="/obc">My sire page</a>
          </div>
        </footer>
      </main>
    </div>
    </MotionConfig>
  );
}
