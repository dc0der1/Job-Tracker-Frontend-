import { FileTypeBadge } from "@/components/ui/FileTypeBadge";
import { FolderIcon } from "@/components/ui/FolderIcon";
import { SectionHeading, SerifAccent } from "./SectionHeading";

const bullets = [
  "Folders for each field or employer",
  "Upload PDF and Word files",
  "Always know which version you sent",
];

const folders = ["Tech internships", "Design roles", "Graduate programs", "General"];

const files = [
  { name: "CV – Software Engineering.pdf", meta: "Updated 2 days ago · 182 KB", type: "PDF" },
  { name: "Personal letter – Spotify.docx", meta: "Used for Spotify · 24 KB", type: "DOCX" },
  { name: "Personal letter – Klarna.docx", meta: "Used for Klarna · 22 KB", type: "DOCX" },
  { name: "CV – English (short).pdf", meta: "Updated 3 weeks ago · 140 KB", type: "PDF" },
] as const;

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0 text-ink">
      <circle cx="10" cy="10" r="10" className="fill-followed" />
      <path
        d="M6 10.2l2.6 2.6L14 7.4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocumentsPreview() {
  return (
    <div
      aria-hidden
      className="flex overflow-hidden rounded-[20px] border border-border bg-surface shadow-[0px_30px_60px_-12px_rgba(23,23,28,0.1)]"
    >
      <div className="hidden w-50 shrink-0 flex-col gap-1 border-r border-border bg-bg px-3 pt-5 sm:flex">
        <p className="px-0 text-[11px] font-bold tracking-[0.88px] text-muted">FOLDERS</p>
        {folders.map((folder, i) => (
          <div
            key={folder}
            className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2.25 text-[13px] font-medium ${
              i === 0 ? "bg-surface text-ink shadow-[0px_1px_3px_0px_rgba(0,0,0,0.06)]" : "text-muted"
            }`}
          >
            <FolderIcon />
            {folder}
          </div>
        ))}
        <p className="px-2.5 pt-2 text-[13px] font-medium text-muted">+ New folder</p>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3.5 p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-base font-bold text-ink">Tech internships</p>
            <p className="text-xs text-muted">4 files</p>
          </div>
          <span className="rounded-[10px] bg-ink px-3.5 py-2.25 text-[13px] font-semibold text-surface">
            + Upload
          </span>
        </div>

        {files.map((file) => (
          <div
            key={file.name}
            className="flex items-center gap-3 rounded-xl border border-border px-3.25 py-2.75"
          >
            <FileTypeBadge type={file.type} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
              <p className="truncate text-xs text-muted">{file.meta}</p>
            </div>
            <span className="text-xs font-bold tracking-[1.2px] text-muted">•••</span>
          </div>
        ))}

        <div className="flex flex-col items-center gap-1 rounded-xl border-[1.5px] border-dashed border-border px-4 py-5 text-center">
          <p className="text-[13px] font-semibold text-ink">Drop a CV or personal letter here</p>
          <p className="text-xs text-muted">PDF or DOCX, up to 10 MB</p>
        </div>
      </div>
    </div>
  );
}

export function Documents() {
  return (
    <section id="documents" className="scroll-mt-6 border-b border-border px-6 py-20 md:px-10 md:py-28 xl:px-30">
      <div className="mx-auto grid max-w-300 items-center gap-12 lg:grid-cols-[460px_1fr] lg:gap-18">
        <div className="flex flex-col gap-7">
          <SectionHeading
            align="left"
            eyebrow="DOCUMENTS"
            title={
              <>
                Every CV and letter, <SerifAccent>one click</SerifAccent> away.
              </>
            }
            description="Keep a folder per industry or per company. Upload tailored CVs and personal letters, then find the exact version you sent when the recruiter calls back."
          />
          <ul className="flex flex-col gap-3">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex items-center gap-2.5 text-[15px] leading-5 font-medium text-ink">
                <CheckIcon />
                {bullet}
              </li>
            ))}
          </ul>
        </div>
        <DocumentsPreview />
      </div>
    </section>
  );
}
