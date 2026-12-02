import { SectionHeading, SerifAccent } from "./SectionHeading";

const steps = [
  {
    number: "01",
    title: "Create a board",
    body: "Sign up, name your board and add a short description of what you are applying for.",
  },
  {
    number: "02",
    title: "Shape your columns",
    body: "Keep Applied, Interviewed and Followed up, or rename, remove and add columns until it matches your process.",
  },
  {
    number: "03",
    title: "Track and attach",
    body: "Add a card for each job, drag it forward as things progress and link the CV and letter you used.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="flex scroll-mt-6 flex-col items-center gap-14 border-b border-border bg-surface px-6 py-20 md:px-10 md:py-28 xl:px-[120px]"
    >
      <SectionHeading
        eyebrow="HOW IT WORKS"
        title={
          <>
            From first application to offer, in <SerifAccent>three</SerifAccent> steps.
          </>
        }
      />

      <ol className="grid w-full max-w-[1200px] gap-10 md:grid-cols-3 md:gap-6">
        {steps.map((step) => (
          <li key={step.number} className="flex flex-col gap-3 border-t-2 border-ink pt-6">
            <span className="text-[15px] font-bold text-accent">{step.number}</span>
            <h3 className="text-[22px] font-bold tracking-[-0.22px] text-ink">{step.title}</h3>
            <p className="text-[15px] leading-[1.6] text-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
