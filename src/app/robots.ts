import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/applications", "/profile", "/settings", "/notifications", "/api", "/logout"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
