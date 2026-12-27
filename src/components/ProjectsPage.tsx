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

// A native dialog sits above every transformed parent and closes on Escape.
function VideoPopup({ src, onClose }: { src: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // hush the page's own music while the project video plays
    const music = [...document.querySelectorAll("audio")].filter((a) => !a.paused);
    const loud = [...document.querySelectorAll("video")].filter((v) => !v.muted && !ref.current?.contains(v));
    music.forEach((a) => a.pause());
    loud.forEach((v) => (v.muted = true));
    ref.current?.showModal();
    return () => {
      music.forEach((a) => a.play().catch(() => {}));
      loud.forEach((v) => (v.muted = false));
    };
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/90">
      <video src={src} controls autoPlay playsInline className="block max-h-[82vh] max-w-[94vw] rounded-2xl bg-black" />
      <button type="button" onClick={() => ref.current?.close()} className="mx-auto mt-3 block rounded-full border border-white/25 bg-black px-5 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-white">
        close
      </button>
    </dialog>
  );
}

export default function ProjectsPage({ config, instant = false, pop = false, onLink }: { config: ProjectsPageConfig; instant?: boolean; pop?: boolean; onLink?: (url: string, e: MouseEvent) => void }) {
  const projects = (config.projects || []).filter((p) => p.banner || p.video || p.name || p.description || projectLink(p.url));
  const [dead, setDead] = useState<string[]>([]);
  const [playing, setPlaying] = useState("");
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
          className={`allow-scroll hide-scrollbar grid w-full max-h-[calc(100vh-10rem)] gap-4 overflow-y-auto ${pop ? "grid-cols-2 gap-3 p-2 pr-7 sm:pr-2" : "grid-cols-1 pr-1 sm:grid-cols-2"}`}
        >
          {projects.map((pr, i) => (
            <motion.div
              key={i}
              variants={dropItem}
              {...(pop ? { whileHover: { scale: 1.045, transition: { duration: 0.25 } }, whileTap: { scale: 0.97 } } : {})}
              className={`relative w-full overflow-hidden rounded-[28px] border border-white/15 bg-[#0d1322] ${pop ? "min-h-44 sm:min-h-56" : "min-h-56"}`}
            >
              {pr.banner && !dead.includes(pr.banner) ? (
                <img src={pr.banner} alt={pr.name || `project ${i + 1}`} className="absolute inset-0 h-full w-full object-cover" onError={() => setDead((d) => [...d, pr.banner])} />
              ) : (
                null
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/70 to-transparent p-4 pt-16 text-left sm:p-5 sm:pt-16">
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
              {pr.video ? (
                <button type="button" onClick={() => setPlaying(pr.video)} aria-label={`Play video of ${pr.name || `project ${i + 1}`}`} className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-white">
                  <span aria-hidden>▶</span> video
                </button>
              ) : null}
            </motion.div>
          ))}
        </motion.div>
      )}
      {playing ? <VideoPopup src={playing} onClose={() => setPlaying("")} /> : null}
    </motion.div>
  );
}
