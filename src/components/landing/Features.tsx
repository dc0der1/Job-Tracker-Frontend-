import Image from "next/image";
import { SectionHeading, SerifAccent } from "./SectionHeading";

const features = [
  {
    title: "Boards for every search",
    body: "Create a Kanban board with a title and a description for each goal, such as summer internships, graduate programs or part-time roles.",
    icon: "/icons/glyph-boards.svg",
    iconBg: "bg-applied",
  },
  {
    title: "Columns that fit your process",
    body: "Every board starts with Applied, Interviewed and Followed up. Rename them, remove them or add your own, like Offer or Rejected.",
    icon: "/icons/glyph-columns.svg",
    iconBg: "bg-interviewed",
  },
  {
    title: "Your documents, organized",
    body: "Make folders and upload your CVs and personal letters, so the right version is ready for every application you send.",
    icon: "/icons/glyph-documents.svg",
    iconBg: "bg-followed",
  },
];

export function Features() {
  return (
    <section
      id="features"
      className="flex scroll-mt-6 flex-col items-center gap-14 border-b border-border bg-surface px-6 py-20 md:px-10 md:py-28 xl:px-30"
    >
      <SectionHeading
        eyebrow="FEATURES"
        title={
          <>
            Everything your job hunt needs, <SerifAccent>nothing</SerifAccent> it doesn’t.
          </>
        }
        description="Three simple building blocks that replace the messy spreadsheet, the scattered notes and the “final_v7.pdf” in your Downloads folder."
      />

      <div className="grid w-full max-w-300 gap-6 md:grid-cols-3">
        {features.map((feature) => (
          <article key={feature.title} className="flex flex-col items-start gap-3.5 rounded-[18px] bg-bg p-7">
            <div className={`flex size-11 items-center justify-center rounded-xl ${feature.iconBg}`}>
              <Image src={feature.icon} alt="" width={22} height={22} className="dark:invert" />
            </div>
            <h3 className="mt-1.5 text-xl font-bold tracking-[-0.2px] text-ink">{feature.title}</h3>
            <p className="text-[15px] leading-[1.6] text-muted">{feature.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
