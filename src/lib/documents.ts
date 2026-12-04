/**
 * Client-safe helpers for the Documents page. Limits and messages mirror
 * DocumentService.java and FolderNameRequest.java in the backend.
 */

export type DocumentType = "PDF" | "DOCX";

/** 10 MB, the backend's limit per file. */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

/** For <input type="file" accept>. */
export const ACCEPTED_FILES =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const FOLDER_NAME_MAX = 50;

/** Per-account limits (DocumentService.MAX_*_PER_USER). */
export const MAX_FILES_PER_USER = 50;
export const MAX_STORAGE_PER_USER = 100 * 1024 * 1024;
export const MAX_FOLDERS_PER_USER = 30;

export const DOCUMENT_MESSAGES = {
  folderNameBlank: "Folder name cannot be blank",
  folderNameLong: "Please make sure your folder name is at most 50 characters.",
  fileMissing: "Please choose a file to upload.",
  fileTooLarge: "Please make sure the file is at most 10 MB.",
  fileWrongType: "Only PDF and DOCX files can be uploaded.",
  fileNameLong: "Please make sure the file name is at most 255 characters.",
} as const;

export function validateFolderName(name: string): string | undefined {
  const trimmed = name.trim();
  if (trimmed.length === 0) return DOCUMENT_MESSAGES.folderNameBlank;
  if (trimmed.length > FOLDER_NAME_MAX) return DOCUMENT_MESSAGES.folderNameLong;
}

/**
 * Quick checks before uploading. The backend checks again, including the
 * file's first bytes, so a renamed file of another type is still rejected.
 */
export function validateFile(file: { name: string; size: number }): string | undefined {
  if (file.size === 0) return DOCUMENT_MESSAGES.fileMissing;
  if (!/\.(pdf|docx)$/i.test(file.name)) return DOCUMENT_MESSAGES.fileWrongType;
  if (file.size > MAX_FILE_SIZE) return DOCUMENT_MESSAGES.fileTooLarge;
  if (file.name.length > 255) return DOCUMENT_MESSAGES.fileNameLong;
}

/** "182 KB", "2.4 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["minute", 60],
  ["hour", 60],
  ["day", 24],
  ["week", 7],
];

/** "just now", "5 minutes ago", "yesterday", "3 weeks ago", then the date. */
export function formatUploaded(iso: string, now = Date.now()): string {
  const then = new Date(iso);
  let value = (now - then.getTime()) / 1000;
  if (value < 60) return "just now";
  value /= 60;
  for (let i = 1; i <= STEPS.length; i++) {
    const [unit] = STEPS[i - 1];
    const next = STEPS[i]?.[1];
    if (next === undefined ? value < 5 : value < next) return relative.format(-Math.floor(value), unit);
    value /= next ?? 1;
  }
  return then.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Where the browser opens or downloads a document (redirects to a short-lived link in file storage). */
export const documentFileHref = (documentId: string) => `/dashboard/documents/file/${documentId}`;
