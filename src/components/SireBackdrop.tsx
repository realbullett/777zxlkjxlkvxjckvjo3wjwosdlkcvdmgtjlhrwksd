// The S from Logo.tsx, both ends extended, drawn huge so the glass has something to blur.
export default function SireBackdrop({ quiet = false }: { quiet?: boolean }) {
  return (
    <div className={`sl-scene ${quiet ? "sl-scene-quiet" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="none">
        <defs>
          <linearGradient id="sl-fold" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="19" y2="21">
            <stop offset="0" stopColor="#3b82f6" /><stop offset=".3" stopColor="#1d4ed8" /><stop offset=".55" stopColor="#0c2360" />
            <stop offset=".8" stopColor="#1e4fc4" /><stop offset="1" stopColor="#0a1a45" />
          </linearGradient>
          <linearGradient id="sl-rim" gradientUnits="userSpaceOnUse" x1="4" y1="3" x2="19" y2="21">
            <stop offset="0" stopColor="#bfdbfe" stopOpacity=".85" /><stop offset=".45" stopColor="#60a5fa" stopOpacity=".15" />
            <stop offset=".75" stopColor="#bfdbfe" stopOpacity=".7" /><stop offset="1" stopColor="#60a5fa" stopOpacity=".1" />
          </linearGradient>
          <path id="sl-s" pathLength={1} d="M40 6H8l-2 2v3l2 2h8l2 2v3l-2 2H-20" />
        </defs>
        <g className="sl-scene-s" strokeLinejoin="round">
          <use href="#sl-s" stroke="#0a1838" strokeWidth="4.6" opacity=".55" />
          <use href="#sl-s" stroke="url(#sl-rim)" strokeWidth="3.64" />
          <use href="#sl-s" stroke="url(#sl-fold)" strokeWidth="3.6" />
          <use href="#sl-s" stroke="#050b1c" strokeWidth="1.9" opacity=".24" />
          <use href="#sl-s" stroke="url(#sl-rim)" strokeWidth="1.33" opacity=".8" />
          <use href="#sl-s" stroke="url(#sl-fold)" strokeWidth="1.3" />
          <use href="#sl-s" className="sl-scene-light" stroke="#bfdbfe" strokeWidth=".09" />
        </g>
      </svg>
    </div>
  );
}
