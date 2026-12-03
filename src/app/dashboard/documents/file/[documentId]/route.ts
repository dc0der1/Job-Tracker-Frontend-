import { redirect } from "next/navigation";
import { apiFetchRaw } from "@/lib/api";
import { getSessionToken } from "@/lib/session";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Headers from the backend that are passed through to the browser. */
const PASSED_HEADERS = ["content-type", "content-length", "content-disposition", "x-content-type-options"];

/**
 * Opens (PDF) or downloads (DOCX) one of the user's documents. The browser
 * can't call the backend itself (the JWT is in an httpOnly cookie), so this
 * fetches the file with the session and streams it through.
 */
export async function GET(_request: Request, { params }: RouteContext<"/dashboard/documents/file/[documentId]">) {
  const { documentId } = await params;
  if (!UUID_PATTERN.test(documentId)) return notFound();

  const token = await getSessionToken();
  if (!token) redirect("/auth/signout");

  const response = await apiFetchRaw(`/api/document/${encodeURIComponent(documentId)}/file`, token);
  if (!response) return new Response("We couldn’t reach the server. Please try again.", { status: 502 });
  if (response.status === 401 || response.status === 403) redirect("/auth/signout");
  if (response.status === 404) return notFound();
  if (!response.ok) return new Response("Something went wrong while opening this file.", { status: 502 });

  const headers = new Headers({ "Cache-Control": "private, no-store" });
  for (const name of PASSED_HEADERS) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: 200, headers });
}

const notFound = () =>
  new Response("This file doesn’t exist, or it has been deleted.", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
