import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing, type Locale } from "./routing";

/**
 * Valide la langue reçue dans l'URL avant tout usage du contenu localisé.
 *
 * Les chemins contenant un point (`/x.php`, `/fr.txt`…) ne passent pas par le
 * middleware : `[locale]` peut alors recevoir n'importe quelle valeur. Une
 * langue inconnue doit donner une vraie 404, jamais une erreur 500.
 *
 * À appeler en tête de chaque page de `app/[locale]` : la vérification du
 * layout ne suffit pas, car layout et page sont rendus en parallèle.
 */
export function assertLocale(locale: string): Locale {
  if (!hasLocale(routing.locales, locale)) notFound();
  return locale;
}
