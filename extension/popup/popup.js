// The toolbar popup: connect, or add a job by hand (filled in from the page when it can be read).

const $ = (id) => document.getElementById(id);
const send = (message) => chrome.runtime.sendMessage(message);
const views = ["loading", "connect", "form-view"];
const showView = (name) => views.forEach((view) => ($(view).hidden = view !== name));

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

let state = null;
const form = $("job-form");
const field = (name) => form.elements.namedItem(name);

function fillColumns() {
  const board = state.boards.find((b) => b.kanbanId === field("kanbanId").value);
  const select = field("columnId");
  select.replaceChildren();
  for (const column of board?.columns ?? []) {
    const option = new Option(column.name, column.columnId);
    option.selected = column.columnId === board.appliedColumnId;
    select.append(option);
  }
}

/** The job on the current tab: the one the extension already knows about, or read from the page. */
async function jobOnThisTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/.test(tab.url || "")) return null;
  const known = await send({ type: "popup-tab-job", tabId: tab.id });
  if (known) return known;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content/extract.js"] });
    const [result] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => globalThis.TrackrExtract.fromPage() });
    return result?.result ?? { source: tab.url };
  } catch {
    return { source: tab.url };
  }
}

async function init() {
  state = await send({ type: "popup-state" });
  if (!state?.connected) {
    showView("connect");
    if (state?.error) $("connect-error").textContent = state.error;
    return;
  }
  if (state.site) $("open-site").href = `${state.site}/dashboard`;
  showView("form-view");
  $("account").textContent = `Connected as ${state.email}.`;
  $("company-sites").checked = Boolean(state.companySites);

  if (state.boards.length === 0) {
    form.replaceChildren(Object.assign(document.createElement("p"), { textContent: "You don’t have a board to add jobs to. Create one on Trackr first." }));
    return;
  }
  for (const board of state.boards) field("kanbanId").append(new Option(board.title, board.kanbanId, false, board.kanbanId === state.boardId));
  fillColumns();
  field("appliedDate").value = today();

  const job = await jobOnThisTab();
  if (job) {
    for (const name of ["company", "position", "location", "source"]) if (job[name]) field(name).value = job[name];
    if (job.company || job.position) $("prefill-note").hidden = false;
    state.pageJob = job;
  }
  (field("company").value ? field("position") : field("company")).focus();
}

field("kanbanId").addEventListener("change", () => {
  fillColumns();
  send({ type: "set-board", kanbanId: field("kanbanId").value });
});

function message(text, kind) {
  $("form-message").textContent = text;
  $("form-message").className = kind;
}

async function add(force) {
  const value = (name) => field(name).value.trim();
  if (!value("company") || !value("position")) return message("Fill in the company and the role.", "err");
  const email = value("contactEmail");
  const notes = [email ? `Contact email: ${email}` : "", value("notes")].filter(Boolean).join("\n");
  const job = {
    company: value("company"),
    position: value("position"),
    location: value("location"),
    source: value("source"),
    appliedDate: value("appliedDate"),
    workMode: state.pageJob?.workMode ?? null,
    deadline: state.pageJob?.deadline ?? "",
    contactName: value("contactName"),
    contactRole: value("contactRole"),
    contactType: value("contactType") || (email ? "EMAIL" : null),
    description: notes,
    columnId: value("columnId"),
  };
  $("add-button").disabled = true;
  message("Adding…", "muted");
  const result = await send({ type: "add-job", job, kanbanId: value("kanbanId"), force });
  $("add-button").disabled = false;
  $("add-anyway").hidden = true;
  if (result?.ok) {
    message(`Added to ${result.boardTitle}, in ${result.columnName}.`, "ok");
    for (const name of ["company", "position", "location", "source", "contactName", "contactRole", "contactEmail", "notes"]) field(name).value = "";
    field("contactType").value = "";
    $("prefill-note").hidden = true;
    state.pageJob = null;
  } else if (result?.duplicate) {
    message(result.duplicate, "err");
    $("add-anyway").hidden = false;
  } else {
    message(result?.error || "Couldn’t add the job.", "err");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  add(false);
});
$("add-anyway").addEventListener("click", () => add(true));

$("connect-button").addEventListener("click", async () => {
  await send({ type: "open-connect" });
  window.close();
});

$("company-sites").addEventListener("change", async (event) => {
  const box = event.target;
  if (box.checked) {
    const granted = await chrome.permissions.request({ origins: ["https://*/*"] });
    if (!granted) {
      box.checked = false;
      return;
    }
    await send({ type: "set-company-sites", on: true });
  } else {
    await send({ type: "set-company-sites", on: false });
    // Only the optional part can be taken back; the Trackr and job-site access stays.
    await chrome.permissions.remove({ origins: ["https://*/*"] }).catch(() => {});
  }
});

$("disconnect").addEventListener("click", async () => {
  await send({ type: "disconnect" });
  window.location.reload();
});

init();
