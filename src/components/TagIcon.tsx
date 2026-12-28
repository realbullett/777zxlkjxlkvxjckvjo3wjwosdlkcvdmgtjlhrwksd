import type { ComponentType } from "react";
import { Braces, Database } from "lucide-react";
import {
  SiC,
  SiCplusplus,
  SiCss,
  SiDart,
  SiDotnet,
  SiGo,
  SiHtml5,
  SiJavascript,
  SiKotlin,
  SiMysql,
  SiOpenjdk,
  SiPhp,
  SiPostgresql,
  SiPython,
  SiRuby,
  SiRust,
  SiSwift,
  SiTypescript,
  SiReact,
  SiNodedotjs,
  SiTailwindcss,
  SiFigma,
  SiBlender,
  SiUnity,
  SiUnrealengine,
  SiRobloxstudio,
  SiLuau,
  SiDavinciresolve,
} from "react-icons/si";

type Icon = ComponentType<{ size?: number; color?: string }>;

// Adobe is not in the icon set, so these get a lettered tile.
const tile = (letters: string): Icon => ({ size = 14, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <rect x="1" y="1" width="22" height="22" rx="5" fill="#0b0b18" stroke={color} strokeWidth="2" />
    <text x="12" y="16.5" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={color}>{letters}</text>
  </svg>
);
const Ps = { Icon: tile("Ps"), color: "#31A8FF" }, Ai = { Icon: tile("Ai"), color: "#FF9A00" }, Pr = { Icon: tile("Pr"), color: "#9999FF" };
const Ae = { Icon: tile("Ae"), color: "#CF96FD" }, Xd = { Icon: tile("Xd"), color: "#FF61F6" };
const Davinci = { Icon: SiDavinciresolve, color: "#e5e7eb" };

const ICON_MAP: Record<string, { Icon: Icon; color: string }> = {
  react: { Icon: SiReact, color: "#61DAFB" },
  nodejs: { Icon: SiNodedotjs, color: "#5FA04E" },
  node: { Icon: SiNodedotjs, color: "#5FA04E" },
  tailwind: { Icon: SiTailwindcss, color: "#06B6D4" },
  figma: { Icon: SiFigma, color: "#F24E1E" },
  blender: { Icon: SiBlender, color: "#E87D0D" },
  unity: { Icon: SiUnity, color: "#e5e7eb" },
  unrealengine: { Icon: SiUnrealengine, color: "#e5e7eb" },
  unreal: { Icon: SiUnrealengine, color: "#e5e7eb" },
  robloxstudio: { Icon: SiRobloxstudio, color: "#00A2FF" },
  luau: { Icon: SiLuau, color: "#00A2FF" },
  lua: { Icon: SiLuau, color: "#00A2FF" },
  photoshop: Ps, ps: Ps,
  illustrator: Ai,
  premierepro: Pr, premiere: Pr,
  aftereffects: Ae, ae: Ae,
  xd: Xd,
  davinciresolve: Davinci, davinci: Davinci,
  javascript: { Icon: SiJavascript, color: "#F7DF1E" },
  js: { Icon: SiJavascript, color: "#F7DF1E" },
  typescript: { Icon: SiTypescript, color: "#3178C6" },
  ts: { Icon: SiTypescript, color: "#3178C6" },
  python: { Icon: SiPython, color: "#3776AB" },
  py: { Icon: SiPython, color: "#3776AB" },
  java: { Icon: SiOpenjdk, color: "#EA2D2E" },
  "c": { Icon: SiC, color: "#A8B9CC" },
  "c++": { Icon: SiCplusplus, color: "#00599C" },
  cpp: { Icon: SiCplusplus, color: "#00599C" },
  "c#": { Icon: SiDotnet, color: "#512BD4" },
  csharp: { Icon: SiDotnet, color: "#512BD4" },
  dotnet: { Icon: SiDotnet, color: "#512BD4" },
  go: { Icon: SiGo, color: "#00ADD8" },
  golang: { Icon: SiGo, color: "#00ADD8" },
  rust: { Icon: SiRust, color: "#dedede" },
  ruby: { Icon: SiRuby, color: "#CC342D" },
  rb: { Icon: SiRuby, color: "#CC342D" },
  php: { Icon: SiPhp, color: "#777BB4" },
  swift: { Icon: SiSwift, color: "#F05138" },
  kotlin: { Icon: SiKotlin, color: "#7F52FF" },
  kt: { Icon: SiKotlin, color: "#7F52FF" },
  html: { Icon: SiHtml5, color: "#E34F26" },
  html5: { Icon: SiHtml5, color: "#E34F26" },
  css: { Icon: SiCss, color: "#663399" },
  css3: { Icon: SiCss, color: "#663399" },
  sql: { Icon: Database, color: "#4287f5" },
  postgresql: { Icon: SiPostgresql, color: "#4169E1" },
  postgres: { Icon: SiPostgresql, color: "#4169E1" },
  mysql: { Icon: SiMysql, color: "#4479A1" },
  dart: { Icon: SiDart, color: "#0175C2" },
  flutter: { Icon: SiDart, color: "#0175C2" },
};

export default function TagIcon({ tag, size = 14 }: { tag: string; size?: number }) {
  const key = tag.trim().toLowerCase();
  const { Icon, color } = ICON_MAP[key] || ICON_MAP[key.replace(/[^a-z0-9+#]/g, "")] || { Icon: Braces, color: "#ffffff66" };
  return <Icon size={size} color={color} />;
}