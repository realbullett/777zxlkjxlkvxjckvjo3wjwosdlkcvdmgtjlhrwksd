import { useState } from "react";
import { Plus } from "lucide-react";

const faqs = [
  {
    q: "What is sire.lol?",
    a: "sire.lol is a modern biolink platform designed for creators who value aesthetics and performance. We provide high-speed profile pages and secure file hosting."
  },
  {
    q: "Is sire.lol free?",
    a: "Yes, we offer a lifetime free plan that includes all essential features. For power users, our Premium plan offers advanced customization for a one-time fee."
  },
  {
    q: "Why choose sire.lol?",
    a: "Unlike other tools, sire.lol focuses on a zero-bloat, high-performance experience with intense customization options and a community-driven development cycle."
  },
  {
    q: "Is it safe?",
    a: "Security is our top priority. All links are scanned, and your data is protected by enterprise-grade encryption."
  },
  {
    q: "Can I host files?",
    a: "Premium members can host and share files through sire.lol: up to 10MB each, 10 images or videos and 10 other files."
  },
  {
    q: "How do I customize my page?",
    a: "You get full control over your page layout, colors, fonts, and links through our dashboard. no templates, no limits."
  },
  {
    q: "Is there a mobile app?",
    a: "Not yet. sire.lol works perfectly in any mobile browser and we're working on native apps."
  }
];

export const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="px-6 py-16 sm:py-24">
      <div className="mx-auto max-w-3xl">
        <h2 className="font-display mb-8 text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">Frequently asked</h2>
        <div className="grid gap-2">
          {faqs.map((faq, i) => {
            const open = openIndex === i;
            return (
              <div key={faq.q} className="sl-surface rounded-2xl">
                <h3>
                  <button type="button" id={`faq-q-${i}`} aria-expanded={open} aria-controls={`faq-a-${i}`} onClick={() => setOpenIndex(open ? null : i)} className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-3 text-left text-base font-medium text-white">
                    {faq.q}
                    <Plus size={18} aria-hidden="true" className={`shrink-0 transition-transform ${open ? "rotate-45" : ""}`} />
                  </button>
                </h3>
                <div id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`} hidden={!open} className="px-5 pb-5 text-sm leading-relaxed text-[var(--sl-text-2)]">{faq.a}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
