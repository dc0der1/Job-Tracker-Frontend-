import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Search engines may crawl the public site; the app behind the login and one-time links are off limits. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/auth/", "/reset-password", "/confirm-email", "/unsubscribe", "/account-deleted"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
