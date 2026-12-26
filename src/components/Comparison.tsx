import { Check, X } from "lucide-react";

const ROWS: [string, boolean][] = [
  ["Biolink page", true],
  ["Custom colors & fonts", true],
  ["Free background effects", true],
  ["Entry screens, music & cursor effects", true],
  ["SEO & custom meta", true],
  ["Premium background effects", false],
  ["Premium name effects", false],
  ["Media host (images & videos)", false],
  ["File host (any file)", false],
  ["Exclusive premium badge", false],
];

const Mark = ({ on }: { on: boolean }) => (
  <>
    {on ? <Check size={18} aria-hidden="true" className="mx-auto text-white" /> : <X size={18} aria-hidden="true" className="mx-auto text-white/40" />}
    <span className="sr-only">{on ? "Included" : "Not included"}</span>
  </>
);

export const Comparison = () => (
  <section className="px-6 py-16 sm:py-24">
    <div className="mx-auto max-w-3xl">
      <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">Free vs premium</h2>
      <p className="mt-3 text-base text-[var(--sl-text-2)]">Everything you need is free. Premium just makes it prettier.</p>
      <div className="sl-surface mt-8 overflow-hidden rounded-[20px]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="p-4 font-semibold text-white">Feature</th>
              <th scope="col" className="w-20 p-4 text-center font-semibold text-white sm:w-28">Free</th>
              <th scope="col" className="w-24 bg-blue-600/15 p-4 text-center font-semibold text-white sm:w-28">Premium</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([feature, free]) => (
              <tr key={feature} className="border-t border-[var(--sl-line)]">
                <th scope="row" className="p-4 font-normal text-[var(--sl-text-2)]">{feature}</th>
                <td className="p-4 text-center"><Mark on={free} /></td>
                <td className="bg-blue-600/15 p-4 text-center"><Mark on /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </section>
);
