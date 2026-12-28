import { FireEffect, HeartsEffect, MatrixEffect, RainEffect, SnowEffect, StarsEffect, WavesEffect } from "../components/BackgroundEffect";

export const SKIES = { Stars: StarsEffect, Rain: RainEffect, Snow: SnowEffect, Matrix: MatrixEffect, Fire: FireEffect, Hearts: HeartsEffect, Waves: WavesEffect };
export type Look = { sky: keyof typeof SKIES; fx: string; face: string; color: string };
export const LOOKS: Record<string, Look> = {
  Midnight: { sky: "Stars", fx: "glow", face: "Unbounded", color: "#60a5fa" },
  Downpour: { sky: "Rain", fx: "scramble", face: "Orbitron", color: "#38bdf8" },
  Terminal: { sky: "Matrix", fx: "magnet", face: "Space Mono", color: "#34d399" },
  Ember: { sky: "Fire", fx: "wave", face: "Bebas Neue", color: "#fb923c" },
  Crush: { sky: "Hearts", fx: "sparkle", face: "Pacifico", color: "#f472b6" },
  Frost: { sky: "Snow", fx: "wave", face: "Cinzel", color: "#bfdbfe" },
};
