"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type DragEvent, type HTMLAttributes } from "react";
import {
  completeUpload,
  createFolder,
  deleteDocument,
  deleteDocuments,
  deleteFolder,
  deleteFolders,
  moveDocument,
  renameFolder,
  startUpload,
  type DocumentActionResult,
} from "@/actions/documents";
import type { DocumentResponse, FolderResponse } from "@/lib/api";
import { formatStorageLimit, type PlanId } from "@/lib/plans";
import {
  ACCEPTED_FILES,
  FOLDER_NAME_MAX,
  documentFileHref,
  formatFileSize,
  formatUploaded,
  validateFile,
  validateFolderName,
} from "@/lib/documents";
import { useRefreshOnReturn } from "@/lib/useRefreshOnReturn";
import { ActionMenu } from "@/components/ui/ActionMenu";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FileTypeBadge } from "@/components/ui/FileTypeBadge";
import { FolderIcon } from "@/components/ui/FolderIcon";
import { LockIcon } from "@/components/ui/LockIcon";
import { ListActionButton, SelectionBar } from "@/components/ui/SelectionBar";
import { NameField } from "@/components/ui/NameField";
import { MoveDocumentDialog } from "./MoveDocumentDialog";

type DialogState =
  | { kind: "delete-folder"; folder: FolderResponse }
  | { kind: "delete-document"; document: DocumentResponse }
  | { kind: "move-document"; document: DocumentResponse }
  | { kind: "delete-folders"; folders: FolderResponse[]; all: boolean }
  | { kind: "delete-documents"; documents: DocumentResponse[]; folderName: string; all: boolean }
  | null;

/** A row with a checkbox, for choosing folders or files to delete. */
function SelectableRow({
  checked,
  onToggle,
  icon,
  label,
  detail,
  compact = false,
}: {
  checked: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  label: string;
  detail?: string;
  compact?: boolean;
}) {
  return (
    <li>
      <label
        className={`flex cursor-pointer items-center gap-2.5 transition-colors ${
          compact
            ? `rounded-lg py-2.25 pr-2 pl-2.5 text-[13px] font-medium ${checked ? "bg-surface text-ink" : "text-muted hover:bg-subtle hover:text-ink"}`
            : `rounded-xl border px-3.25 py-2.75 ${checked ? "border-accent bg-accent-soft/40" : "border-border bg-surface hover:border-muted/40"}`
        }`}
      >
        <input type="checkbox" checked={checked} onChange={onToggle} className="size-4 shrink-0 accent-accent" />
        {icon}
        <span className={`min-w-0 flex-1 truncate ${compact ? "" : "text-sm font-semibold text-ink"}`}>{label}</span>
        {detail && <span className="shrink-0 text-xs text-muted">{detail}</span>}
      </label>
    </li>
  );
}

const toggled = (set: Set<string>, id: string) => {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
};

/** Feedback after moving a file: where it went (with a way there), or why it couldn't. */
type Notice = { kind: "moved"; text: string; folderId: string } | { kind: "error"; text: string } | null;

/** Marks a drag as one of our files (not a file from the computer). */
const DOCUMENT_DRAG_TYPE = "application/x-trackr-document";

const UPLOAD_FAILED = "Couldn’t upload this file. Please try again.";

/**
 * Uploads one file: the backend checks it and hands out a short-lived URL, the
 * browser sends the file straight to file storage, then the backend saves it.
 */
async function sendFile(folderId: string, file: File): Promise<DocumentActionResult<DocumentResponse>> {
  const ticket = await startUpload(folderId, { name: file.name, size: file.size });
  if (!ticket.ok) return ticket;
  const { url, headers, documentId } = ticket.data;
  try {
    const response = await fetch(url, { method: "PUT", headers, body: file });
    if (!response.ok) return { ok: false, error: UPLOAD_FAILED };
  } catch {
    return { ok: false, error: UPLOAD_FAILED };
  }
  return completeUpload(folderId, documentId, file.name);
}

