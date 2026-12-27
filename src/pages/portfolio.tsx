import { useEffect, useRef, type ReactNode, useState } from "react";
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, animate, MotionConfig, type MotionValue } from "motion/react";
import SEO from "../components/SEO";
import "./portfolio.css";

// ponytail: content lives in these arrays; no CMS for one person's page.
const A = "/portfolio/";

// where each chrome object floats in the hero (% of the hero box) and which chapter it opens
const ORBIT = [
  { img: "pad", to: "games", label: "Games", x: 3, y: 4, wx: 3, wy: 53, sub: "3 Roblox games", size: 1.05, delay: 0 },
  { img: "web", to: "websites", label: "Websites", x: 76, y: 4, wx: 97, wy: 53, sub: "Four live sites", size: 0.92, delay: 1.1 },
  { img: "mic", to: "tedx", label: "TEDx", x: 83, y: 53, wx: 97, wy: 67, sub: "Lead organizer", size: 1, delay: 0.5 },
  { img: "crown", to: "leadership", label: "Leadership", x: 2, y: 55, wx: 3, wy: 67, sub: "Head and Best Prefect", size: 0.95, delay: 1.6 },
  { img: "play", to: "content", label: "Content", x: 80, y: 73, wx: 97, wy: 81, sub: "63.1K likes", size: 0.82, delay: 2.1 },
  { img: "s", to: "business", label: "Obc.hq", x: 4, y: 74, wx: 3, wy: 81, sub: "Websites made to order", size: 0.86, delay: 0.8 },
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

// function transforms stay in JS: the array form of opacity is handed to a native scroll timeline, which snaps back past its range
const useRamp = (p: MotionValue<number>, from: number, to: number, a: number, b: number) =>
  useTransform(p, (v) => a + (b - a) * Math.min(1, Math.max(0, (v - from) / (to - from))));

function Stars() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const draw = () => {
      const w = (c.width = c.clientWidth);
      const h = (c.height = c.clientHeight);
      const g = c.getContext("2d")!;
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < (w * h) / 4200; i++) {
        g.fillStyle = `rgba(200,218,255,${0.12 + rnd() ** 3 * 0.75})`;
        g.beginPath();
        g.arc(rnd() * w, rnd() * h, rnd() < 0.04 ? 1.5 : 0.7, 0, 7);
        g.fill();
      }
    };
    draw();
    // phones resize on every address-bar toggle, so only redraw when the width changes
    let last = window.innerWidth;
    const onResize = () => window.innerWidth !== last && ((last = window.innerWidth), draw());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return <canvas ref={ref} className="pf-stars" aria-hidden="true" />;
}

function Orbit({ o, p, mx, my, still }: { key?: string; o: (typeof ORBIT)[number]; p: MotionValue<number>; mx: MotionValue<number>; my: MotionValue<number>; still: boolean }) {
  // on scroll each object flies out from the middle, away from where it floats
  const dx = o.x < 50 ? -1 : 1;
  const x = useTransform([p, mx], ([s, m]: number[]) => (still ? 0 : s * dx * 260 + m * 22 * o.size));
  const y = useTransform([p, my], ([s, m]: number[]) => (still ? 0 : s * (o.y - 45) * 7 + m * 18 * o.size));
  const rotate = useTransform(p, [0, 1], [0, still ? 0 : dx * 50]);
  return (
    <motion.a
      href={`#${o.to}`}
      className={o.wx > 50 ? "pf-orbit pf-orbit-right" : "pf-orbit"}
      style={{ x, y, rotate, "--s": o.size, "--x": `${o.x}%`, "--y": `${o.y}%`, "--wx": `${o.wx}%`, "--wy": `${o.wy}%` } as never}
    >
      {/* flies out from behind the portrait */}
      <motion.span
        className="pf-fly"
        initial={{ opacity: 0, scale: 0.5, x: (50 - o.x) * 3, y: (50 - o.y) * 2 }}
        animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
        transition={{ delay: 1.05 + o.delay * 0.09, type: "spring", stiffness: 90, damping: 15 }}
      >
        <span className="pf-bob" style={{ animationDelay: `-${o.delay * 2}s` }}>
          <span className="pf-chip">
            <img src={`${A}${o.img}.webp`} alt="" width={640} height={640} />
            <span>
              <b>{o.label}</b>
              <small>{o.sub}</small>
            </span>
          </span>
        </span>
      </motion.span>
    </motion.a>
  );
}

