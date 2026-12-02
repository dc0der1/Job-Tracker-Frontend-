import { Button } from "@/components/ui/Button";
import { BoardPreview } from "./BoardPreview";
import { SerifAccent } from "./SectionHeading";

export function Hero() {
  return (
    <section className="flex flex-col items-center gap-7 px-6 pt-12 md:px-10 md:pt-[72px] xl:px-[120px]">
      <div className="flex items-center gap-2 rounded-full border border-border bg-surface py-[6px] pr-[14px] pl-[6px]">
        <span className="rounded-full bg-accent-soft px-2 py-[2px] text-[12px] font-bold text-accent">
          New
        </span>
        <span className="text-[13px] font-medium text-muted">Built for students and job seekers</span>
      </div>

      <h1 className="text-center text-[44px] leading-[1.04] font-bold tracking-[-0.035em] text-ink sm:text-[56px] lg:text-[72px]">
        Track every application,
        <br />
        <SerifAccent className="text-accent">without</SerifAccent> the spreadsheet.
      </h1>

      <p className="max-w-[680px] text-center text-[17px] leading-[1.55] text-muted md:text-[19px]">
        Organize your job and internship hunt on Kanban boards. Move roles from Applied to Interviewed
        to Followed up, shape the columns your way, and keep every CV and personal letter in one tidy
        folder.
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <Button href="/signup" size="lg">
          Create free account
        </Button>
        <Button href="/login" variant="secondary" size="lg">
          Log in
        </Button>
      </div>

      <p className="text-center text-[13px] font-medium whitespace-pre-wrap text-muted">
        {"Free to use  ·  No credit card  ·  Set up in under a minute"}
      </p>

      <div className="w-full max-w-[1200px] pt-7 pb-24">
        <BoardPreview />
      </div>
    </section>
  );
}