/** A file being uploaded, or one that couldn't be. */
type Upload = { key: string; folderId: string; name: string; error?: string };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** PDFs open in a new tab; DOCX files download (browsers can't show them). */
function openDocument(document: DocumentResponse) {
  const href = documentFileHref(document.documentId);
  if (document.type === "PDF") window.open(href, "_blank", "noopener");
  else window.location.assign(href);
}

type DropHandlers = Pick<
  HTMLAttributes<HTMLElement>,
  "onDragEnter" | "onDragOver" | "onDragLeave" | "onDrop"
>;

function FolderItem({
  folder,
  selected,
  onSelect,
  onRename,
  onDelete,
  dropTarget,
  dropHandlers,
}: {
  folder: FolderResponse;
  selected: boolean;
  onSelect: () => void;
  onRename: () => void;
  onDelete: () => void;
  /** A file is being dragged over this folder. */
  dropTarget: boolean;
  dropHandlers: DropHandlers;
}) {
  return (
    <li className="group relative" {...dropHandlers}>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        className={`flex w-full items-center gap-2.5 rounded-lg py-2.25 pr-9 pl-2.5 text-left text-[13px] font-medium transition-colors ${
          dropTarget
            ? "bg-accent-soft text-ink ring-2 ring-accent"
            : selected
              ? "bg-surface text-ink shadow-[0px_1px_3px_0px_rgba(0,0,0,0.06)]"
              : "text-muted hover:bg-subtle hover:text-ink"
        }`}
      >
        <FolderIcon />
        <span className="truncate">{folder.name}</span>
        {folder.locked && <LockIcon label="Locked" />}
      </button>
      {/* Always shown on the open folder; on the others when hovered or focused. */}
      <div
        className={`absolute top-1/2 right-1 z-10 -translate-y-1/2 has-aria-expanded:z-30 has-aria-expanded:opacity-100 ${
          selected ? "" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
        }`}
      >
        <ActionMenu
          label={`${folder.name} folder options`}
          actions={[
            ...(folder.locked ? [] : [{ label: "Rename folder", onSelect: onRename }]),
            { label: "Delete folder", onSelect: onDelete, danger: true },
          ]}
        />
      </div>
    </li>
  );
}

function DocumentRow({
  document,
  onDelete,
  onMove,
  dragging,
  onDragStart,
  onDragEnd,
}: {
  document: DocumentResponse;
  onDelete: () => void;
  /** Omitted when there's no other folder to move to. */
  onMove?: () => void;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const isPdf = document.type === "PDF";
  if (document.locked) {
    return (
      <li className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-bg px-3.25 py-2.75">
        <FileTypeBadge type={document.type} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-muted">
            <span className="truncate">{document.fileName}</span>
            <LockIcon label="Locked" />
          </p>
          <p className="truncate text-xs text-muted" suppressHydrationWarning>
            Locked on the free plan · {formatFileSize(document.size)}
          </p>
        </div>
        <ActionMenu
          label={`${document.fileName} options`}
          actions={[
            // The owner can always take a copy of a locked file.
            { label: isPdf ? "Open" : "Download", onSelect: () => openDocument(document) },
            { label: "Delete file", onSelect: onDelete, danger: true },
          ]}
        />
      </li>
    );
  }
  return (
    // Drag a row onto a folder in the sidebar to move it there.
    <li
      draggable={onMove !== undefined}
      onDragStart={(e) => {
        e.dataTransfer.setData(DOCUMENT_DRAG_TYPE, document.documentId);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`relative flex items-center gap-3 rounded-xl border border-border bg-surface px-3.25 py-2.75 transition-[border-color,opacity] hover:border-muted/40 has-focus-visible:ring-2 has-focus-visible:ring-accent ${
        dragging ? "opacity-40" : ""
      }`}
    >
      <FileTypeBadge type={document.type} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* The link's ::after covers the row, so clicking anywhere opens the file. */}
        <a
          href={documentFileHref(document.documentId)}
          target={isPdf ? "_blank" : undefined}
          rel={isPdf ? "noopener" : undefined}
          title={isPdf ? "Open" : "Download"}
          // So dragging the row moves the file instead of dragging the link.
          draggable={false}
          className="truncate text-sm font-semibold text-ink after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none"
        >
          {document.fileName}
        </a>
        {/* "2 days ago" can differ by a minute between the server and the browser. */}
        <p className="truncate text-xs text-muted" suppressHydrationWarning>
          Uploaded {formatUploaded(document.uploadedAt)} · {formatFileSize(document.size)}
        </p>
      </div>
      <ActionMenu
        label={`${document.fileName} options`}
        className="relative z-10"
        actions={[
          { label: isPdf ? "Open" : "Download", onSelect: () => openDocument(document) },
          ...(onMove ? [{ label: "Move to folder…", onSelect: onMove }] : []),
          { label: "Delete file", onSelect: onDelete, danger: true },
        ]}
      />
    </li>
  );
}

/** What the account's plan allows, from /api/account. */
export type StorageLimits = { plan: PlanId; maxFiles: number; maxStorage: number };

/** How much of the account's storage is used, e.g. "12.3 MB of 50 MB · 3 of 20 files". */
function StorageUsage({ folders, limits }: { folders: FolderResponse[]; limits: StorageLimits }) {
  // Locked files don't count toward the plan.
  const documents = folders.flatMap((f) => f.documents).filter((d) => !d.locked);
  const used = documents.reduce((sum, d) => sum + d.size, 0);
  const share = Math.min(1, Math.max(used / limits.maxStorage, documents.length / limits.maxFiles));
  const nearlyFull = share >= 0.9;
  return (
    <div className="mt-auto flex flex-col gap-1.5 px-2.5 pt-5">
      <div
        role="meter"
        aria-label="Storage used"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share * 100)}
        className="h-1.5 overflow-hidden rounded-full bg-subtle"
      >
        <div
          className={`h-full rounded-full ${nearlyFull ? "bg-danger" : "bg-accent"}`}
          style={{ width: `${Math.max(share * 100, used > 0 ? 2 : 0)}%` }}
        />
      </div>
      <p className="text-xs text-muted">
        {formatFileSize(used)} of {formatStorageLimit(limits.maxStorage)} · {documents.length} of {limits.maxFiles} files
      </p>
      {limits.plan === "FREE" && (
        <Link href="/dashboard/plan" className="text-xs font-semibold text-accent hover:underline">
          Need more space?
        </Link>
      )}
    </div>
  );
}

/** The user's folders of CVs and personal letters: create, rename and delete folders; upload, open and delete files. */
export function DocumentsView({
  folders: initialFolders,
  initialFolderId,
  limits,
}: {
  folders: FolderResponse[];
  /** From ?folder=, so a reload keeps the same folder open. */
  initialFolderId?: string;
  /** The plan's storage limits; the usage meter is left out if they couldn't be loaded. */
  limits?: StorageLimits;
}) {
  const [folders, setFolders] = useState(initialFolders);
  const [selectedId, setSelectedId] = useState(initialFolderId);
  const [creating, setCreating] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  /** Chosen folders / files while choosing several to delete; null when not choosing. */
  const [selectedFolders, setSelectedFolders] = useState<Set<string> | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Set<string> | null>(null);
  /** The file being dragged towards a folder, and the folder it's over. */
  const [draggingDoc, setDraggingDoc] = useState<DocumentResponse | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadSeq = useRef(0);

  // Coming back to this page re-fetches the folders; take the fresh list when it arrives.
  useRefreshOnReturn();
  const [source, setSource] = useState(initialFolders);
  if (initialFolders !== source) {
    setSource(initialFolders);
    setFolders(initialFolders);
  }

  // Don't leave dialogs or fields open on a page Next.js hides on navigation.
  useLayoutEffect(
    () => () => {
      setDialog(null);
      setCreating(false);
      setRenamingId(null);
      setSelectedFolders(null);
      setSelectedFiles(null);
    },
    [],
  );

  const selected = folders.find((f) => f.folderId === selectedId) ?? folders[0] ?? null;
  /** Files can only be moved into folders that aren't locked. */
  const moveTargets = folders.filter((f) => !f.locked);
  const pending = uploads.filter((u) => !u.error && u.folderId === selected?.folderId);
  const failed = uploads.filter((u) => u.error && u.folderId === selected?.folderId);

  function selectFolder(folderId: string) {
    setSelectedId(folderId);
    setRenamingId(null);
    setNotice(null);
    setSelectedFiles(null);
    // Keep the open folder in the URL (Next.js keeps its router in sync with this).
    window.history.replaceState(null, "", `?folder=${folderId}`);
  }

  const updateFolder = (folderId: string, change: (folder: FolderResponse) => FolderResponse) =>
    setFolders((prev) => prev.map((f) => (f.folderId === folderId ? change(f) : f)));

  // ---- Folders ----

  async function handleCreateFolder(name: string): Promise<string | null> {
    const result = await createFolder(name);
    if (!result.ok) return result.error;
    setFolders((prev) => [...prev, result.data]);
    setCreating(false);
    selectFolder(result.data.folderId);
    return null;
  }

  async function handleRenameFolder({ folderId, name: current }: FolderResponse, name: string): Promise<string | null> {
    if (name === current) {
      setRenamingId(null); // nothing changed, e.g. clicked away
      return null;
    }
    const result = await renameFolder(folderId, name);
    if (!result.ok) return result.error;
    updateFolder(folderId, (f) => ({ ...f, name: result.data.name }));
    setRenamingId(null);
    return null;
  }

  async function confirmDeleteFolder(): Promise<string | null> {
    if (dialog?.kind !== "delete-folder") return null;
    const { folderId } = dialog.folder;
    const result = await deleteFolder(folderId);
    if (!result.ok) return result.error;
    setFolders((prev) => prev.filter((f) => f.folderId !== folderId));
    setUploads((prev) => prev.filter((u) => u.folderId !== folderId));
    setNotice(null);
    setDialog(null);
    return null;
  }

  async function confirmDeleteFolders(): Promise<string | null> {
    if (dialog?.kind !== "delete-folders") return null;
    const ids = dialog.folders.map((f) => f.folderId);
    const result = await deleteFolders(ids);
    if (!result.ok) return result.error;
    const gone = new Set(ids);
    setFolders((prev) => prev.filter((f) => !gone.has(f.folderId)));
    setUploads((prev) => prev.filter((u) => !gone.has(u.folderId)));
    setSelectedFolders(null);
    setSelectedFiles(null);
    setNotice(null);
    setDialog(null);
    return null;
  }

  async function confirmDeleteDocuments(): Promise<string | null> {
    if (dialog?.kind !== "delete-documents") return null;
    const ids = dialog.documents.map((d) => d.documentId);
    const result = await deleteDocuments(ids);
    if (!result.ok) return result.error;
    const gone = new Set(ids);
    setFolders((prev) => prev.map((f) => ({ ...f, documents: f.documents.filter((d) => !gone.has(d.documentId)) })));
    setSelectedFiles(null);
    setNotice(null);
    setDialog(null);
    return null;
  }

  // ---- Files ----

  /** Uploads one file at a time into the open folder; each shows as "Uploading…" until it's saved. */
  async function uploadFiles(files: File[]) {
    if (!selected || selected.locked || files.length === 0) return;
    const { folderId } = selected;
    const queued = files.map((file) => ({ file, key: `upload-${++uploadSeq.current}`, error: validateFile(file) }));
    setUploads((prev) => [
      // A new upload clears the previous errors.
      ...prev.filter((u) => !u.error),
      ...queued.map(({ key, file, error }) => ({ key, folderId, name: file.name, error })),
    ]);

    for (const { file, key, error } of queued) {
      if (error) continue;
      let result: DocumentActionResult<DocumentResponse>;
      try {
        result = await sendFile(folderId, file);
      } catch {
        result = { ok: false, error: UPLOAD_FAILED };
      }
      if (result.ok) {
        const document = result.data;
        updateFolder(folderId, (f) => ({ ...f, documents: [document, ...f.documents] }));
        setUploads((prev) => prev.filter((u) => u.key !== key));
      } else {
        const message = result.error;
        setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, error: message } : u)));
      }
    }
  }

  /**
   * Moves a file to another folder: shown there right away, put back if saving
   * fails. Resolves to an error message, or null when moved.
   */
  async function moveTo(document: DocumentResponse, folderId: string): Promise<string | null> {
    const from = document.folderId;
    const target = folders.find((f) => f.folderId === folderId);
    if (!target || folderId === from) return null;

    const byNewest = (a: DocumentResponse, b: DocumentResponse) => b.uploadedAt.localeCompare(a.uploadedAt);
    const place = (doc: DocumentResponse, into: string) =>
      setFolders((prev) =>
        prev.map((f) => {
          const without = f.documents.filter((d) => d.documentId !== doc.documentId);
          return f.folderId === into ? { ...f, documents: [...without, doc].sort(byNewest) } : { ...f, documents: without };
        }),
      );

    place({ ...document, folderId }, folderId);
    setNotice(null);
    const result = await moveDocument(document.documentId, folderId);
    if (!result.ok) {
      place(document, from);
      setNotice({ kind: "error", text: `Couldn’t move “${document.fileName}”. ${result.error}` });
      return result.error;
    }
    place(result.data, folderId);
    setNotice({ kind: "moved", text: `Moved “${document.fileName}” to ${target.name}.`, folderId });
    return null;
  }

  async function confirmMove(folderId: string): Promise<string | null> {
    if (dialog?.kind !== "move-document") return null;
    const failure = await moveTo(dialog.document, folderId);
    if (failure) setNotice(null); // the dialog shows the error itself
    else setDialog(null);
    return failure;
  }

  /** Drop targets for files dragged from the list onto a folder. */
  function folderDropHandlers(folder: FolderResponse): DropHandlers {
    const accepts = (e: DragEvent) =>
      draggingDoc !== null &&
      !folder.locked &&
      draggingDoc.folderId !== folder.folderId &&
      e.dataTransfer.types.includes(DOCUMENT_DRAG_TYPE);
    return {
      onDragEnter: (e) => {
        if (accepts(e)) setDropTargetId(folder.folderId);
      },
      onDragOver: (e) => {
        if (!accepts(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setDropTargetId(folder.folderId);
      },
      onDragLeave: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDropTargetId((id) => (id === folder.folderId ? null : id));
        }
      },
      onDrop: (e) => {
        if (!accepts(e) || !draggingDoc) return;
        e.preventDefault();
        const document = draggingDoc;
        setDraggingDoc(null);
        setDropTargetId(null);
        void moveTo(document, folder.folderId);
      },
    };
  }

  async function confirmDeleteDocument(): Promise<string | null> {
    if (dialog?.kind !== "delete-document") return null;
    const { documentId, folderId } = dialog.document;
    const result = await deleteDocument(documentId);
    if (!result.ok) return result.error;
    updateFolder(folderId, (f) => ({ ...f, documents: f.documents.filter((d) => d.documentId !== documentId) }));
    setDialog(null);
    return null;
  }

  // ---- Drag and drop from the computer ----

  const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");

  function onDragOver(e: DragEvent<HTMLElement>) {
    if (!selected || selected.locked || !hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setDragOver(true);
  }

  function onDragLeave(e: DragEvent<HTMLElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false);
  }

  function onDrop(e: DragEvent<HTMLElement>) {
    if (!selected || selected.locked || !hasFiles(e)) return;
    e.preventDefault();
    setDragOver(false);
    void uploadFiles(Array.from(e.dataTransfer.files));
  }

  const newFolderField = (
    <NameField
      label="New folder"
      submitLabel="Create folder"
      validate={validateFolderName}
      maxLength={FOLDER_NAME_MAX}
      placeholder="e.g. Tech internships"
      onSubmit={handleCreateFolder}
      onCancel={() => setCreating(false)}
    />
  );

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] font-bold tracking-[-0.4px] text-ink">Documents</h1>
        <p className="text-sm text-muted">
          Keep your CVs and personal letters in folders, like one per field or employer.
        </p>
      </div>

      <div className="flex flex-1 flex-col rounded-[20px] border border-border bg-surface md:flex-row">
        {/* ---- Folders ---- */}
        <nav
          aria-label="Folders"
          className="flex shrink-0 flex-col gap-1 rounded-t-[20px] border-b border-border bg-bg px-3 py-5 md:w-60 md:rounded-l-[20px] md:rounded-tr-none md:border-r md:border-b-0"
        >
          <div className="flex min-h-7 items-center justify-between gap-1 pl-2.5">
            <p className="text-[11px] font-bold tracking-[0.88px] text-muted">FOLDERS</p>
            {folders.length > 0 && !selectedFolders && (
              <div className="flex">
                <ListActionButton small onClick={() => setSelectedFolders(new Set())}>
                  Select
                </ListActionButton>
                <ListActionButton
                  small
                  danger
                  onClick={() => setDialog({ kind: "delete-folders", folders, all: true })}
                >
                  Delete all
                </ListActionButton>
              </div>
            )}
          </div>
          {selectedFolders && (
            <SelectionBar
              compact
              selected={selectedFolders.size}
              total={folders.length}
              noun="folders"
              onSelectAll={() => setSelectedFolders(new Set(folders.map((f) => f.folderId)))}
              onSelectNone={() => setSelectedFolders(new Set())}
              onDelete={() =>
                setDialog({
                  kind: "delete-folders",
                  folders: folders.filter((f) => selectedFolders.has(f.folderId)),
                  all: false,
                })
              }
              onCancel={() => setSelectedFolders(null)}
            />
          )}
          <ul className="flex flex-col gap-1">
            {folders.map((folder) =>
              selectedFolders ? (
                <SelectableRow
                  key={folder.folderId}
                  compact
                  checked={selectedFolders.has(folder.folderId)}
                  onToggle={() => setSelectedFolders((prev) => toggled(prev ?? new Set(), folder.folderId))}
                  icon={folder.locked ? <LockIcon label="Locked" /> : <FolderIcon />}
                  label={folder.name}
                />
              ) :
              renamingId === folder.folderId ? (
                <li key={folder.folderId} className="px-1 py-1">
                  <NameField
                    variant="inline"
                    label={`Rename ${folder.name} folder`}
                    submitLabel="Save"
                    initialValue={folder.name}
                    validate={validateFolderName}
                    maxLength={FOLDER_NAME_MAX}
                    placeholder="Folder name"
                    onSubmit={(name) => handleRenameFolder(folder, name)}
                    onCancel={() => setRenamingId(null)}
                  />
                </li>
              ) : (
                <FolderItem
                  key={folder.folderId}
                  folder={folder}
                  selected={folder.folderId === selected?.folderId}
                  onSelect={() => selectFolder(folder.folderId)}
                  onRename={() => setRenamingId(folder.folderId)}
                  onDelete={() => setDialog({ kind: "delete-folder", folder })}
                  dropTarget={dropTargetId === folder.folderId}
                  dropHandlers={folderDropHandlers(folder)}
                />
              ),
            )}
          </ul>
          {selectedFolders ? null : creating ? (
            <div className="mt-1 rounded-lg bg-surface p-2.5 shadow-[0px_1px_3px_0px_rgba(0,0,0,0.06)]">{newFolderField}</div>
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="self-start rounded-lg px-2.5 pt-2 pb-1 text-[13px] font-medium text-muted transition-colors hover:text-ink"
            >
              + New folder
            </button>
          )}
          {limits && <StorageUsage folders={folders} limits={limits} />}
        </nav>

        {/* ---- Files in the open folder ---- */}
        <section
          aria-label={selected ? `${selected.name} files` : "Files"}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className="flex min-w-0 flex-1 flex-col gap-3.5 p-6"
        >
          {selected ? (
            <>
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                    <span className="truncate">{selected.name}</span>
                    {selected.locked && <LockIcon label="Locked" />}
                  </h2>
                  <p className="text-xs text-muted">{plural(selected.documents.length, "file", "files")}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                {selected.documents.length > 0 && !selectedFiles && (
                  <>
                    <ListActionButton onClick={() => setSelectedFiles(new Set())}>Select</ListActionButton>
                    <ListActionButton
                      danger
                      onClick={() =>
                        setDialog({
                          kind: "delete-documents",
                          documents: selected.documents,
                          folderName: selected.name,
                          all: true,
                        })
                      }
                    >
                      Delete all
                    </ListActionButton>
                  </>
                )}
                {!selected.locked && (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    className="shrink-0 rounded-[10px] bg-ink px-3.5 py-2.25 text-[13px] font-semibold text-surface transition-colors hover:bg-ink/90"
                  >
                    + Upload
                  </button>
                )}
                </div>
                <input
                  ref={fileInput}
                  type="file"
                  multiple
                  accept={ACCEPTED_FILES}
                  tabIndex={-1}
                  aria-hidden
                  className="sr-only"
                  onChange={(e) => {
                    void uploadFiles(Array.from(e.target.files ?? []));
                    e.target.value = ""; // so the same file can be picked again
                  }}
                />
              </div>

              {selectedFiles && (
                <SelectionBar
                  selected={selectedFiles.size}
                  total={selected.documents.length}
                  noun="files"
                  onSelectAll={() => setSelectedFiles(new Set(selected.documents.map((d) => d.documentId)))}
                  onSelectNone={() => setSelectedFiles(new Set())}
                  onDelete={() =>
                    setDialog({
                      kind: "delete-documents",
                      documents: selected.documents.filter((d) => selectedFiles.has(d.documentId)),
                      folderName: selected.name,
                      all: false,
                    })
                  }
                  onCancel={() => setSelectedFiles(null)}
                />
              )}

              {selected.locked ? (
                <div className="flex flex-col gap-1 rounded-xl bg-subtle px-3.5 py-3 text-[13px] text-ink">
                  <p className="font-semibold">This folder is locked on the free plan.</p>
                  <p className="text-muted">
                    Its files are kept safe. You can still open, download or delete them, but not move them or add new
                    ones. To use the folder again,{" "}
                    <Link href="/dashboard/plan" className="font-semibold text-accent hover:underline">
                      upgrade to Premium
                    </Link>
                    .
                  </p>
                </div>
              ) : (
                selected.documents.some((d) => d.locked) && (
                  <p className="text-[13px] text-muted">
                    Files marked with a lock are beyond the free plan: you can open, download or delete them, but not move
                    them.{" "}
                    <Link href="/dashboard/plan" className="font-semibold text-accent hover:underline">
                      See plans
                    </Link>
                  </p>
                )
              )}

              {notice && (
                <div
                  role={notice.kind === "error" ? "alert" : "status"}
                  className={`flex items-center justify-between gap-4 rounded-xl px-3.5 py-3 text-[13px] font-medium ${
                    notice.kind === "error" ? "bg-danger-soft text-danger" : "bg-followed text-ink"
                  }`}
                >
                  <span className="min-w-0 wrap-break-word">{notice.text}</span>
                  <div className="flex shrink-0 gap-3">
                    {notice.kind === "moved" && (
                      <button
                        type="button"
                        onClick={() => selectFolder(notice.folderId)}
                        className="font-semibold underline-offset-2 hover:underline"
                      >
                        Open folder
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotice(null)}
                      className="font-semibold underline-offset-2 hover:underline"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {failed.length > 0 && (
                <div role="alert" className="flex flex-col gap-1.5 rounded-xl bg-danger-soft px-3.5 py-3 text-[13px] text-danger">
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-semibold">
                      {failed.length === 1 ? "This file couldn’t be uploaded:" : "These files couldn’t be uploaded:"}
                    </p>
                    <button
                      type="button"
                      onClick={() => setUploads((prev) => prev.filter((u) => !u.error))}
                      className="shrink-0 font-semibold underline-offset-2 hover:underline"
                    >
                      Dismiss
                    </button>
                  </div>
                  <ul className="flex flex-col gap-0.5">
                    {failed.map((u) => (
                      <li key={u.key} className="wrap-break-word">
                        <span className="font-medium">{u.name}</span> – {u.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(pending.length > 0 || selected.documents.length > 0) && (
                <ul className="flex flex-col gap-3.5">
                  {pending.map((u) => (
                    <li
                      key={u.key}
                      aria-busy
                      className="flex animate-pulse items-center gap-3 rounded-xl border border-dashed border-border px-3.25 py-2.75"
                    >
                      <FileTypeBadge type={/\.pdf$/i.test(u.name) ? "PDF" : "DOCX"} />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="truncate text-sm font-semibold text-ink">{u.name}</p>
                        <p className="text-xs text-muted">Uploading…</p>
                      </div>
                    </li>
                  ))}
                  {selected.documents.map((document) =>
                    selectedFiles ? (
                      <SelectableRow
                        key={document.documentId}
                        checked={selectedFiles.has(document.documentId)}
                        onToggle={() => setSelectedFiles((prev) => toggled(prev ?? new Set(), document.documentId))}
                        icon={<FileTypeBadge type={document.type} />}
                        label={document.fileName}
                        detail={document.locked ? `Locked · ${formatFileSize(document.size)}` : formatFileSize(document.size)}
                      />
                    ) : (
                    <DocumentRow
                      key={document.documentId}
                      document={document}
                      onDelete={() => setDialog({ kind: "delete-document", document })}
                      onMove={
                        moveTargets.some((f) => f.folderId !== document.folderId)
                          ? () => setDialog({ kind: "move-document", document })
                          : undefined
                      }
                      dragging={draggingDoc?.documentId === document.documentId}
                      onDragStart={() => setDraggingDoc(document)}
                      onDragEnd={() => {
                        setDraggingDoc(null);
                        setDropTargetId(null);
                      }}
                    />
                  )
                  )}
                </ul>
              )}

{!selected.locked && (
              <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className={`flex flex-col items-center gap-1 rounded-xl border-[1.5px] border-dashed px-4 py-5 text-center transition-colors ${
                    dragOver ? "border-accent bg-accent-soft/60" : "border-border hover:border-muted/50 hover:bg-subtle/60"
                  } ${selected.documents.length === 0 && pending.length === 0 ? "flex-1 justify-center" : ""}`}
                >
                  <span className="text-[13px] font-semibold text-ink">
                    {dragOver ? "Drop to upload" : "Drop a CV or personal letter here"}
                  </span>
                  <span className="text-xs text-muted">PDF or DOCX, up to 10 MB · or click to choose</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border-[1.5px] border-dashed border-border p-10 text-center">
              <FolderIcon />
              <p className="text-base font-semibold text-ink">You don’t have any folders yet</p>
              <p className="max-w-sm text-sm text-muted">
                Create a folder, like “Tech internships” or “General”, then upload your CVs and personal letters to it.
              </p>
              {!creating && (
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="mt-2 rounded-[10px] bg-ink px-4 py-2.5 text-sm font-semibold text-surface hover:bg-ink/90"
                >
                  Create your first folder
                </button>
              )}
            </div>
          )}
        </section>
      </div>

      {dialog?.kind === "delete-folder" && (
        <ConfirmDialog
          title={`Delete “${dialog.folder.name}”?`}
          confirmLabel="Delete folder"
          onConfirm={confirmDeleteFolder}
          onClose={() => setDialog(null)}
        >
          {dialog.folder.documents.length > 0
            ? `Its ${plural(dialog.folder.documents.length, "file", "files")} will be deleted too. This can’t be undone.`
            : "This can’t be undone."}
        </ConfirmDialog>
      )}

      {dialog?.kind === "delete-folders" && (
        <ConfirmDialog
          title={
            dialog.all
              ? `Delete all ${plural(dialog.folders.length, "folder", "folders")}?`
              : `Delete ${plural(dialog.folders.length, "folder", "folders")}?`
          }
          confirmLabel={dialog.all ? "Delete all folders" : "Delete folders"}
          onConfirm={confirmDeleteFolders}
          onClose={() => setDialog(null)}
        >
          {(() => {
            const files = dialog.folders.reduce((sum, f) => sum + f.documents.length, 0);
            return files > 0
              ? `Their ${plural(files, "file", "files")} will be deleted too. This can’t be undone.`
              : "This can’t be undone.";
          })()}
        </ConfirmDialog>
      )}

      {dialog?.kind === "delete-documents" && (
        <ConfirmDialog
          title={
            dialog.all
              ? `Delete all ${plural(dialog.documents.length, "file", "files")} in “${dialog.folderName}”?`
              : `Delete ${plural(dialog.documents.length, "file", "files")}?`
          }
          confirmLabel={dialog.all ? "Delete all files" : "Delete files"}
          onConfirm={confirmDeleteDocuments}
          onClose={() => setDialog(null)}
        >
          This can’t be undone.
        </ConfirmDialog>
      )}

      {dialog?.kind === "move-document" && (
        <MoveDocumentDialog
          document={dialog.document}
          folders={moveTargets}
          onMove={confirmMove}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.kind === "delete-document" && (
        <ConfirmDialog
          title={`Delete “${dialog.document.fileName}”?`}
          confirmLabel="Delete file"
          onConfirm={confirmDeleteDocument}
          onClose={() => setDialog(null)}
        >
          This can’t be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}
