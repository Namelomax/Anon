import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Страницы с noindex доступны роботам, чтобы они могли прочитать директиву.
export default function robots(): MetadataRoute.Robots {
  const access = { allow: "/", disallow: ["/api/", "/invite/"] };
  return {
    rules: [
      { userAgent: "*", ...access },
      {
        userAgent: [
          "OAI-SearchBot", "ChatGPT-User",
          "Claude-SearchBot", "Claude-User",
          "Kimi-SearchBot", "Kimi-User",
        ],
        ...access,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
