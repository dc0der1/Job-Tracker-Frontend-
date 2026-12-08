// Company career sites and application systems (Teamtailor, Varbi, ReachMee,
// Workday…). Asks "Add to Trackr?" when the page says the application was sent.
// On other websites (only with "Detect on company websites" turned on) it does
// nothing unless the tab was opened from a job ad.
(async () => {
  const X = globalThis.TrackrExtract;
  const { show, send } = globalThis.TrackrPrompt;
  if (window.top !== window) return;

  const KNOWN = /(^|\.)(teamtailor|varbi|reachmee|jobylon|myworkdayjobs|greenhouse|lever|smartrecruiters|personio|recruitee|workable)\./;
  const known = KNOWN.test(location.hostname);
  const fromAd = await send({ type: "tab-job" });
  if (!known && !fromAd) return;

  // A job ad on this site (schema.org data): remember it for this tab.
  const posting = X.jobPostings().length > 0;
  if (posting && !fromAd) send({ type: "viewing", job: X.fromPage() });

  const SUBMITTED = "trackr-submitted-at";
  const markSubmitted = () => sessionStorage.setItem(SUBMITTED, String(Date.now()));
  const submittedRecently = () => Date.now() - Number(sessionStorage.getItem(SUBMITTED) || 0) < 15 * 60 * 1000;
  const SUBMIT_TEXT = /submit|send application|send ansökan|skicka|apply|ansök/i;
  document.addEventListener("submit", markSubmitted, true);
  document.addEventListener(
    "click",
    (event) => {
      const button = event.target instanceof Element ? event.target.closest('button, input[type="submit"], [role="button"]') : null;
      if (button && SUBMIT_TEXT.test(button.innerText || button.value || "")) markSubmitted();
    },
    true,
  );

  const looksLikeDonePage = /thank|tack|confirm|success|submitted|kvitto|receipt|complete|application-sent/i.test(
    location.pathname + location.search,
  );
  const textNow = () => (document.body?.innerText || "").slice(0, 30000);
  const hadConfirmationAtLoad = X.confirmationIn(textNow());

  let asked = false;
  async function ask() {
    if (asked) return;
    asked = true;
    observer.disconnect();
    // The job from the ad this tab came from, or the one seen on this site; else what the page shows.
    const job = (await send({ type: "tab-job" })) || {
      ...X.fromPage(),
      position: "",
      company: X.companyFromHost(),
    };
    show(job);
  }

  const observer = new MutationObserver(
    X.throttle(() => {
      if (!hadConfirmationAtLoad && X.confirmationIn(textNow())) ask();
    }, 1000),
  );
  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setTimeout(() => observer.disconnect(), 45 * 60 * 1000);

  // A "thank you" page reached by sending the form.
  if (hadConfirmationAtLoad && (submittedRecently() || looksLikeDonePage)) ask();
})();
