import { redirect } from "next/navigation";
import { apiRequest, isAuthFailure } from "@/lib/api";
import { getSessionToken } from "@/lib/session";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Opens (PDF) or downloads (DOCX) one of the user's documents. The backend
 * checks that the file is the user's and returns a link to it in file storage
 * that works for a few minutes; the browser is sent there, so the file itself
 * never passes through this server.
 */
export async function GET(_request: Request, { params }: RouteContext<"/dashboard/documents/file/[documentId]">) {
  const { documentId } = await params;
  if (!UUID_PATTERN.test(documentId)) return notFound();

  const token = await getSessionToken();
  if (!token) redirect("/auth/signout");

  const result = await apiRequest<{ url: string }>(
    "GET",
    `/api/document/${encodeURIComponent(documentId)}/download-url`,
    { token },
  );
  if (isAuthFailure(result)) redirect("/auth/signout");
  if (!result.ok) {
    if (result.status === 404) return notFound();
    const message =
      result.status === 0
        ? "We couldn’t reach the server. Please try again."
        : (result.body?.file ?? "Something went wrong while opening this file.");
    return text(message, 502);
  }

  // The link expires, so neither the browser nor anything in between may keep this redirect.
  return new Response(null, {
    status: 302,
    headers: { Location: result.data.url, "Cache-Control": "private, no-store" },
  });
}

const text = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

const notFound = () => text("This file doesn’t exist, or it has been deleted.", 404);
