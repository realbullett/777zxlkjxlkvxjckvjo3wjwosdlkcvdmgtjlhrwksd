export const Features = () => (
  <section className="px-6 py-16 sm:py-24">
    <div className="sl-surface mx-auto grid max-w-6xl items-center gap-8 rounded-[28px] p-6 sm:p-10 lg:grid-cols-[2fr_3fr]">
      <div>
        <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">Ready-made templates</h2>
        <p className="mt-4 text-base leading-relaxed text-[var(--sl-text-2)]">Pick a template, tweak the colors, and make it yours in seconds.</p>
        <p className="mt-3 text-sm leading-relaxed text-[var(--sl-text-2)]">Browse community-made templates or save your own setup as a template. Colors, effects, layout — everything carries over so you never start from scratch.</p>
      </div>
      <img src="/template/template.png" alt="Template preview" width={1108} height={618} loading="lazy" className="h-auto w-full rounded-[20px] border border-white/15" />
    </div>
  </section>
);
