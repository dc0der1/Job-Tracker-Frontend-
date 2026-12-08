// The "Add to Trackr?" box: shown on a page after an application is sent.
// Lives in a shadow root so the page's styles can't touch it (or it the page's).
// Defines globalThis.TrackrPrompt.
(() => {
  if (globalThis.TrackrPrompt) return;

  const send = (message) =>
    new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (reply) => resolve(chrome.runtime.lastError ? null : reply));
      } catch {
        resolve(null); // the extension was updated or removed; this page's script is orphaned
      }
    });

  const STYLE = `
    :host { all: initial; }
    .card { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; width: 340px; box-sizing: border-box;
      font: 14px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #16181d; background: #fff;
      border: 1px solid #e4e2dc; border-radius: 16px; padding: 16px; box-shadow: 0 16px 40px -12px rgba(22,24,29,.35);
      display: flex; flex-direction: column; gap: 10px; }
    .head { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15px; }
    .head img { width: 22px; height: 22px; border-radius: 6px; }
    .close { margin-left: auto; border: 0; background: none; font-size: 20px; line-height: 1; color: #6b6f7a; cursor: pointer; padding: 2px 6px; border-radius: 6px; }
    .close:hover { background: #f1efe9; color: #16181d; }
    label { display: flex; flex-direction: column; gap: 3px; font-size: 12px; font-weight: 600; color: #6b6f7a; }
    input, select { font: inherit; font-size: 14px; color: #16181d; background: #fff; border: 1px solid #d9d6ce; border-radius: 9px; padding: 7px 9px; }
    input:focus, select:focus { outline: 2px solid #4a63e7; outline-offset: -1px; }
    .meta { font-size: 12px; color: #6b6f7a; overflow-wrap: anywhere; }
    .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    button.primary, button.secondary { font: inherit; font-weight: 600; border-radius: 9px; padding: 8px 14px; cursor: pointer; border: 1px solid transparent; }
    button.primary { background: #16181d; color: #fff; }
    button.primary:hover { background: #2b2e36; }
    button.primary:disabled { opacity: .6; cursor: default; }
    button.secondary { background: #fff; color: #16181d; border-color: #d9d6ce; }
    button.secondary:hover { background: #f6f4ef; }
    .msg { font-size: 13px; }
    .ok { color: #17663a; font-weight: 600; }
    .err { color: #b42318; }
    a { color: #4a63e7; font-weight: 600; text-decoration: none; }
    a:hover { text-decoration: underline; }
  `;

  // The Trackr logo, inline: web pages can't load the extension's own files.
  const LOGO = "data:image/svg+xml;base64,PHN2ZyBwcmVzZXJ2ZUFzcGVjdFJhdGlvPSJub25lIiBvdmVyZmxvdz0idmlzaWJsZSIgc3R5bGU9ImRpc3BsYXk6IGJsb2NrOyIgd2lkdGg9IjMwIiBoZWlnaHQ9IjMwIiB2aWV3Qm94PSIwIDAgMzAgMzAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+IDxnIGlkPSJNYXJrIiBjbGlwLXBhdGg9InVybCgjY2xpcDBfMF82KSI+IDxwYXRoIGlkPSJWZWN0b3IiIGQ9Ik0yMiAwSDhDMy41ODE3MiAwIDAgMy41ODE3MiAwIDhWMjJDMCAyNi40MTgzIDMuNTgxNzIgMzAgOCAzMEgyMkMyNi40MTgzIDMwIDMwIDI2LjQxODMgMzAgMjJWOEMzMCAzLjU4MTcyIDI2LjQxODMgMCAyMiAwWiIgZmlsbD0iIzE2MTgxRCIvPiA8cGF0aCBpZD0iVmVjdG9yXzIiIGQ9Ik0xMSAxMEMxMSA4Ljg5NTQzIDEwLjEwNDYgOCA5IDhDNy44OTU0MyA4IDcgOC44OTU0MyA3IDEwVjIwQzcgMjEuMTA0NiA3Ljg5NTQzIDIyIDkgMjJDMTAuMTA0NiAyMiAxMSAyMS4xMDQ2IDExIDIwVjEwWiIgZmlsbD0iI0Y2RjRFRiIvPiA8cGF0aCBpZD0iVmVjdG9yXzMiIGQ9Ik0xNyAxMEMxNyA4Ljg5NTQzIDE2LjEwNDYgOCAxNSA4QzEzLjg5NTQgOCAxMyA4Ljg5NTQzIDEzIDEwVjE1QzEzIDE2LjEwNDYgMTMuODk1NCAxNyAxNSAxN0MxNi4xMDQ2IDE3IDE3IDE2LjEwNDYgMTcgMTVWMTBaIiBmaWxsPSIjRjZGNEVGIi8+IDxwYXRoIGlkPSJWZWN0b3JfNCIgZD0iTTIzIDEwQzIzIDguODk1NDMgMjIuMTA0NiA4IDIxIDhDMTkuODk1NCA4IDE5IDguODk1NDMgMTkgMTBWMTFDMTkgMTIuMTA0NiAxOS44OTU0IDEzIDIxIDEzQzIyLjEwNDYgMTMgMjMgMTIuMTA0NiAyMyAxMVYxMFoiIGZpbGw9IiM3QzkzRjIiLz4gPC9nPiA8ZGVmcz4gPGNsaXBQYXRoIGlkPSJjbGlwMF8wXzYiPiA8cmVjdCB3aWR0aD0iMzAiIGhlaWdodD0iMzAiIGZpbGw9IndoaXRlIi8+IDwvY2xpcFBhdGg+IDwvZGVmcz4gPC9zdmc+";

  let host = null;

  const hostOf = (link) => {
    try {
      return new URL(link).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  };

  function close() {
    host?.remove();
    host = null;
  }

  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === "text") node.textContent = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    }
    for (const child of [].concat(children)) if (child) node.append(child);
    return node;
  }

  /**
   * Shows the box for a job. `title` is the question, e.g. "Applied? Add it to Trackr".
   * Asks the background first: nothing is shown for a job already asked about.
   */
  async function show(job, { title = "Applied? Add it to Trackr", force = false } = {}) {
    const state = await send({ type: "prompt-check", job, force });
    if (!state || !state.show) return;
    render(job, title, state);
  }

  function render(job, title, state) {
    close();
    host = el("div", { "data-trackr": "prompt" });
    const root = host.attachShadow({ mode: "open" });
    root.append(el("style", { text: STYLE }));

    const card = el("div", { class: "card", role: "dialog", "aria-label": title });
    const head = el("div", { class: "head" }, [
      el("img", { src: LOGO, alt: "" }),
      el("span", { text: title }),
      el("button", { class: "close", "aria-label": "Close", title: "Close", text: "×", onclick: close }),
    ]);
    card.append(head);
    root.append(card);
    document.documentElement.append(host);

    if (!state.connected) {
      card.append(
        el("p", { class: "msg", text: "Connect the extension to your Trackr account to add jobs with one click." }),
        el("div", { class: "row" }, [
          el("button", { class: "primary", text: "Connect", onclick: () => send({ type: "open-connect" }) }),
          el("button", { class: "secondary", text: "Not now", onclick: close }),
        ]),
      );
      return;
    }
    if (state.boards.length === 0) {
      card.append(el("p", { class: "msg", text: "You don’t have a board to add jobs to. Create one on Trackr first." }));
      return;
    }

    const company = el("input", { value: job.company || "", maxlength: "100", "aria-label": "Company" });
    const position = el("input", { value: job.position || "", maxlength: "100", "aria-label": "Role" });
    company.value = job.company || "";
    position.value = job.position || "";
    card.append(el("label", {}, ["Company", company]), el("label", {}, ["Role", position]));

    const details = [job.location, hostOf(job.source)].filter(Boolean).join(" · ");
    if (details) card.append(el("div", { class: "meta", text: details }));

    let board = null;
    if (state.boards.length > 1) {
      board = el("select", { "aria-label": "Board" });
      for (const b of state.boards) {
        const option = el("option", { value: b.kanbanId, text: b.title });
        if (b.kanbanId === state.boardId) option.selected = true;
        board.append(option);
      }
      card.append(el("label", {}, ["Board", board]));
    }

    const message = el("div", { class: "msg", role: "status" });
    const add = el("button", { class: "primary", text: "Add to Trackr" });
    const later = el("button", { class: "secondary", text: "Not now", onclick: close });
    const actions = el("div", { class: "row" }, [add, later]);
    card.append(message, actions);

    async function submit(force) {
      const details = { ...job, company: company.value.trim(), position: position.value.trim() };
      if (!details.company || !details.position) {
        message.className = "msg err";
        message.textContent = "Fill in the company and the role.";
        return;
      }
      add.disabled = true;
      add.textContent = "Adding…";
      message.textContent = "";
      const kanbanId = board ? board.value : state.boardId;
      const result = await send({ type: "add-job", job: details, kanbanId, force });
      add.disabled = false;
      add.textContent = "Add to Trackr";
      if (result?.ok) {
        card.replaceChildren(
          head,
          el("p", { class: "msg ok", text: `Added to ${result.boardTitle}, in ${result.columnName}.` }),
          el("div", { class: "row" }, [
            el("a", { href: result.boardUrl, target: "_blank", rel: "noreferrer", text: "Open board" }),
          ]),
        );
        setTimeout(close, 8000);
      } else if (result?.duplicate) {
        message.className = "msg err";
        message.textContent = result.duplicate;
        add.textContent = "Add anyway";
        add.onclick = () => submit(true);
      } else {
        message.className = "msg err";
        message.textContent = result?.error || "Couldn’t add the job. Please try again.";
      }
    }
    add.onclick = () => submit(false);
    position.focus({ preventScroll: true });
  }

  /** Clicking an email link on a job ad (applying by email): offer to add the job. */
  function watchMailto(currentJob) {
    document.addEventListener(
      "click",
      (event) => {
        const link = event.target instanceof Element ? event.target.closest('a[href^="mailto:"]') : null;
        if (!link) return;
        const job = currentJob();
        if (!job) return;
        const email = decodeURIComponent(link.getAttribute("href").slice("mailto:".length).split("?")[0]);
        show({ ...job, contactType: "EMAIL", description: email ? `Applied by email to ${email}` : "" }, {
          title: "Applying by email? Add it to Trackr",
        });
      },
      true,
    );
  }

  globalThis.TrackrPrompt = { show, close, send, watchMailto };
})();
