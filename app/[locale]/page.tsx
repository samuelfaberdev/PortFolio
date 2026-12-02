import { setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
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
  setRequestLocale(locale);
  return (
    <main className="animate-fade-up flex flex-col gap-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: toJsonLd(homeStructuredData(locale as Locale)),
        }}
      />
      <HeroSection />
      <AboutSection />
      <ProjectsSection />
      <RecommendationsSection />
      <ContactSection />
      <KonamiCode />
    </main>
  );
}