const EASE = [0.16, 1, 0.3, 1] as const;
const SMOOTH = { stiffness: 140, damping: 30, mass: 0.4 };
const STEP = { off: { opacity: 0, y: 22 }, on: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } };

function Hero({ still }: { still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // the hero stays pinned while this taller wrapper scrolls past it
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, SMOOTH);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mx = useSpring(rawX, { stiffness: 60, damping: 18 });
  const my = useSpring(rawY, { stiffness: 60, damping: 18 });
  const fly = useTransform(p, [0, 0.5], [0, 1]);
  const nameScale = useTransform(p, [0, 0.7], [1, still ? 1 : 1.9]);
  const nameFade = useRamp(p, 0.3, 0.6, 1, still ? 1 : 0);
  const meScale = useTransform(p, [0, 0.7], [1, still ? 1 : 1.3]);
  const sceneFade = useRamp(p, 0.4, 0.75, 1, still ? 1 : 0);
  const titleY = useTransform(p, [0, 0.3], [0, still ? 0 : 90]);
  const titleFade = useRamp(p, 0, 0.25, 1, still ? 1 : 0);
  const nameX = useTransform(mx, (m) => (still ? 0 : m * -18));
  const meX = useTransform(mx, (m) => (still ? 0 : m * 10));
  return (
    <div ref={ref} className="pf-stage">
      <motion.header
        className="pf-hero"
        style={{ opacity: sceneFade }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          rawX.set(e.clientX / window.innerWidth - 0.5);
          rawY.set(e.clientY / window.innerHeight - 0.5);
        }}
      >
        <motion.div className="pf-beams-wrap" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6 }}>
          <div className="pf-beams" />
        </motion.div>
        <motion.div className="pf-name" style={{ scale: nameScale, x: nameX, opacity: nameFade }} aria-hidden="true">
          <div className="pf-name-in">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <motion.img key={i} src={`${A}n${i}.webp`} alt="" width={1800} height={688} initial={{ opacity: 0, y: "45%", rotateX: -35 }} animate={{ opacity: 1, y: "0%", rotateX: 0 }} transition={{ duration: 1, delay: 0.2 + i * 0.075, ease: EASE }} style={{ transformPerspective: 900 }} />
            ))}
            <span className="pf-shine" />
          </div>
        </motion.div>
        <motion.div className="pf-me" style={{ scale: meScale, x: meX }}>
          <motion.img src={`${A}me.webp`} alt="Afthab, rendered as a chrome sculpture" width={864} height={1152} fetchPriority="high" initial={{ y: 90, scale: 0.94, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ duration: 1.2, delay: 0.55, ease: EASE }} />
        </motion.div>
        <nav className="pf-orbits" aria-label="Chapters">
          {ORBIT.map((o) => (
            <Orbit key={o.img} o={o} p={fly} mx={mx} my={my} still={still} />
          ))}
        </nav>
        <motion.div className="pf-title" style={{ y: titleY, opacity: titleFade }}>
          <h1>Afthab Basheer Abdulla</h1>
          <p>
            {"I make games, websites and events.".split(" ").map((w, i) => (
              <span key={i} className="pf-word">
                <motion.span initial={{ y: "110%" }} animate={{ y: "0%" }} transition={{ duration: 0.8, delay: 1.25 + i * 0.06, ease: EASE }}>
                  {w}
                </motion.span>{" "}
              </span>
            ))}
          </p>
          <motion.div className="pf-actions" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 1.7, ease: EASE }}>
            <a className="pf-btn pf-btn-solid" href="#games">See my work</a>
            <a className="pf-btn" href="#business">Hire me</a>
          </motion.div>
        </motion.div>
      </motion.header>
    </div>
  );
}

