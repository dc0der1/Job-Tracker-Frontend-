import { FAQ } from "@/lib/faq";
import { SectionHeading, SerifAccent } from "./SectionHeading";

/** Common questions, as native disclosure widgets (readable by search engines when closed). */
export function Faq() {
  return (
    <section
      id="faq"
      className="flex scroll-mt-6 flex-col items-center gap-12 border-b border-border px-6 py-20 md:px-10 md:py-28 xl:px-30"
    >
      <SectionHeading
        eyebrow="FAQ"
        title={
          <>
            Questions, <SerifAccent>answered</SerifAccent>.
          </>
        }
      />
      <div className="flex w-full max-w-200 flex-col divide-y divide-border border-y border-border">
        {FAQ.map((item) => (
          <details key={item.question} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-bold text-ink [&::-webkit-details-marker]:hidden">
              <h3>{item.question}</h3>
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-transform group-open:rotate-45"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </span>
            </summary>
            <p className="pt-3 pr-14 text-[15px] leading-[1.65] text-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
