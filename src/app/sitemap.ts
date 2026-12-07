import type { MetadataRoute } from "next";
import { LEGAL_PAGES_READY } from "@/lib/legal";
import { SITE_URL } from "@/lib/site";

/** The public pages, for search engines. Everything behind the login is left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/signup`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/login`, changeFrequency: "yearly", priority: 0.4 },
  ];
  if (LEGAL_PAGES_READY) {
    pages.push(
      { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
      { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
    );
  }
  return pages;
}
