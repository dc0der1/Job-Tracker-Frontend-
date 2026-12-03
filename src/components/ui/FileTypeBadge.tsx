/** The "PDF" / "DOC" tile in front of a file's name. */
export function FileTypeBadge({ type }: { type: "PDF" | "DOCX" }) {
  return (
    <span
      aria-hidden
      className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${
        type === "PDF" ? "bg-danger-soft text-danger" : "bg-applied text-accent"
      }`}
    >
      {type === "PDF" ? "PDF" : "DOC"}
    </span>
  );
}
