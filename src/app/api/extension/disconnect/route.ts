import { forwardExtensionRequest } from "@/lib/extensionApi";

/** The extension forgets its connection ("Disconnect" in the extension). */
export function POST(request: Request) {
  return forwardExtensionRequest(request, "POST", "/api/extension/disconnect");
}
