import { useTranslations } from "next-intl";
import Image from "next/image";

// Petites icônes de trait, qui suivent la couleur du texte (thème clair/sombre)
const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  className: "shrink-0",
};

const PinIcon = () => (
  <svg {...iconProps}>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
);

const LaptopIcon = () => (
  <svg {...iconProps}>
    <rect x="4" y="5" width="16" height="11" rx="1.5" />
    <path d="M2 19h20" />
  </svg>
);

const BriefcaseIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18" />
  </svg>
);

export default function HeroSection() {
  const t = useTranslations("Hero");
  const details = [
    { icon: <PinIcon />, text: t("location") },
    { icon: <LaptopIcon />, text: t("workMode") },
    { icon: <BriefcaseIcon />, text: t("contract") },
  ];

  return (
    <section className="w-full p-4 flex flex-col lg:flex-row items-center justify-between gap-8">
      <article className="flex flex-col gap-4 w-full lg:w-3/6">
        <div className="flex flex-col gap-2">
          <p className="text-neutral-600 dark:text-neutral-400">
            {t("greeting")}
          </p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold gradient-text">
            {t("title")}
          </h1>
          <p className="text-xl sm:text-2xl font-semibold text-neutral-600 dark:text-neutral-400">
            {t("subtitle")}
          </p>
        </div>
        {/* Pastille neutre + point vert : le signal « disponible » habituel */}
        <p className="self-start inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold bg-neutral-100 text-neutral-800 border-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:border-neutral-700">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full bg-green-500 ring-[3px] ring-green-500/25"
          />
          {t("availability")}
        </p>
        <p>{t("intro")}</p>
        <ul
          aria-label={t("details")}
          className="flex flex-col gap-1.5 text-neutral-700 dark:text-neutral-300"
        >
          {details.map(({ icon, text }) => (
            <li key={text} className="flex items-center gap-2">
              {icon}
              {text}
            </li>
          ))}
        </ul>
      </article>
      <div className="flex flex-row flex-wrap lg:flex-col items-center justify-center gap-4 w-full lg:w-1/6">
        <a href="#contact" className="gradient-button">
          {t("contact")}
        </a>
        {/* CV disponible en français uniquement pour le moment */}
        <a
          href="/cv/CV_Samuel_Faber.pdf"
          download
          target="_blank"
          hrefLang="fr"
          title={t("cvTitle")}
          className="gradient-button text-center"
          data-umami-event="telechargement-cv"
        >
          {t("cv")}
        </a>
      </div>
      <div className="order-first lg:order-none flex items-center justify-center w-auto">
        <Image
          className="rounded-full h-48 w-48 sm:h-64 sm:w-64 lg:h-80 lg:w-80"
          src="/images/profil.webp"
          alt={t("photoAlt")}
          width={320}
          height={320}
          // Image principale du haut de page : chargée en priorité
          priority
          sizes="(min-width: 1024px) 320px, (min-width: 640px) 256px, 192px"
        />
      </div>
    </section>
  );
}
