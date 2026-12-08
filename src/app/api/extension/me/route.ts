import { forwardExtensionRequest } from "@/lib/extensionApi";

/** The extension: who is connected, and the boards jobs can go to. */
export function GET(request: Request) {
  return forwardExtensionRequest(request, "GET", "/api/extension/me");
}
