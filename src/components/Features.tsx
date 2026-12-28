// A numbered index rather than a grid of icon cards: big names, hairlines, one line each.
const ROWS: [string, string][] = [
  ["Discord", "Your live status and what you're playing, plus a join card for your server."],
  ["Music", "A song that plays when someone opens your page."],
  ["Roblox", "Your avatar, RAP and limiteds."],
  ["GitHub", "Repos and followers, straight from your profile."],
  ["Twitch", "Shows when you're live and links to your channel."],
  ["Files", "Upload a file and share it under your own link."],
];

export const Features = () => (
  <section className="px-4 py-16 sm:px-8 sm:py-28">
    <h2 className="font-mono text-xs font-normal text-[var(--sl-text-3)]">What a page can hold</h2>
    <ol className="mt-6 border-t border-white/10">
      {ROWS.map(([name, text], i) => (
        <li key={name} className="group grid grid-cols-[3rem_1fr] items-baseline gap-x-4 border-b border-white/10 py-6 transition-colors hover:bg-blue-500/[.07] sm:grid-cols-[6rem_1fr_minmax(0,22rem)] sm:py-9">
          <span aria-hidden="true" className="font-mono text-xs text-blue-400">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="font-display text-3xl font-normal tracking-[-0.025em] text-white transition-transform group-hover:translate-x-3 motion-reduce:transform-none sm:text-6xl">{name}</h3>
          <p className="max-sm:col-start-2 max-sm:mt-2 text-sm leading-relaxed text-[var(--sl-text-2)]">{text}</p>
        </li>
      ))}
    </ol>
    <img src="/template/template.png" alt="Community templates" width={1108} height={618} loading="lazy" className="mt-16 h-auto w-full max-w-4xl rounded-xl border border-white/10 sm:ml-[7rem] sm:w-[calc(100%-7rem)]" />
    <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--sl-text-2)] sm:ml-[7rem]">Start from a community template or save your own. Colors, effects and layout carry over.</p>
  </section>
);
