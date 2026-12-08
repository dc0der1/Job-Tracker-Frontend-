// The extension's background worker: keeps the connection to Trackr, remembers
// which job each tab is about, decides when to ask "Add to Trackr?", and adds jobs.
// Content scripts and the popup talk to it with chrome.runtime messages.

const VERSION = chrome.runtime.getManifest().version;
const DEFAULT_SITE = "https://jobtrackstar.com";
/** A job seen in a tab counts for this long (e.g. while filling in the application). */
const TAB_JOB_TTL = 3 * 60 * 60 * 1000;
/** The same job isn't asked about again for this long. */
const PROMPT_TTL = 12 * 60 * 60 * 1000;
/** Closing a company-site tab opened from a job ad after this long asks "Did you apply?". */
const ASK_ON_CLOSE_AFTER = 45 * 1000;
const ME_TTL = 5 * 60 * 1000;

const KNOWN_SITES = [
  "https://www.linkedin.com/*",
  "https://*.indeed.com/*",
  "https://arbetsformedlingen.se/*",
  "https://jobtrackstar.com/*",
  ...chrome.runtime.getManifest().content_scripts.flatMap((script) =>
    script.js.includes("content/company.js") ? script.matches : [],
  ),
];
const COMPANY_SITES_SCRIPT = "company-sites";

// ---- Storage ----

const local = {
  get: async (key) => (await chrome.storage.local.get(key))[key],
  set: (key, value) => chrome.storage.local.set({ [key]: value }),
  remove: (key) => chrome.storage.local.remove(key),
};
const session = {
  get: async (key, fallback) => (await chrome.storage.session.get(key))[key] ?? fallback,
  set: (key, value) => chrome.storage.session.set({ [key]: value }),
};

/** { token, apiBase, email, username } once connected. */
const getAuth = () => local.get("auth");

// ---- Trackr API ----

