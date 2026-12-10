/**
 * The Trackr browser extension and the website talk with window.postMessage on
 * the "Browser extension" page: the extension's script on that page announces
 * itself, and the page hands it a token when the user clicks Connect.
 */
export const EXTENSION_SOURCE = "trackr-extension";
export const WEB_SOURCE = "trackr-web";

/** Messages the extension posts to the page. */
export type ExtensionMessage =
  | { source: typeof EXTENSION_SOURCE; type: "ready"; version: string; connected: boolean; email?: string }
  | { source: typeof EXTENSION_SOURCE; type: "connected"; email: string }
  | { source: typeof EXTENSION_SOURCE; type: "connect-failed"; error: string };

/** Messages the page posts to the extension. */
export type WebMessage =
  | { source: typeof WEB_SOURCE; type: "ping" }
  | { source: typeof WEB_SOURCE; type: "connect"; token: string };

/** The extension's Chrome Web Store page; null until it's published. */
export const CHROME_STORE_URL: string | null = null;

/**
 * Until the extension is in the store, it's shown as "Coming soon". People who
 * already have it installed by hand (testers) still get the Connect button.
 */
export const EXTENSION_RELEASED = CHROME_STORE_URL !== null;
