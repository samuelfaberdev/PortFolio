import { setRequestLocale } from "next-intl/server";
import { assertLocale } from "@/i18n/assertLocale";
import { homeStructuredData, toJsonLd } from "../utils/structuredData";
import AboutSection from "../components/AboutSection";
import ContactSection from "../components/ContactSection";
import HeroSection from "../components/HeroSection";
import ProjectsSection from "../components/ProjectsSection";
import RecommendationsSection from "../components/RecommendationsSection";
import KonamiCode from "../components/KonamiCode";

export default function Home({
  params: { locale },
}: {
  params: { locale: string };
}) {
  const validLocale = assertLocale(locale);
  setRequestLocale(validLocale);
  const structuredData = homeStructuredData(validLocale);
  return (
    <main className="animate-fade-up flex flex-col gap-8">
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }}
        />
      )}
      <HeroSection />
      <AboutSection />
      <ProjectsSection />
      <RecommendationsSection />
      <ContactSection />
      <KonamiCode />
    </main>
  );
}
