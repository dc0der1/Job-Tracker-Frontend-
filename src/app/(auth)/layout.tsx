import { SerifAccent } from "@/components/landing/SectionHeading";
import { JobCard, type Job } from "@/components/ui/JobCard";
import { Logo } from "@/components/ui/Logo";

const sampleJobs: Job[] = [
  { company: "Spotify", brandColor: "#1db954", title: "Backend Engineer Intern", date: "12 Nov", location: "Stockholm" },
  { company: "Volvo Cars", brandColor: "#1f2a44", title: "UX Design Intern", date: "3 Dec", location: "Gothenburg" },
  { company: "IKEA", brandColor: "#0058a3", title: "Product Manager Trainee", date: "1 Dec", location: "Malmö" },
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-1 bg-bg">
      <aside className="hidden w-[54%] flex-col justify-between gap-12 bg-ink p-14 lg:flex">
        <Logo tone="light" />
        <div aria-hidden className="flex flex-col gap-3 pl-10">
          {sampleJobs.map((job) => (
            <JobCard key={job.company} job={job} className="w-[300px]" />
          ))}
        </div>
        <div className="flex flex-col gap-[14px]">
          <p className="text-[40px] leading-[1.1] font-bold tracking-[-1px] text-surface">
            Your job hunt,
            <br />
            <SerifAccent className="text-accent-light">finally</SerifAccent> in one place.
          </p>
          <p className="max-w-[440px] text-[16px] leading-[1.55] text-on-dark-muted">
            Boards, custom columns and a home for every CV and personal letter.
          </p>
        </div>
      </aside>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="mb-10 self-start lg:hidden">
          <Logo />
        </div>
        {children}
      </main>
    </div>
  );
}
