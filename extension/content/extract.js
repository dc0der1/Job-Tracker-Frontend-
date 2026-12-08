// Reads a job's details from the page: structured data (schema.org JobPosting)
// first, then common page elements. Shared by every content script and by the
// toolbar popup ("Read this page"). Defines globalThis.TrackrExtract.
(() => {
  if (globalThis.TrackrExtract) return;

  const clean = (text, max = 100) => {
    if (typeof text !== "string") return "";
    const value = text.replace(/\s+/g, " ").trim();
    return value.length > max ? value.slice(0, max - 1).trimEnd() + "…" : value;
  };

  const visibleText = (el) => (el && el.offsetParent !== null ? clean(el.innerText || el.textContent || "") : "");

  const first = (selectors, root = document) => {
    for (const selector of selectors) {
      for (const el of root.querySelectorAll(selector)) {
        const text = visibleText(el);
        if (text) return text;
      }
    }
    return "";
  };

  const meta = (name) =>
    clean(document.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.getAttribute("content") || "", 200);

  /** An ISO date (YYYY-MM-DD) from a date or date-time string, or "". */
  const isoDate = (value) => {
    if (typeof value !== "string") return "";
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : "";
  };

  /** Every schema.org JobPosting on the page. */
  function jobPostings() {
    const found = [];
    const visit = (node) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(visit);
      const type = node["@type"];
      if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) found.push(node);
      if (node["@graph"]) visit(node["@graph"]);
    };
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        visit(JSON.parse(script.textContent || ""));
      } catch {
        // Not valid JSON: skip it.
      }
    }
    return found;
  }

  function placeOf(posting) {
    const locations = [].concat(posting.jobLocation || []);
    for (const location of locations) {
      const address = location?.address;
      if (typeof address === "string") return clean(address);
      const city = clean(address?.addressLocality || "");
      if (city) return city;
    }
    return "";
  }

  function workModeOf(text) {
    const value = (text || "").toLowerCase();
    if (/\bhybrid\b/.test(value)) return "HYBRID";
    if (/\bremote\b|på distans|distansarbete|\bdistans\b/.test(value)) return "REMOTE";
    if (/\bon-?site\b|på plats/.test(value)) return "ON_SITE";
    return null;
  }

  /** "careers.spotify.com" → "Spotify", "volvo.teamtailor.com" → "Volvo". */
  function companyFromHost(host = location.hostname) {
    const parts = host.toLowerCase().replace(/^www\./, "").split(".");
    const generic = new Set(["career", "careers", "jobs", "job", "jobb", "karriar", "karriär", "work", "apply", "join", "boards", "job-boards", "emp", "app", "se", "com", "io", "co", "net", "org"]);
    const platforms = new Set(["teamtailor", "varbi", "reachmee", "jobylon", "myworkdayjobs", "greenhouse", "lever", "smartrecruiters", "personio", "recruitee", "workable"]);
    const isPlatform = parts.some((part) => platforms.has(part));
    // On a platform the company is the subdomain; elsewhere it's the site's name.
    const candidates = isPlatform ? parts.slice(0, -2) : parts.slice(0, -1).reverse();
    const name = candidates.find((part) => !generic.has(part) && !platforms.has(part) && !/^site\d+$|^wd\d+$/.test(part));
    return name ? name.charAt(0).toUpperCase() + name.slice(1) : "";
  }

  /** A canonical link for the page: <link rel=canonical> or the address without tracking parameters. */
  function pageLink() {
    const canonical = document.querySelector('link[rel="canonical"]')?.href;
    const url = new URL(canonical && canonical.startsWith("http") ? canonical : location.href);
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|ref|trk|source|src)/i.test(key)) url.searchParams.delete(key);
    }
    url.hash = "";
    return url.toString().slice(0, 500);
  }

  /** The job on this page, as well as it can be told; fields it can't find are "". */
  function fromPage() {
    const job = { company: "", position: "", location: "", workMode: null, source: pageLink(), deadline: "" };
    const posting = jobPostings()[0];
    if (posting) {
      job.position = clean(posting.title || "");
      const org = posting.hiringOrganization;
      job.company = clean(typeof org === "string" ? org : org?.name || "");
      job.location = placeOf(posting);
      job.deadline = isoDate(posting.validThrough);
      if (posting.jobLocationType === "TELECOMMUTE") job.workMode = "REMOTE";
      if (posting.url && /^https?:/.test(posting.url)) job.source = String(posting.url).slice(0, 500);
    }
    if (!job.position) job.position = first(["main h1", "h1"]) || meta("og:title") || clean(document.title);
    if (!job.company) job.company = meta("og:site_name") || companyFromHost();
    if (!job.workMode) job.workMode = workModeOf(`${job.location} ${first(["main", "body"]).slice(0, 3000)}`);
    return job;
  }

  /**
   * Text that means an application has just been sent, in English and Swedish.
   * Checked against the page's visible text.
   */
  const CONFIRMATION = [
    /thank(s| you) for (applying|your application)/i,
    /your application (has been|was|is) (sent|submitted|received)/i,
    /we('ve| have) (received|got) your application/i,
    /application (sent|submitted|received)\b/i,
    /tack för din ansökan/i,
    /din ansökan (har )?(skickats|tagits emot|mottagits|är skickad|är mottagen)/i,
    /vi har (tagit emot|mottagit|fått) din ansökan/i,
    /ansökan (skickad|mottagen|inskickad)\b/i,
  ];

  function confirmationIn(text) {
    return CONFIRMATION.some((pattern) => pattern.test(text || ""));
  }

  /** Runs fn at most once per `ms`, at the end of a burst of calls (e.g. page changes). */
  function throttle(fn, ms) {
    let timer = null;
    return () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        fn();
      }, ms);
    };
  }

  globalThis.TrackrExtract = { throttle, clean, visibleText, first, meta, isoDate, jobPostings, workModeOf, companyFromHost, pageLink, fromPage, confirmationIn };
})();
