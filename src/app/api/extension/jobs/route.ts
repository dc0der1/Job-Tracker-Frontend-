import { forwardExtensionRequest } from "@/lib/extensionApi";

/** The extension adds a job it detected (409 with "duplicate" if it's already on the board). */
export function POST(request: Request) {
  return forwardExtensionRequest(request, "POST", "/api/extension/jobs");
}
