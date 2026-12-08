# Trackr browser extension

Adds the jobs you apply for to your Trackr board: it asks "Add to Trackr?" when an
application is sent on LinkedIn (Easy Apply), Indeed, or a company's application
system (Teamtailor, Varbi, ReachMee, Jobylon, Workday, Greenhouse, Lever,
SmartRecruiters, Personio, Recruitee, Workable). Platsbanken ads are read so that
"apply on the employer's site" and "apply by email" can be added too. The toolbar
button has a quick-add form for cold emails and anything else.

Plain JavaScript, Manifest V3, no build step. Works in Chrome, Edge and Brave.

## Try it locally

1. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**
   and pick this `extension` folder.
2. Sign in on Trackr and open **Extension** in the menu (`/dashboard/extension`),
   then click **Connect this browser**. Jobs go to the Trackr site you connected
   from (jobtrackstar.com, or `localhost` / `127.0.0.1` while developing).
3. After changing the code, click the reload icon on the extension's card and
   reload the job page.

## How it fits together

- `background.js` – the connection (a `trk_…` token, stored in `chrome.storage.local`),
  which job each tab is about (a tab opened from a job ad inherits it), when to
  ask, and the calls to Trackr. Asks once per job; closing a company-site tab
  opened from an ad after 45 s shows a "Did you apply?" notification.
- `content/extract.js` – reads a job from a page (schema.org JobPosting, then
  headings and meta tags) and recognises "thank you for applying" texts (English and Swedish).
- `content/prompt.js` – the "Add to Trackr?" box (shadow DOM).
- `content/linkedin.js`, `indeed.js`, `platsbanken.js`, `company.js` – one per kind of site.
- `content/bridge.js` – runs on Trackr's Extension page and hands over the token.
- `popup/` – the toolbar popup: quick-add form, board and column, settings.

The extension calls `/api/extension/me`, `/api/extension/jobs` and
`/api/extension/disconnect` on the Trackr site, which pass the token on to the
backend. The backend only accepts an extension token on those requests.

"Detect applications on all company websites" (in the popup's settings) asks for
access to all https sites, and only then registers `company.js` everywhere. Even
then it does nothing on a site unless the tab came from a job ad.

## Publishing

`node extension/pack.mjs` writes `extension/dist/trackr-extension-<version>.zip`
without the local-testing addresses; upload that to the Chrome Web Store.
Raise `version` in `manifest.json` for every upload. When it's live, put the
store link in `CHROME_STORE_URL` in `src/lib/extension.ts`.