/** Words rise out of a mask one after another. */
function Words({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <motion.span initial="off" whileInView="on" viewport={{ once: true, margin: "-40px" }} transition={{ delayChildren: delay, staggerChildren: 0.045 }}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="pf-word">
          <motion.span variants={{ off: { y: "110%" }, on: { y: "0%", transition: { duration: 0.75, ease: EASE } } }}>{w}</motion.span>{" "}
        </span>
      ))}
    </motion.span>
  );
}

/** Each chapter: a line of light draws, the object settles with the scroll, then the name and lead rise. */
function Chapter({ id, icon, title, lead, still, children }: { id: string; icon: string; title: string; lead: string; still: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end 0.55"] });
  const p = useSpring(scrollYProgress, SMOOTH);
  const rotate = useTransform(p, [0, 1], [still ? 0 : -14, 0]);
  const y = useTransform(p, [0, 1], [still ? 0 : 60, 0]);
  const scale = useTransform(p, [0, 1], [still ? 1 : 0.72, 1]);
  const opacity = useRamp(p, 0, 0.55, still ? 1 : 0, 1);
  return (
    <section id={id} className="pf-chapter">
      <motion.i className="pf-blade" initial={{ scaleX: 0, opacity: 0 }} whileInView={{ scaleX: 1, opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, ease: EASE }} aria-hidden="true" />
      <div ref={ref} className="pf-head">
        <motion.img className="pf-icon" src={`${A}${icon}.webp`} alt="" width={640} height={640} loading="lazy" style={{ rotate, y, scale, opacity }} />
        <motion.h2 initial="off" whileInView="on" viewport={{ once: true, margin: "-40px" }}>
          <motion.span variants={{ off: { opacity: 0, y: "70%" }, on: { opacity: 1, y: "0%", transition: { duration: 0.9, ease: EASE } } }}>
            <img src={`${A}h-${id}.webp`} alt={title} />
          </motion.span>
        </motion.h2>
        <p>
          <Words text={lead} delay={0.2} />
        </p>
      </div>
      {children}
    </section>
  );
}

function Rise({ children, className = "", delay = 0 }: { key?: string; children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 44, scale: 0.97 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.85, delay, ease: EASE }}>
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
      <motion.div className="pf-game-text" initial="off" whileInView="on" viewport={{ once: true, margin: "-60px" }} transition={{ staggerChildren: 0.09 }}>
        <motion.span variants={STEP} className={g.live ? "pf-tag pf-tag-live" : "pf-tag"}>{g.status}</motion.span>
        <motion.h3 variants={STEP}>{g.name}</motion.h3>
        <motion.p variants={STEP}>{g.text}</motion.p>
      </motion.div>
      <motion.div className="pf-shots" initial="off" whileInView="on" viewport={{ once: true, margin: "-40px" }} transition={{ delayChildren: 0.2, staggerChildren: 0.12 }}>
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
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const load = ["me", "n0", "n1", "n2", "n3", "n4", "n5", ...ORBIT.map((o) => o.img)].map((n) => {
      const img = new Image();
      img.src = `${A}${n}.webp`;
      return img.decode().catch(() => {});
    });
    // never wait more than 2.5 seconds on a slow connection
    Promise.race([Promise.all(load), new Promise((r) => setTimeout(r, 2500))]).then(() => live && setReady(true));
    return () => void (live = false);
  }, []);
  useEffect(() => {
    // a chapter is "current" while it crosses the middle of the screen
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -54% 0px" });
    document.querySelectorAll(".pf-chapter, .pf-stage").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [ready]);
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
      <Stars />
      {ready && <motion.nav className="pf-nav" aria-label="Main" initial={{ y: -70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, delay: 1.4, ease: EASE }}>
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
      </motion.nav>}
      {ready ? <Hero still={still} /> : <div className="pf-stage" />}

      <main>
        <Chapter id="games" icon="pad" title="Games" lead="I design and build Roblox games." still={still}>
          <GameStack still={still} />
        </Chapter>

        <Chapter id="websites" icon="web" title="Websites" lead="Things on the internet that people can use." still={still}>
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

        <Chapter id="tedx" icon="mic" title="TEDx" lead="Putting ideas on a stage." still={still}>
          <Rise className="pf-card pf-feature">
            <h3>Lead organizer, 2026</h3>
            <p>TEDxMES Indian School Youth, "The Voices You Borrow". Seven voices, 20 November 2026, Doha. I also built the event's website.</p>
            <div className="pf-actions">
              <Out solid href="https://tedxmesindianschoolyouth.com">Event site</Out>
              <Out href="https://www.instagram.com/p/Df5cmW-irSE/">See the post</Out>
            </div>
          </Rise>
          <Rise className="pf-card pf-feature pf-gap">
            <h3>Curation sub-committee, 2025</h3>
            <p>Grade 11, on the team that curated TEDxYouth@MESIndianSchool.</p>
          </Rise>
          <div className="pf-gallery">
            <Shot img="tedx-award" w={1118} h={838} alt="Afthab holding the TEDx award on stage with school leadership" cap="Receiving the lead organizer award" />
            <Shot img="tedx-poster" w={800} h={1000} alt="Lead organizer announcement poster for Afthab Basheer" cap="Lead organizer announcement" />
            <Shot img="tedx-stage" w={900} h={900} alt="Afthab and a co-host speaking on the TEDx stage" cap="Hosting on the TEDx stage" />
            <Shot img="tedx-certs" w={900} h={945} alt="TEDx trophy and certificate of distinction" cap="Certificate of distinction" />
          </div>
        </Chapter>

        <Chapter id="leadership" icon="crown" title="Leadership" lead="M.E.S Indian School, Doha, Qatar." still={still}>
          <Rise className="pf-card pf-feature">
            <h3>Head Prefect</h3>
            <p>Grades 11 and 12. Awarded Best Prefect for 2026-2027.</p>
            <Out href="https://thepeninsulaqatar.com/article/17/08/2026/mes-indian-school-marks-indian-independence-day">In The Peninsula Qatar</Out>
          </Rise>
          <div className="pf-gallery pf-one">
            <Shot img="best-prefect" w={900} h={756} alt="Best Prefect plaque and trophy presented to Afthab Basheer Abdulla" cap="Best Prefect, 2026-2027" />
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

        <Chapter id="content" icon="play" title="Content" lead="I make videos and motion graphics." still={still}>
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

        <Chapter id="business" icon="s" title="Obc.hq" lead="My online business." still={still}>
          <Rise className="pf-card pf-feature">
            <h3>Websites and animations, made to order</h3>
            <p>I build sites, motion graphics and more for people and companies.</p>
            <div className="pf-actions">
              <Out solid href="https://www.instagram.com/obc.hq/">Message me on Instagram</Out>
              <Out href="https://www.tiktok.com/@obc.hq">TikTok</Out>
            </div>
          </Rise>
        </Chapter>

        <footer className="pf-foot">
          <img src={`${A}mail.webp`} alt="" width={640} height={640} loading="lazy" />
          <p>
            <Words text="Want something made?" />
          </p>
          <div className="pf-actions">
            <Out solid href="https://www.instagram.com/obc.hq/">Contact @obc.hq</Out>
            <a className="pf-btn" href="/obc">My sire page</a>
          </div>
        </footer>
      </main>
    </div>
    </MotionConfig>
  );
}
