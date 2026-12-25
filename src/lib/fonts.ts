export const FONTS = [
  { name: "Inter", family: "'Inter', sans-serif" },
  { name: "DM Sans", family: "'DM Sans', sans-serif" },
  { name: "Playfair Display", family: "'Playfair Display', serif" },
  { name: "Cinzel", family: "'Cinzel', serif" },
  { name: "Orbitron", family: "'Orbitron', sans-serif" },
  { name: "Pacifico", family: "'Pacifico', cursive" },
  { name: "Bebas Neue", family: "'Bebas Neue', sans-serif" },
  { name: "Unbounded", family: "'Unbounded', sans-serif" },
  { name: "Space Mono", family: "'Space Mono', monospace" },
  { name: "Bricolage Grotesque", family: "'Bricolage Grotesque', sans-serif" },
  { name: "Instrument Sans", family: "'Instrument Sans', sans-serif" },
  { name: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', sans-serif" },
];
export const CUSTOM_FONT_NAME = "Custom";
export const CUSTOM_FONT_FAMILY = "'SireCustomFont', sans-serif";

export function FontFormatFor(filename: string | undefined | null): string | null {
  const ext = String(filename || "").trim().toLowerCase().split(".").pop() || "";
  if (ext === "ttf") return "truetype";
  if (ext === "otf") return "opentype";
  if (ext === "woff") return "woff";
  if (ext === "woff2") return "woff2";
  return null;
}

export function ToSameOriginUrl(url: string): string {
  const U = String(url || "");
  const M = U.match(/^https?:\/\/(?:www\.)?sire\.lol(\/.*)$/i);
  return M ? M[1] : U;
}

export function CustomFontFace(url: string, filename: string | undefined | null): string {
  // encoded so a saved address cannot close the url('...') and add CSS of its own
  const Src = ToSameOriginUrl(url).replace(/['"\\()<>\s]/g, (c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`);
  const fmt = FontFormatFor(filename);
  return `@font-face { font-family: 'SireCustomFont'; src: url('${Src}')${fmt ? ` format('${fmt}')` : ""}; font-display: swap; }`;
}
export function ResolveFontFamily(name: string | undefined | null, hasCustom: boolean) {
  if (name === CUSTOM_FONT_NAME && hasCustom) return CUSTOM_FONT_FAMILY;
  return FONTS.find(f => f.name === (name || "Inter"))?.family || "'Inter', sans-serif";
}
