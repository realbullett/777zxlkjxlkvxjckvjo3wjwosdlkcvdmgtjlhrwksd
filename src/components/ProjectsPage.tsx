import { useState, type MouseEvent } from "react";
import { motion, type Variants } from "motion/react";
import { projectLink, type ProjectsPageConfig } from "../lib/widgets";

const dropContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};
const dropItem: Variants = {
  hidden: { opacity: 0, y: 28, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
};

const dropInView = { once: false, amount: 0.1 } as const;

export default function ProjectsPage({ config, instant = false, onLink }: { config: ProjectsPageConfig; instant?: boolean; onLink?: (url: string, e: MouseEvent) => void }) {
  const projects = (config.projects || []).filter((p) => p.banner || p.name || p.description || projectLink(p.url));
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
        <h2 className="text-4xl font-black tracking-tight sm:text-5xl" style={{ color: "var(--text-color, #ffffff)" }}>
          My Projects
        </h2>
      </motion.div>
      {projects.length === 0 ? (
        <motion.div variants={dropItem}>
          <p className="text-sm text-white/40 italic">add a project banner in your dashboard to show it here.</p>
        </motion.div>
      ) : (
        <motion.div
          variants={dropContainer}
          initial={instant ? "show" : "hidden"}
          animate={instant ? "show" : undefined}
          {...(instant ? {} : { whileInView: "show" as const, viewport: { once: false, amount: 0.05 } as const })}
          className="allow-scroll hide-scrollbar flex w-full max-h-[calc(100vh-10rem)] flex-col gap-6 overflow-y-auto pr-1"
        >
          {projects.map((pr, i) => (
            <motion.div
              key={i}
              variants={dropItem}
              className="relative w-full shrink-0 overflow-hidden rounded-3xl border border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.4)]"
            >
              {pr.banner && !dead.includes(pr.banner) ? (
                <img src={pr.banner} alt={pr.name || `project ${i + 1}`} className="h-72 w-full object-cover sm:h-80" onError={() => setDead((d) => [...d, pr.banner])} />
              ) : (
                <div className="flex h-48 w-full items-center justify-center bg-white/[0.03] sm:h-52">
                  <span className="text-sm text-white/25">{pr.name || `project ${i + 1}`}</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-8 pt-24 text-left">
                <p className="text-3xl font-black text-white sm:text-4xl" style={{ textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>
                  {pr.name || `Project ${i + 1}`}
                </p>
                {pr.description && (
                  <p className="mt-2 text-base text-white/60 leading-relaxed max-w-xl">{pr.description}</p>
                )}
              </div>
              {projectLink(pr.url) ? (
                <a href={projectLink(pr.url)} target="_blank" rel="noopener noreferrer" aria-label={`Open ${pr.name || `project ${i + 1}`}`} onClick={(e) => onLink?.(projectLink(pr.url), e)} className="absolute inset-0 z-10 rounded-3xl" />
              ) : null}
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
