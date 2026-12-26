import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

// Rises into place the first time it scrolls into view.
export default function Reveal({ children, tilt = false }: { children: ReactNode; tilt?: boolean }) {
  if (useReducedMotion()) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 48, rotateX: tilt ? 16 : 0, scale: tilt ? 0.94 : 1 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
      style={{ transformPerspective: 1200 }}
    >
      {children}
    </motion.div>
  );
}
