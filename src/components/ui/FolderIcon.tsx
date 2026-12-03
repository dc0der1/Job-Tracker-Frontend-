export function FolderIcon({ className = "text-ink" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={`shrink-0 ${className}`}>
      <path
        d="M2 4.67C2 4.3 2.3 4 2.67 4h3.2l1.33 1.33h6.13c.37 0 .67.3.67.67v5.33c0 .37-.3.67-.67.67H2.67A.67.67 0 0 1 2 11.33V4.67z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
