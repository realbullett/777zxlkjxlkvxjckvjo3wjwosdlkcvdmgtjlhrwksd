import { useEffect, useRef, type ReactNode } from "react";
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, animate, MotionConfig, type MotionValue } from "motion/react";
import SEO from "../components/SEO";
import "./portfolio.css";

// ponytail: content lives in these arrays; no CMS for one person's page.
const A = "/portfolio/";

// where each chrome object floats in the hero (% of the hero box) and which chapter it opens
const ORBIT = [
  { img: "pad", to: "games", label: "Games", x: 3, y: 4, wx: 3, wy: 12, size: 1.05, delay: 0 },
  { img: "web", to: "websites", label: "Websites", x: 76, y: 4, wx: 87, wy: 12, size: 0.92, delay: 1.1 },
  { img: "mic", to: "tedx", label: "TEDx", x: 83, y: 53, wx: 89, wy: 42, size: 1, delay: 0.5 },
  { img: "crown", to: "leadership", label: "Leadership", x: 2, y: 55, wx: 1, wy: 42, size: 0.95, delay: 1.6 },
  { img: "play", to: "content", label: "Content", x: 80, y: 73, wx: 86, wy: 71, size: 0.82, delay: 2.1 },
  { img: "s", to: "business", label: "Obc.hq", x: 4, y: 74, wx: 4, wy: 72, size: 0.86, delay: 0.8 },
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
      className="pf-orbit"
      style={{ x, y, rotate, "--s": o.size, "--x": `${o.x}%`, "--y": `${o.y}%`, "--wx": `${o.wx}%`, "--wy": `${o.wy}%` } as never}
      initial={{ opacity: 0, scale: 0.4 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.25 + o.delay * 0.18, type: "spring", stiffness: 140, damping: 16 }}
    >
      <span className="pf-bob" style={{ animationDelay: `-${o.delay * 2}s` }}>
        <img src={`${A}${o.img}.webp`} alt="" width={640} height={640} />
        <span className="pf-orbit-label">{o.label}</span>
      </span>
    </motion.a>
  );
}

function Hero({ still }: { still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // the hero stays pinned while this taller wrapper scrolls past it
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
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
  const slam = { duration: 0.9, ease: [0.16, 1, 0.3, 1] as const };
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
        <div className="pf-beams" aria-hidden="true" />
        <motion.div className="pf-name" style={{ scale: nameScale, x: nameX, opacity: nameFade }} aria-hidden="true">
          <motion.div className="pf-name-in" initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...slam, delay: 0.1 }}>
            <img src={`${A}name.webp`} alt="" width={1800} height={544} />
            <span className="pf-shine" />
          </motion.div>
        </motion.div>
        <motion.div className="pf-me" style={{ scale: meScale, x: meX }}>
          <motion.img src={`${A}me.webp`} alt="Afthab, rendered as a chrome sculpture" width={864} height={1152} fetchPriority="high" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...slam, delay: 0.35 }} />
        </motion.div>
        <nav className="pf-orbits" aria-label="Chapters">
          {ORBIT.map((o) => (
            <Orbit key={o.img} o={o} p={fly} mx={mx} my={my} still={still} />
          ))}
        </nav>
        <motion.div className="pf-title" style={{ y: titleY, opacity: titleFade }}>
          <h1>Afthab</h1>
          <p>I make games, websites and events.</p>
          <div className="pf-actions">
            <a className="pf-btn pf-btn-solid" href="#games">See my work</a>
            <a className="pf-btn" href="#business">Hire me</a>
          </div>
        </motion.div>
      </motion.header>
    </div>
  );
}

/** A chapter opens with a blade of light, its object flying in from the camera and its name wiping across. */
function Chapter({ id, icon, title, lead, still, children }: { id: string; icon: string; title: string; lead: string; still: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end 0.45"] });
  const rotateY = useTransform(p, [0, 0.9], [still ? 0 : -200, 0]);
  const scale = useTransform(p, [0, 0.9], [still ? 1 : 2.6, 1]);
  const opacity = useRamp(p, 0, 0.45, still ? 1 : 0, 1);
  const wipe = useTransform(p, [0.35, 0.95], [still ? 0 : 100, 0]);
  const clipPath = useTransform(wipe, (w) => `inset(-20% ${w}% -20% -5%)`);
  const titleX = useTransform(p, [0.3, 1], [still ? 0 : -90, 0]);
  const blade = useTransform(p, [0, 0.6], [still ? 1 : 0, 1]);
  const file = `h-${id}`;
  return (
    <section id={id} className="pf-chapter">
      <motion.i className="pf-blade" style={{ scaleX: blade }} aria-hidden="true" />
      <div ref={ref} className="pf-head">
        <motion.img className="pf-icon" src={`${A}${icon}.webp`} alt="" width={640} height={640} loading="lazy" style={{ rotateY, scale, opacity, transformPerspective: 900 }} />
        <motion.h2 style={{ clipPath, x: titleX }}>
          <img src={`${A}${file}.webp`} alt={title} />
        </motion.h2>
        <p>{lead}</p>
      </div>
      {children}
    </section>
  );
}

function Rise({ children, className = "", delay = 0 }: { key?: string; children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 90, rotateX: 38, scale: 0.9 }} whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }} style={{ transformPerspective: 1000 }}>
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
      <div className="pf-game-text">
        <span className={g.live ? "pf-tag pf-tag-live" : "pf-tag"}>{g.status}</span>
        <h3>{g.name}</h3>
        <p>{g.text}</p>
      </div>
      <div className="pf-shots">
        {g.shots.map((s) => (
          <img key={s} src={`${A}${s}.webp`} alt={`${g.name} screenshot`} loading="lazy" />
        ))}
      </div>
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

export default function Portfolio() {
  const still = !!useReducedMotion();
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.scrollBehavior;
    if (!still) root.style.scrollBehavior = "smooth";
    return () => void (root.style.scrollBehavior = before);
  }, [still]);

  return (
    <MotionConfig reducedMotion="user">
    <div className="pf">
      {/* noindex until the owner of the page says it is ready to be found */}
      <SEO title="Afthab — portfolio" description="Games, websites, events and content by Afthab (obc)." path="/obc/portfolio" noindex />
      <Stars />
      <Hero still={still} />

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
          <Rise className="pf-card pf-next">
            <span className="pf-tag">Next up</span>
            <h3>Roman</h3>
            <p>A website I am working on now.</p>
          </Rise>
        </Chapter>

        <Chapter id="tedx" icon="mic" title="TEDx" lead="Putting ideas on a stage." still={still}>
          <Rise className="pf-card pf-feature">
            <h3>Lead organizer</h3>
            <p>I led the organizing of a TEDx event.</p>
            <Out href="https://www.instagram.com/p/Df5cmW-irSE/">See the post</Out>
          </Rise>
        </Chapter>

        <Chapter id="leadership" icon="crown" title="Leadership" lead="M.E.S Indian School." still={still}>
          <Rise className="pf-card pf-feature">
            <h3>Head Prefect</h3>
            <p>Grades 11 and 12.</p>
          </Rise>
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
          <p>Want something made?</p>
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
