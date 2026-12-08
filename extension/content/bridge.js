// Runs on Trackr's "Browser extension" page: tells the page the extension is
// here, and passes the token from "Connect this browser" to the background.
(() => {
  const EXTENSION = "trackr-extension";
  const WEB = "trackr-web";
  const post = (message) => window.postMessage({ source: EXTENSION, ...message }, window.location.origin);

  const ask = (message) =>
    new Promise((resolve) => chrome.runtime.sendMessage(message, (reply) => resolve(chrome.runtime.lastError ? null : reply)));

  async function announce() {
    const status = await ask({ type: "status" });
    if (status) post({ type: "ready", version: status.version, connected: status.connected, email: status.email });
  }

  window.addEventListener("message", async (event) => {
    if (event.source !== window || event.origin !== window.location.origin || event.data?.source !== WEB) return;
    if (event.data.type === "ping") {
      await announce();
    } else if (event.data.type === "connect" && typeof event.data.token === "string") {
      const result = await ask({ type: "connect", token: event.data.token });
      if (result?.ok) post({ type: "connected", email: result.email });
      else post({ type: "connect-failed", error: result?.error || "The extension couldn’t connect. Reload the page and try again." });
    }
  });

  announce();
})();
