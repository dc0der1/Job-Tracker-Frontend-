// LinkedIn: remembers the job being looked at, and offers to add it when an
// Easy Apply application is sent. ("Apply" on a company site opens a new tab,
// which the background links to this job.)
(() => {
  const { clean, first, visibleText, workModeOf, throttle } = globalThis.TrackrExtract;
  const { show, send, watchMailto } = globalThis.TrackrPrompt;

  function jobId() {
    const url = new URL(location.href);
    return url.pathname.match(/\/jobs\/view\/(\d+)/)?.[1] || url.searchParams.get("currentJobId");
  }

  /** The job shown on the page (the details pane on search pages). */
  function currentJob() {
    const id = jobId();
    if (!id) return null;
    let position = first([
      ".job-details-jobs-unified-top-card__job-title h1",
      ".job-details-jobs-unified-top-card__job-title",
      ".jobs-unified-top-card__job-title",
      ".jobs-details h1",
      "main h1",
    ]);
    let company = first([
      ".job-details-jobs-unified-top-card__company-name a",
      ".job-details-jobs-unified-top-card__company-name",
      ".jobs-unified-top-card__company-name",
    ]);
    // Newer layouts: the company is the first company link near the title.
    if (!company) {
      const heading = [...document.querySelectorAll("main h1, .jobs-details h1, h1")].find((h) => visibleText(h));
      let box = heading?.parentElement;
      for (let depth = 0; box && depth < 6 && !company; depth++, box = box.parentElement) {
        const link = [...box.querySelectorAll('a[href*="/company/"]')].find((a) => visibleText(a));
        company = link ? visibleText(link) : "";
      }
    }
    // A job's own page is titled "Role | Company | LinkedIn".
    const parts = document.title.replace(/^\(\d+\)\s*/, "").split(" | ");
    if (parts.length >= 3 && /\/jobs\/view\//.test(location.pathname)) {
      position ||= clean(parts[0]);
      company ||= clean(parts[1]);
    }
    if (!position || !company) return null;
    const summary = first([
      ".job-details-jobs-unified-top-card__primary-description-container",
      ".job-details-jobs-unified-top-card__tertiary-description-container",
      ".jobs-unified-top-card__subtitle-primary-grouping",
    ]);
    const place = clean(summary.split("·")[0] || "");
    const card = first([".job-details-jobs-unified-top-card__container--two-pane", ".jobs-unified-top-card", ".job-details-fit-level-preferences"]);
    return {
      company,
      position,
      location: place && place.length < 80 ? place : "",
      workMode: workModeOf(`${summary} ${card}`),
      source: `https://www.linkedin.com/jobs/view/${id}/`,
      deadline: "",
    };
  }

  // LinkedIn is a single-page app: watch for the shown job changing.
  let lastReported = "";
  function report() {
    const job = currentJob();
    if (!job) return;
    const key = job.source + job.position;
    if (key === lastReported) return;
    lastReported = key;
    send({ type: "viewing", job });
  }

  const SENT = /your application was sent|application sent|application submitted|din ansökan (har )?skickats|ansökan skickades|ansökan skickad/i;
  function checkSent() {
    const dialogs = document.querySelectorAll('[role="dialog"], [role="alertdialog"], .artdeco-modal');
    const sent = [...dialogs].some((dialog) => SENT.test(dialog.innerText || ""));
    if (!sent) return;
    const job = currentJob();
    if (job) show(job);
  }

  new MutationObserver(
    throttle(() => {
      report();
      checkSent();
    }, 700),
  ).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(report, 1500);
  watchMailto(currentJob);
})();
