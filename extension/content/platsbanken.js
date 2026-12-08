// Platsbanken (Arbetsförmedlingen): reads the ad being looked at. Applying
// happens on the employer's site (a new tab the background links to this ad)
// or by email (the email link offers to add the job).
(() => {
  const { clean, first, throttle, visibleText } = globalThis.TrackrExtract;
  const { send, watchMailto } = globalThis.TrackrPrompt;

  let current = null;

  /** The ad as the page shows it: the role is the heading, the employer the heading right under it. */
  function fromPage(id) {
    const heading = [...document.querySelectorAll("h1")].find((h) => visibleText(h));
    let company = "";
    for (let node = heading?.nextElementSibling; node && !company; node = node.nextElementSibling) {
      if (/^H[2-4]$/.test(node.tagName) || node.querySelector?.("h2, h3, strong")) company = visibleText(node);
    }
    if (!company) company = first(['[class*="employer" i]', '[class*="company" i]', '[class*="arbetsgivare" i]']);
    return {
      company: clean(company),
      position: visibleText(heading),
      location: first(['[class*="municipality" i]', '[class*="ort" i]', '[class*="location" i]']).slice(0, 80),
      workMode: null,
      source: `https://arbetsformedlingen.se/platsbanken/annonser/${id}`,
      deadline: "",
    };
  }
  let currentId = null;

  async function update() {
    const id = location.pathname.match(/\/platsbanken\/annonser\/(\d+)/)?.[1] ?? null;
    if (id === currentId) return;
    currentId = id;
    current = null;
    if (!id) return;
    // Arbetsförmedlingen's open JobSearch API has the ad's details; the page is the fallback.
    const ad = await send({ type: "platsbanken-ad", id });
    if (id !== currentId) return;
    current = ad || fromPage(id);
    if (current.position) send({ type: "viewing", job: current });
  }

  new MutationObserver(throttle(update, 800)).observe(document.documentElement, { childList: true, subtree: true });
  update();
  watchMailto(() => current);
})();
