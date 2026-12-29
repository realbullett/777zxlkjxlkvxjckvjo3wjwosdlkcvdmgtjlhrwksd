import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import ChromePortrait from "./ChromePortrait";
import LiquidName from "./LiquidName";
import "./ChromeHero.css";

export default function ChromeHero({ photo, chrome, alt, children }: { photo: string; chrome: string; alt: string; children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  // percentages are of the hero height, since the moving wrappers fill it
  const nameY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
  const photoY = useTransform(scrollYProgress, [0, 1], ["0%", "4%"]);

  return (
    <header ref={ref} className="ch">
      <h1 className="sr-only">Afthab Basheer Abdulla</h1>
      <div className="ch-beam" aria-hidden="true" />
      <motion.div className="ch-layer" style={{ y: still ? 0 : nameY }} aria-hidden="true">
        <LiquidName />
      </motion.div>
      <div className="ch-glow" aria-hidden="true" />
      <motion.div className="ch-layer" style={{ y: still ? 0 : photoY }}>
        <div className="ch-me">
          <ChromePortrait src={photo} chrome={chrome} alt={alt} />
        </div>
      </motion.div>
      {children && <div className="ch-below">{children}</div>}
    </header>
  );
}
