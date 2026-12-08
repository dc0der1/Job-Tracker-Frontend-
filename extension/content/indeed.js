// Indeed: remembers the job being looked at, and offers to add it when the
// application is submitted (Indeed's own form runs on smartapply.indeed.com).
(() => {
  const { clean, first, workModeOf, confirmationIn, throttle } = globalThis.TrackrExtract;
  const { show, send, watchMailto } = globalThis.TrackrPrompt;

  function currentJob() {
    const url = new URL(location.href);
    const id = url.searchParams.get("jk") || url.searchParams.get("vjk");
    if (!id) return null;
    let position = first([
      '[data-testid="jobsearch-JobInfoHeader-title"]',
      ".jobsearch-JobInfoHeader-title",
      '[data-testid="simpler-jobTitle"]',
      "h1",
    ]).replace(/\s*-\s*(job post|jobbannons)$/i, "");
    let company = first([
      '[data-testid="inlineHeader-companyName"]',
      '[data-company-name="true"]',
      ".jobsearch-InlineCompanyRating div",
      '[data-testid="jobsearch-CompanyInfoContainer"] a',
    ]);
    // "Role - Place - Indeed.com"
    const parts = document.title.split(" - ");
    if (parts.length >= 2) position ||= clean(parts[0]);
    if (!position || !company) return null;
    const place = first(['[data-testid="inlineHeader-companyLocation"]', '[data-testid="job-location"]', "#jobLocationText"]);
    return {
      company,
      position,
      location: place.replace(/^(remote in|hybrid work in|distans i|hybridarbete i)\s+/i, ""),
      workMode: workModeOf(place),
      source: `https://${url.hostname}/viewjob?jk=${id}`,
      deadline: "",
    };
  }

  if (location.hostname.startsWith("smartapply.")) {
    // The application form. Its last page says it's been submitted.
    let done = false;
    const check = async () => {
      if (done) return;
      const text = document.body?.innerText || "";
      if (!/post-apply/.test(location.pathname) && !confirmationIn(text)) return;
      done = true;
      const job = (await send({ type: "tab-job" })) || null;
      if (job) show(job);
    };
    new MutationObserver(throttle(check, 700)).observe(document.documentElement, { childList: true, subtree: true });
    check();
    return;
  }

  let lastReported = "";
  function report() {
    const job = currentJob();
    if (!job || job.source + job.position === lastReported) return;
    lastReported = job.source + job.position;
    send({ type: "viewing", job });
  }
  new MutationObserver(throttle(report, 800)).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(report, 1000);
  watchMailto(currentJob);
})();
