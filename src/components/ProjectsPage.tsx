import { useEffect, useRef, useState, type MouseEvent } from "react";
import { motion, type Variants } from "motion/react";
import { projectLink, type ProjectsPageConfig } from "../lib/widgets";

const dropContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};
const dropItem: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
};

const dropInView = { once: true, amount: 0.1 } as const;

// Plays like a GIF: silent, looping, and only while on screen so nothing downloads early.
function LoopVideo({ src, poster, label, full }: { src: string; poster?: string; label: string; full?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (v) v.preload = "metadata";
      return;
    }
    v.muted = true;
    const seen = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 });
    seen.observe(v);
    return () => seen.disconnect();
  }, [src]);
  return <video ref={ref} src={src} poster={poster || undefined} muted loop playsInline preload={full ? "metadata" : "none"} aria-label={label} className={full ? "block h-auto w-full" : "absolute inset-0 h-full w-full object-cover"} />;
}

export default function ProjectsPage({ config, instant = false, pop = false, onLink }: { config: ProjectsPageConfig; instant?: boolean; pop?: boolean; onLink?: (url: string, e: MouseEvent) => void }) {
  const projects = (config.projects || []).filter((p) => p.banner || p.video || p.name || p.description || projectLink(p.url));
  const [dead, setDead] = useState<string[]>([]);
  const scrollAnim = instant ? {} : { whileInView: "show" as const, viewport: dropInView };
  return (
    <motion.div
      variants={dropContainer}
      initial={instant ? "show" : "hidden"}
      animate={instant ? "show" : undefined}
      {...scrollAnim}
      className="m-auto flex flex-col items-start gap-7 w-full max-w-3xl"
    >
      <motion.div variants={dropItem}>
        <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl" style={{ color: "var(--text-color, #ffffff)" }}>
          My Projects
        </h2>
      </motion.div>
      {projects.length === 0 ? (
        <motion.div variants={dropItem}>
          <p className="text-sm text-white/70">add a project banner in your dashboard to show it here.</p>
        </motion.div>
      ) : (
        <motion.div
          variants={dropContainer}
          initial={instant ? "show" : "hidden"}
          animate={instant ? "show" : undefined}
          {...(instant ? {} : { whileInView: "show" as const, viewport: { once: true, amount: 0.05 } as const })}
          className={`allow-scroll hide-scrollbar grid w-full max-h-[calc(100vh-10rem)] gap-4 overflow-y-auto ${pop ? "grid-cols-2 gap-3 p-2 pr-7 sm:-mx-6 sm:w-[calc(100%+3rem)] sm:p-6" : "grid-cols-1 pr-1 sm:grid-cols-2"}`}
        >
          {projects.map((pr, i) => (
            <motion.div
              key={i}
              variants={dropItem}
              // a full card is already wide, so it grows less or it would leave the screen
              {...(pop ? { whileHover: { scale: pr.full ? 1.05 : 1.12, zIndex: 20, transition: { type: "spring" as const, stiffness: 210, damping: 24 } }, whileTap: { scale: 0.98 } } : {})}
              className={`relative w-full overflow-hidden rounded-[28px] border border-white/15 bg-[#0d1322] ${pr.full ? "col-span-full self-start" : pop ? "min-h-44 sm:min-h-56" : "min-h-56"}`}
            >
              {pr.video ? (
                <LoopVideo src={pr.video} poster={pr.banner} label={`Video of ${pr.name || `project ${i + 1}`}`} full={pr.full} />
              ) : pr.banner && !dead.includes(pr.banner) ? (
                <img src={pr.banner} alt={pr.name || `project ${i + 1}`} className={pr.full ? "block h-auto w-full" : "absolute inset-0 h-full w-full object-cover"} onError={() => setDead((d) => [...d, pr.banner])} />
              ) : null}
              <div className={pr.full ? "p-4 text-left sm:p-5" : "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/70 to-transparent p-4 pt-16 text-left sm:p-5 sm:pt-16"}>
                <p className={`break-words font-display font-semibold text-white ${pop ? "text-lg sm:text-2xl" : "text-2xl"}`}>
                  {pr.name || `Project ${i + 1}`}
                </p>
                {pr.description && (
                  <p className={`mt-1 text-sm leading-relaxed text-white/80 ${pop ? "line-clamp-2 break-words" : ""}`}>{pr.description}</p>
                )}
              </div>
              {projectLink(pr.url) ? (
                <a href={projectLink(pr.url)} target="_blank" rel="noopener noreferrer" aria-label={`Open ${pr.name || `project ${i + 1}`}`} onClick={(e) => onLink?.(projectLink(pr.url), e)} className="absolute inset-0 z-10 rounded-[28px] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white" />
              ) : null}
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
