import { unsubscribe } from "@/actions/unsubscribe";

/**
 * One-click unsubscribe (RFC 8058): mail apps such as Gmail POST here when the
 * user presses their own "Unsubscribe" button next to a reminder email.
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const result = await unsubscribe(token);
  return new Response(null, { status: result.ok ? 200 : 400 });
}