async function api(path, { method = "GET", body } = {}) {
  const auth = await getAuth();
  if (!auth) return { status: 401, data: null };
  let response;
  try {
    response = await fetch(auth.apiBase + path, {
      method,
      headers: { Authorization: `Bearer ${auth.token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    return { status: 0, data: null };
  }
  // The token was revoked (disconnected on the website, or the password changed).
  if (response.status === 401) {
    await disconnectLocally();
    return { status: 401, data: null };
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  return { status: response.status, data };
}

async function disconnectLocally() {
  await local.remove("auth");
  await session.set("me", null);
}

/** The connected account and its boards, cached for a few minutes. Null when not connected. */
async function getMe(force = false) {
  if (!(await getAuth())) return null;
  const cached = await session.get("me", null);
  if (!force && cached && Date.now() - cached.at < ME_TTL) return cached.me;
  const { status, data } = await api("/api/extension/me");
  if (status !== 200 || !data) return status === 0 && cached ? cached.me : null;
  await session.set("me", { me: data, at: Date.now() });
  return data;
}

async function defaultBoardId(me) {
  const chosen = await local.get("boardId");
  return me.boards.some((b) => b.kanbanId === chosen) ? chosen : me.boards[0]?.kanbanId ?? null;
}

// ---- Jobs per tab ----

async function tabJobs() {
  const all = await session.get("tabJobs", {});
  const now = Date.now();
  for (const [id, entry] of Object.entries(all)) if (now - entry.at > TAB_JOB_TTL) delete all[id];
  return all;
}

async function setTabJob(tabId, entry) {
  const all = await tabJobs();
  if (entry) all[tabId] = entry;
  else delete all[tabId];
  await session.set("tabJobs", all);
}

const normalizeLink = (link) =>
  (link || "").trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/#.*$/, "").replace(/\/+$/, "");

const jobKey = (job) =>
  normalizeLink(job.source) || `${(job.company || "").trim().toLowerCase()}|${(job.position || "").trim().toLowerCase()}`;

async function wasPrompted(job) {
  const prompted = await session.get("prompted", {});
  const at = prompted[jobKey(job)];
  return at !== undefined && Date.now() - at < PROMPT_TTL;
}

async function markPrompted(job) {
  const prompted = await session.get("prompted", {});
  const now = Date.now();
  for (const [key, at] of Object.entries(prompted)) if (now - at > PROMPT_TTL) delete prompted[key];
  prompted[jobKey(job)] = now;
  await session.set("prompted", prompted);
}

// A tab opened from a job ad (e.g. "Apply on company site") is about that job.
chrome.tabs.onCreated.addListener(async (tab) => {
  if (tab.openerTabId === undefined || tab.id === undefined) return;
  const opener = (await tabJobs())[tab.openerTabId];
  if (opener) await setTabJob(tab.id, { job: opener.job, at: Date.now(), inherited: true, createdAt: Date.now() });
});

// Closing such a tab after a while: maybe the application was sent somewhere
// the extension couldn't see. Ask once with a notification.
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const entry = (await tabJobs())[tabId];
  await setTabJob(tabId, null);
  if (!entry?.inherited || Date.now() - entry.createdAt < ASK_ON_CLOSE_AFTER) return;
  if (await wasPrompted(entry.job)) return;
  const me = await getMe();
  if (!me || me.boards.length === 0) return;
  await markPrompted(entry.job);
  const id = `ask-${Date.now()}`;
  const pending = await session.get("notifications", {});
  pending[id] = entry.job;
  await session.set("notifications", pending);
  chrome.notifications.create(id, {
    type: "basic",
    iconUrl: "icons/128.png",
    title: "Did you apply?",
    message: `${entry.job.position} at ${entry.job.company}`,
    buttons: [{ title: "Yes, add to Trackr" }, { title: "No" }],
    requireInteraction: true,
  });
});

chrome.notifications.onButtonClicked.addListener(async (id, button) => {
  const pending = await session.get("notifications", {});
  const job = pending[id];
  delete pending[id];
  await session.set("notifications", pending);
  chrome.notifications.clear(id);
  if (!job || button !== 0) return;
  const me = await getMe();
  if (!me) return;
  const result = await addJob(job, await defaultBoardId(me), false);
  chrome.notifications.create(`done-${Date.now()}`, {
    type: "basic",
    iconUrl: "icons/128.png",
    title: result.ok ? "Added to Trackr" : "Not added",
    message: result.ok ? `${job.position} at ${job.company} → ${result.boardTitle}, ${result.columnName}` : result.duplicate || result.error,
  });
});

chrome.notifications.onClosed.addListener(async (id) => {
  const pending = await session.get("notifications", {});
  if (id in pending) {
    delete pending[id];
    await session.set("notifications", pending);
  }
});

// ---- Adding a job ----

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const text = (value, max) => {
  const v = typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  return v ? v.slice(0, max) : null;
};

const CONTACT_TYPES = ["EMAIL", "PHONE", "IN_PERSON", "LINKEDIN", "OTHER"];
const WORK_MODES = ["ON_SITE", "REMOTE", "HYBRID"];

async function addJob(job, kanbanId, force) {
  const auth = await getAuth();
  if (!auth) return { ok: false, error: "Connect the extension to Trackr first." };
  if (!kanbanId) return { ok: false, error: "Choose a board first." };
  const body = {
    kanbanId,
    columnId: job.columnId || null,
    company: text(job.company, 100),
    position: text(job.position, 100),
    location: text(job.location, 100),
    workMode: WORK_MODES.includes(job.workMode) ? job.workMode : null,
    source: text(job.source, 500),
    appliedDate: /^\d{4}-\d{2}-\d{2}$/.test(job.appliedDate || "") ? job.appliedDate : today(),
    deadline: /^\d{4}-\d{2}-\d{2}$/.test(job.deadline || "") && job.deadline >= today() ? job.deadline : null,
    contactName: text(job.contactName, 100),
    contactRole: text(job.contactRole, 100),
    contactType: CONTACT_TYPES.includes(job.contactType) ? job.contactType : null,
    description: typeof job.description === "string" && job.description.trim() ? job.description.trim().slice(0, 2000) : null,
    force: Boolean(force),
  };
  if (!body.company || !body.position) return { ok: false, error: "Fill in the company and the role." };

  const { status, data } = await api("/api/extension/jobs", { method: "POST", body });
  await markPrompted(job);
  if (status === 201) {
    await local.set("boardId", kanbanId);
    return { ok: true, boardTitle: data.boardTitle, columnName: data.columnName, boardUrl: `${auth.apiBase}/dashboard/${kanbanId}` };
  }
  if (status === 409) return { ok: false, duplicate: data?.duplicate || "This job is already on the board." };
  if (status === 401) return { ok: false, error: "The extension was disconnected. Connect it again on Trackr." };
  if (status === 0) return { ok: false, error: "Trackr can’t be reached. Check your connection and try again." };
  if (status === 429) return { ok: false, error: "You’ve added a lot of jobs in a short time. Please try again later." };
  const first = data && typeof data === "object" ? Object.values(data).find((v) => typeof v === "string") : null;
  return { ok: false, error: first || "Couldn’t add the job. Please try again." };
}

// ---- Platsbanken: ads read from Arbetsförmedlingen's open JobSearch API ----

async function platsbankenAd(id) {
  if (!/^\d+$/.test(id)) return null;
  try {
    const response = await fetch(`https://jobsearch.api.jobtechdev.se/ad/${id}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) return null;
    const ad = await response.json();
    const place = ad.workplace_address || {};
    return {
      company: text(ad.employer?.name || ad.employer?.workplace, 100) || "",
      position: text(ad.headline, 100) || "",
      location: text(place.city || place.municipality || place.region, 100) || "",
      workMode: null,
      source: `https://arbetsformedlingen.se/platsbanken/annonser/${id}`,
      deadline: (ad.application_deadline || "").slice(0, 10),
      applyEmail: ad.application_details?.email || null,
      applyUrl: ad.application_details?.url || null,
    };
  } catch {
    return null;
  }
}

// ---- Company websites (optional permission) ----

async function syncCompanySites() {
  const granted = await chrome.permissions.contains({ origins: ["https://*/*"] });
  const wanted = granted && (await local.get("companySites")) === true;
  const registered = (await chrome.scripting.getRegisteredContentScripts({ ids: [COMPANY_SITES_SCRIPT] })).length > 0;
  if (wanted && !registered) {
    await chrome.scripting.registerContentScripts([
      {
        id: COMPANY_SITES_SCRIPT,
        matches: ["https://*/*"],
        excludeMatches: KNOWN_SITES,
        js: ["content/extract.js", "content/prompt.js", "content/company.js"],
        runAt: "document_idle",
      },
    ]);
  } else if (!wanted && registered) {
    await chrome.scripting.unregisterContentScripts({ ids: [COMPANY_SITES_SCRIPT] });
  }
  return wanted;
}

chrome.runtime.onInstalled.addListener(() => void syncCompanySites());
chrome.runtime.onStartup.addListener(() => void syncCompanySites());
chrome.permissions.onRemoved.addListener(() => void syncCompanySites());

// ---- Messages ----

const handlers = {
  // From the "Browser extension" page on Trackr.
  async status() {
    const auth = await getAuth();
    return { version: VERSION, connected: Boolean(auth), email: auth?.email };
  },

  async connect({ token }, sender) {
    // Jobs are sent to the Trackr site the connect came from (the live site, or a local copy while developing).
    const apiBase = new URL(sender.url).origin;
    if (typeof token !== "string" || !token.startsWith("trk_")) return { ok: false, error: "That connection link isn’t valid." };
    await local.set("auth", { token, apiBase });
    await session.set("me", null);
    const me = await getMe(true);
    if (!me) {
      await disconnectLocally();
      return { ok: false, error: "Couldn’t reach Trackr to finish connecting. Please try again." };
    }
    await local.set("auth", { token, apiBase, email: me.email, username: me.username });
    return { ok: true, email: me.email };
  },

  // From content scripts.
  async "viewing"({ job }, sender) {
    if (sender.tab?.id === undefined || !job?.position) return null;
    await setTabJob(sender.tab.id, { job, at: Date.now(), inherited: false });
    return null;
  },

  async "tab-job"(_, sender) {
    if (sender.tab?.id === undefined) return null;
    return (await tabJobs())[sender.tab.id]?.job ?? null;
  },

  async "prompt-check"({ job, force }) {
    if (!job) return { show: false };
    if (!force && (await wasPrompted(job))) return { show: false };
    await markPrompted(job);
    const me = await getMe();
    if (!me) return { show: true, connected: false, boards: [] };
    return { show: true, connected: true, boards: me.boards, boardId: await defaultBoardId(me) };
  },

  async "add-job"({ job, kanbanId, force }) {
    return addJob(job, kanbanId, force);
  },

  async "open-connect"() {
    const auth = await getAuth();
    await chrome.tabs.create({ url: `${auth?.apiBase ?? DEFAULT_SITE}/dashboard/extension` });
    return null;
  },

  async "platsbanken-ad"({ id }) {
    return platsbankenAd(String(id));
  },

  // From the popup.
  async "popup-state"() {
    const auth = await getAuth();
    if (!auth) return { connected: false };
    const me = await getMe(true);
    if (!me) return { connected: Boolean(await getAuth()), error: !(await getAuth()) ? null : "Trackr can’t be reached right now." };
    return {
      connected: true,
      email: me.email,
      boards: me.boards,
      boardId: await defaultBoardId(me),
      companySites: (await local.get("companySites")) === true && (await chrome.permissions.contains({ origins: ["https://*/*"] })),
      site: auth.apiBase,
    };
  },

  async "popup-tab-job"({ tabId }) {
    return (await tabJobs())[tabId]?.job ?? null;
  },

  async "set-board"({ kanbanId }) {
    await local.set("boardId", kanbanId);
    return null;
  },

  async "set-company-sites"({ on }) {
    await local.set("companySites", Boolean(on));
    return { on: await syncCompanySites() };
  },

  async disconnect() {
    await api("/api/extension/disconnect", { method: "POST" });
    await disconnectLocally();
    return null;
  },
};

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const handler = handlers[message?.type];
  if (!handler) return false;
  // Only the extension's own pages may connect, disconnect or change settings;
  // content scripts on job sites can't (connect comes from the bridge on Trackr itself).
  // Extension pages have the extension's own address; content scripts have the web page's.
  const fromPopup = sender.id === chrome.runtime.id && Boolean(sender.url?.startsWith(chrome.runtime.getURL("")));
  const popupOnly = ["popup-state", "popup-tab-job", "set-board", "set-company-sites", "disconnect"];
  if (popupOnly.includes(message.type) && !fromPopup) return false;
  if (message.type === "connect" && !isTrackrPage(sender)) return false;
  handler(message, sender).then(reply, (error) => reply({ ok: false, error: String(error?.message || error) }));
  return true;
});

/** The connect message must come from the bridge on Trackr's own "Browser extension" page. */
function isTrackrPage(sender) {
  try {
    const url = new URL(sender.url);
    const trackr = url.origin === DEFAULT_SITE || ["localhost", "127.0.0.1"].includes(url.hostname);
    return trackr && url.pathname.startsWith("/dashboard/extension");
  } catch {
    return false;
  }
}
