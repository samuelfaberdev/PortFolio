import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { alternatesFor } from "@/i18n/metadata";
import { assertLocale } from "@/i18n/assertLocale";
import EasterEggCounter from "../../components/EasterEggCounter";
import SeaHorse from "../../components/SeaHorse";

type Props = { params: { locale: string } };

// Easter egg : la page ne doit pas apparaître dans les moteurs de recherche
export function generateMetadata({ params: { locale } }: Props): Metadata {
  return {
    alternates: alternatesFor("/game", assertLocale(locale)),
    robots: { index: false, follow: false },
  };
}

export default function Game({
  params: { locale },
}: {
  params: { locale: string };
}) {
  setRequestLocale(assertLocale(locale));
  return (
    <main className="animate-fade flex flex-col gap-4 w-full h-full">
      <EasterEggCounter />
      <SeaHorse />
    </main>
  );
}
