import "server-only";
import { apiRequest } from "./api";

/**
 * The routes the extension calls (app/api/extension/*). They pass its token on
 * to the backend, which only accepts it for the extension's own requests.
 * Extensions call with their host permission, so no CORS is needed.
 */
export async function forwardExtensionRequest(
  request: Request,
  method: "GET" | "POST",
  path: string,
): Promise<Response> {
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer trk_") ? auth.slice("Bearer ".length) : null;
  if (!token) return Response.json({ error: "Not connected" }, { status: 401 });

  let body: unknown;
  if (method === "POST") {
    const text = await request.text();
    if (text.length > 20_000) return Response.json({ error: "Too large" }, { status: 413 });
    try {
      body = text ? JSON.parse(text) : undefined;
    } catch {
      return Response.json({ error: "Invalid request body" }, { status: 400 });
    }
  }

  const result = await apiRequest<unknown>(method, path, { token, body });
  if (result.status === 0) return Response.json({ error: "Trackr can’t be reached right now." }, { status: 502 });
  if (result.ok) return result.status === 204 ? new Response(null, { status: 204 }) : Response.json(result.data, { status: result.status });
  return Response.json(result.body ?? {}, { status: result.status });
}
