import type { MetadataRoute } from "next";
import { alternatesFor, localizedPath } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";

const SITE_URL = "https://samuelfaber.dev";
// Seules les pages à faire apparaître dans Google. Les mentions légales et
// la page de l'easter egg (/game) sont en noindex : elles n'y figurent pas.
const PAGES = [{ path: "/", priority: 1 }];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(({ path, priority }) =>
    routing.locales.map((locale) => {
      const { languages } = alternatesFor(path, locale);
      return {
        url: SITE_URL + localizedPath(path, locale),
        priority,
        alternates: {
          languages: Object.fromEntries(
            Object.entries(languages).map(([l, url]) => [l, SITE_URL + url]),
          ),
        },
      };
    }),
  );
}
