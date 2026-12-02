import { SectionHeading, SerifAccent } from "./SectionHeading";

const bullets = [
  "Folders for each field or employer",
  "Upload PDF and Word files",
  "Always know which version you sent",
];

const folders = ["Tech internships", "Design roles", "Graduate programs", "General"];

const files = [
  { name: "CV – Software Engineering.pdf", meta: "Updated 2 days ago · 182 KB", type: "PDF" },
  { name: "Personal letter – Spotify.docx", meta: "Used for Spotify · 24 KB", type: "DOC" },
  { name: "Personal letter – Klarna.docx", meta: "Used for Klarna · 22 KB", type: "DOC" },
  { name: "CV – English (short).pdf", meta: "Updated 3 weeks ago · 140 KB", type: "PDF" },
] as const;

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden className="shrink-0">
      <circle cx="10" cy="10" r="10" className="fill-followed" />
      <path
        d="M6 10.2l2.6 2.6L14 7.4"
        stroke="#16181d"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="shrink-0">
      <path
        d="M2 4.67C2 4.3 2.3 4 2.67 4h3.2l1.33 1.33h6.13c.37 0 .67.3.67.67v5.33c0 .37-.3.67-.67.67H2.67A.67.67 0 0 1 2 11.33V4.67z"
        stroke="#16181d"
        strokeWidth="1.2"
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
      <div className="hidden w-[200px] shrink-0 flex-col gap-1 border-r border-border bg-bg px-3 pt-5 sm:flex">
        <p className="px-0 text-[11px] font-bold tracking-[0.88px] text-muted">FOLDERS</p>
        {folders.map((folder, i) => (
          <div
            key={folder}
            className={`flex items-center gap-[10px] rounded-[8px] px-[10px] py-[9px] text-[13px] font-medium ${
              i === 0 ? "bg-surface text-ink shadow-[0px_1px_3px_0px_rgba(0,0,0,0.06)]" : "text-muted"
            }`}
          >
            <FolderIcon />
            {folder}
          </div>
        ))}
        <p className="px-[10px] pt-2 text-[13px] font-medium text-muted">+ New folder</p>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-[14px] p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-[2px]">
            <p className="text-[16px] font-bold text-ink">Tech internships</p>
            <p className="text-[12px] text-muted">4 files</p>
          </div>
          <span className="rounded-[10px] bg-ink px-[14px] py-[9px] text-[13px] font-semibold text-surface">
            + Upload
          </span>
        </div>

        {files.map((file) => (
          <div
            key={file.name}
            className="flex items-center gap-3 rounded-[12px] border border-border px-[13px] py-[11px]"
          >
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-[8px] text-[10px] font-bold ${
                file.type === "PDF" ? "bg-[#fbe3e0] text-danger" : "bg-applied text-accent"
              }`}
            >
              {file.type}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <p className="truncate text-[14px] font-semibold text-ink">{file.name}</p>
              <p className="truncate text-[12px] text-muted">{file.meta}</p>
            </div>
            <span className="text-[12px] font-bold tracking-[1.2px] text-muted">•••</span>
          </div>
        ))}

        <div className="flex flex-col items-center gap-1 rounded-[12px] border-[1.5px] border-dashed border-border px-4 py-5 text-center">
          <p className="text-[13px] font-semibold text-ink">Drop a CV or personal letter here</p>
          <p className="text-[12px] text-muted">PDF or DOCX, up to 10 MB</p>
        </div>
      </div>
    </div>
  );
}

export function Documents() {
  return (
    <section id="documents" className="scroll-mt-6 border-b border-border px-6 py-20 md:px-10 md:py-28 xl:px-[120px]">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[460px_1fr] lg:gap-[72px]">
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
              <li key={bullet} className="flex items-center gap-[10px] text-[15px] leading-5 font-medium text-ink">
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
