import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";

const SITE_URL = "https://samuelfaber.dev";

const TEXTS = {
  fr: {
    jobTitle: "Concepteur Développeur d'Applications Web et IA",
    description:
      "Développeur web et IA en recherche d'une alternance ou d'un CDI en Data Engineering ou MLOps, région nantaise.",
    siteName: "Portfolio de Samuel Faber",
  },
  en: {
    jobTitle: "Web and AI Application Developer",
    description:
      "Web and AI developer looking for a work-study position or a permanent job in Data Engineering or MLOps, Nantes area (France).",
    siteName: "Samuel Faber's portfolio",
  },
} as const;

/**
 * Données structurées (JSON-LD, schema.org) de la page d'accueil : elles
 * décrivent à Google qui est Samuel Faber et quels profils lui appartiennent.
 * Vérifiables avec https://search.google.com/test/rich-results
 *
 * Renvoie `null` pour une langue non prise en charge (protection défensive :
 * les pages valident déjà la langue avec `assertLocale`).
 */
export function homeStructuredData(locale: string) {
  if (!hasLocale(routing.locales, locale)) return null;
  const t = TEXTS[locale];
  const pageUrl = locale === "fr" ? `${SITE_URL}/` : `${SITE_URL}/en`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#samuel-faber`,
        name: "Samuel Faber",
        url: SITE_URL,
        image: `${SITE_URL}/images/profil.webp`,
        jobTitle: t.jobTitle,
        description: t.description,
        address: {
          "@type": "PostalAddress",
          addressRegion: "Loire-Atlantique",
          addressCountry: "FR",
        },
        sameAs: [
          "https://github.com/samuelfaberdev",
          "https://www.linkedin.com/in/samuel-faber-developpeur-web-fullstack-data-scientist-nantes/",
        ],
        knowsAbout: [
          "Data Engineering",
          "MLOps",
          "Machine Learning",
          "Deep Learning",
          "Python",
          "FastAPI",
          "Docker",
          "Next.js",
          "React",
          "Node.js",
          "SQL",
        ],
        alumniOf: [
          {
            "@type": "EducationalOrganization",
            name: "Le Wagon",
            url: "https://www.lewagon.com",
          },
          {
            "@type": "EducationalOrganization",
            name: "Wild Code School",
            url: "https://wildcodeschool.fr",
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#site`,
        url: SITE_URL,
        name: t.siteName,
        inLanguage: ["fr-FR", "en"],
        author: { "@id": `${SITE_URL}/#samuel-faber` },
      },
      {
        "@type": "ProfilePage",
        "@id": `${pageUrl}#page`,
        url: pageUrl,
        name: t.siteName,
        inLanguage: locale === "fr" ? "fr-FR" : "en",
        isPartOf: { "@id": `${SITE_URL}/#site` },
        mainEntity: { "@id": `${SITE_URL}/#samuel-faber` },
      },
    ],
  };
}

/** JSON sûr à insérer dans une balise <script> (aucun « </script> » possible) */
export function toJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
