import { Button } from "@/components/ui/Button";
import { SerifAccent } from "./SectionHeading";

export function FinalCta() {
  return (
    <section className="px-6 pt-20 pb-16 md:px-10 md:pt-28 md:pb-24 xl:px-30">
      <div className="mx-auto flex max-w-300 flex-col items-center gap-6 rounded-[28px] bg-panel px-6 py-16 text-center md:px-16 md:py-22">
        <h2 className="text-[38px] leading-[1.06] font-bold tracking-[-0.03em] text-on-panel md:text-[56px]">
          Your next offer starts
          <br />
          with <SerifAccent className="text-accent-light">one board</SerifAccent>.
        </h2>
        <p className="max-w-150 text-[17px] leading-[1.55] text-on-dark-muted md:text-lg">
          Create a free account to build boards, customize columns and store your documents. Already
          have one? Log in and pick up where you left off.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button href="/signup" variant="inverse" size="lg">
            Create free account
          </Button>
          <Button href="/login" variant="outline-dark" size="lg">
            Log in →
          </Button>
        </div>
      </div>
    </section>
  );
}
