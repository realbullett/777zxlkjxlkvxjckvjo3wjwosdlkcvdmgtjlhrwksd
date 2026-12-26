import { useEffect, useRef, useState } from "react";
import SireBackdrop from "./SireBackdrop";

// A background that always plays and reacts to scrolling: it speeds up, pushes in and a light sweeps over it.
// Where the browser cannot split a GIF, and for still pictures, it only drifts and zooms.
export default function ScrollBackdrop({ image, video }: { image?: string | null; video?: string | null }) {
  const stage = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const [frames, setFrames] = useState(false);
  const [dead, setDead] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clip.current?.pause();
      return;
    }
    const play = () => { const v = clip.current; if (v?.paused) v.play().catch(() => {}); };
    play();
    let target = 0, at = 0, raf = 0, touch = 0, lastInput = 0, y = window.scrollY;
    let energy = 0; // 0 at rest, 1 while scrolling fast
    let px = 0, py = 0;
    let decoder: any = null, count = 0, shown = -1, busy = false, gone = false;

    const draw = async (i: number) => {
      busy = true;
      try {
        const { image: frame } = await decoder.decode({ frameIndex: i });
        const c = canvas.current;
        if (c && !gone) {
          if (c.width !== frame.displayWidth) { c.width = frame.displayWidth; c.height = frame.displayHeight; }
          const ctx = c.getContext("2d")!;
          ctx.clearRect(0, 0, c.width, c.height);
          ctx.drawImage(frame, 0, 0);
          shown = i;
          setFrames(true);
        }
        frame.close();
      } catch { /* the plain picture stays */ }
      busy = false;
    };

    const Decoder = (window as any).ImageDecoder;
    if (!video && image && Decoder) {
      (async () => {
        const res = await fetch(image);
        const type = res.headers.get("content-type") || "";
        if (!res.ok || !/gif|webp|png/.test(type) || !(await Decoder.isTypeSupported(type))) return;
        const d = new Decoder({ data: await res.arrayBuffer(), type });
        await d.completed;
        await d.tracks.ready;
        if (gone || d.tracks.selectedTrack.frameCount < 2) return d.close();
        decoder = d;
        count = d.tracks.selectedTrack.frameCount;
        draw(0);
        if (!raf) raf = requestAnimationFrame(tick);
      })().catch(() => {});
    }

    let then = 0;
    const tick = (now: number) => {
      const was = at;
      at += (target - at) * 0.14;
      const seconds = then ? Math.max((now - then) / 1000, 0.001) : 1 / 60;
      then = now;
      const want = Math.min(1, (at - was) / seconds / 1600);
      energy += (want - energy) * (want > energy ? 0.18 : 0.05);
      if (stage.current) stage.current.style.transform = `translate(${px}%, ${py + Math.sin(at / 900) * 2}%) scale(${1.08 + Math.sin(at / 700) * 0.02 + energy * 0.09})`;
      // transform and opacity only: the graphics chip does these without repainting
      if (light.current) {
        light.current.style.opacity = String(energy);
        light.current.style.transform = `translateY(${((at / 9) % 200) - 100}%)`;
      }
      const v = clip.current;
      // played faster, not seeked: phones stutter badly when asked to jump to a frame on every step
      if (v) {
        const rate = Math.round((1 + energy * 0.5) * 4) / 4; // 1.5x at most: faster means more frames to decode, which stutters
        if (v.playbackRate !== rate) v.playbackRate = rate;
      }
      if (decoder) {
        target += seconds * 300; // a GIF has no player of its own, so keep it moving
        const i = Math.floor(at / 28) % count;
        if (!busy && i !== shown) draw(i);
      }
      raf = decoder || busy || energy > 0.01 || Math.abs(target - at) > 0.5 ? requestAnimationFrame(tick) : 0;
      if (!raf) {
        then = 0;
        if (v) v.playbackRate = 1;
        if (light.current) light.current.style.opacity = "0";
      }
    };
    const move = (by: number) => {
      target += Math.abs(by);
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const wheel = (e: WheelEvent) => { lastInput = e.timeStamp; move(e.deltaY); };
    const start = (e: TouchEvent) => { touch = e.touches[0].clientY; play(); }; // a phone may refuse until touched
    const drag = (e: TouchEvent) => { lastInput = e.timeStamp; move(touch - e.touches[0].clientY); touch = e.touches[0].clientY; };
    // scrollbar and keyboard scrolling have no wheel or finger to read
    const scroll = (e: Event) => { if (e.timeStamp - lastInput > 200) move(window.scrollY - y); y = window.scrollY; };
    // the picture leans away from the mouse or finger
    const lean = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // a scrolling finger would yank the picture
      px = (0.5 - e.clientX / window.innerWidth) * 2.4;
      py = (0.5 - e.clientY / window.innerHeight) * 2.4;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("pointermove", lean, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", drag, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      decoder?.close();
      window.removeEventListener("pointermove", lean);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", drag);
      window.removeEventListener("scroll", scroll);
    };
  }, [image, video]);

  const fill = "absolute inset-0 h-full w-full object-cover";
  // an expired link must not leave the page blank
  if (dead) return <SireBackdrop />;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[100lvh] overflow-hidden" aria-hidden="true">
      <div ref={stage} className="absolute inset-0 scale-[1.08]">
        {video ? (
          <video ref={clip} src={video} onError={() => setDead(true)} muted loop playsInline preload="auto" className={fill} />
        ) : (
          <>
            <img src={image!} alt="" onError={() => setDead(true)} className={`${fill} ${frames ? "invisible" : ""}`} />
            <canvas ref={canvas} className={`${fill} ${frames ? "" : "invisible"}`} />
          </>
        )}
      </div>
      <div ref={light} className="sl-sweep absolute inset-0 opacity-0" />
    </div>
  );
}
