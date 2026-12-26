import { useEffect, useRef, useState } from "react";
import { SparkleText } from "./SparkleText";

const GLYPHS = "!<>-_\\/[]{}=+*^?#$%&01";

// Decodes the name out of random symbols; runs again on hover or tap.
function Scramble({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(text);
    const chars = Array.from(text);
    let step = 0;
    const timer = setInterval(() => {
      step += 0.5;
      setShown(chars.map((c, i) => (i < step || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      if (step >= chars.length) clearInterval(timer);
    }, 45);
    const again = setTimeout(() => setRun((r) => r + 1), 6000);
    return () => { clearInterval(timer); clearTimeout(again); };
  }, [text, run]);
  return <span onPointerEnter={() => setRun((r) => r + 1)} aria-label={text} className="whitespace-pre">{shown}</span>;
}

// Letters flee the cursor or finger and spring back.
function Magnet({ text }: { text: string }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      root.current?.querySelectorAll<HTMLElement>("[data-l]").forEach((el) => {
        const r = el.parentElement!.getBoundingClientRect(); // the still box, not the moved letter
        const dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY;
        const d = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - d / 90) * 22;
        el.style.transform = push ? `translate(${(dx / d) * push}px, ${(dy / d) * push}px) rotate(${(dx / d) * push}deg)` : "";
      });
    };
    const rest = () => root.current?.querySelectorAll<HTMLElement>("[data-l]").forEach((el) => { el.style.transform = ""; });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    window.addEventListener("pointerup", rest);
    window.addEventListener("pointercancel", rest);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      window.removeEventListener("pointerup", rest);
      window.removeEventListener("pointercancel", rest);
    };
  }, [text]);
  return (
    <span ref={root} aria-label={text}>
      {Array.from(text).map((c, i) => (
        <span key={i} className="inline-block" aria-hidden="true">
          <span data-l className="inline-block transition-transform duration-300 ease-out whitespace-pre">{c}</span>
        </span>
      ))}
    </span>
  );
}

// The inside of a display name. CSS-only effects just need the display-effect-* class on the parent.
export default function NameFx({ effect, text, count }: { effect?: string | null; text: string; count?: number }) {
  if (effect === "sparkle") return <SparkleText text={text} count={count} />;
  if (effect === "scramble") return <Scramble text={text} />;
  if (effect === "magnet") return <Magnet text={text} />;
  if (effect === "wave") {
    return (
      <span aria-label={text}>
        {Array.from(text).map((c, i) => (
          <span key={i} aria-hidden="true" className="name-wave-letter" style={{ animationDelay: `${i * 0.09}s` }}>{c}</span>
        ))}
      </span>
    );
  }
  return <>{text}</>;
}
