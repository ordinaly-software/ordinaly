import type React from "react";
import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import ThemeInitScript from "@/components/ui/theme-init-script";
import "../globals.css";
import { notFound } from "next/navigation";
import { Locale, routing } from "@/i18n/routing";
import Navbar from "@/components/ui/navbar";
import CookieConsent from "@/components/ui/cookies";
import HashScroll from "@/components/ui/hash-scroll";
import NewsletterPrompt from "@/components/ui/newsletter-prompt";
import { HideOnCampaign } from "@/components/campaign/campaign-navbar-footer";
import BackToTopButton from "@/components/ui/back-to-top-button";
import { getFullBrandName, localeHrefLangs, metadataBaseUrl, siteName } from "@/lib/metadata";
import { ThemeProvider } from "@/contexts/theme-context";
import { EmailVerificationProvider } from "@/contexts/email-verification-context";
import { SiteDataProvider } from "@/contexts/site-data-context";
import { getSiteCourses } from "@/lib/site-data";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ServiceWorkerRegistrar from "@/components/pwa/service-worker-registrar";
import GoogleAnalyticsLoader from "@/components/analytics/google-analytics-loader";
import MicrosoftClarity from "@/components/analytics/microsoft-clarity";
import AutoKeywords from "@/components/seo/auto-keywords";
import CourseSchema from "@/components/seo/course-schema";


const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  preload: false,
});

const lora = Lora({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-lora",
  preload: false,
});

const baseDescription =
  "Transformamos empresas con soluciones de automatización inteligente en Sevilla, España y Europa.";

const ogDescription =
  "Transformamos empresas con soluciones de automatización inteligente para liderar la innovación en Andalucía, España y Europa.";

const businessSchema = {
  "@context": "https://schema.org",
  "@type": ["Organization", "LocalBusiness"],
  "@id": "https://ordinaly.ai/#organization",
  name: "Ordinaly Software",
  legalName: "Ordinaly Software S.L.",
  url: "https://ordinaly.ai",
  logo: "https://ordinaly.ai/logo.webp",
  email: "info@ordinaly.ai",
  telephone: "+34 626 270 806",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Plaza del Duque de la Victoria 1, 3º 9",
    addressLocality: "Sevilla",
    addressRegion: "Andalucía",
    postalCode: "41002",
    addressCountry: "ES",
  },
  // Tax address is in Bormujos (Sevilla) and used only for official notices; public-facing office shown above.
  areaServed: ["Sevilla", "Andalucía", "España"],
  sameAs: [
    "https://www.linkedin.com/company/ordinaly",
    "https://www.instagram.com/ordinaly",
    "https://www.tiktok.com/@ordinaly",
    "https://www.youtube.com/@ordinaly",
    "https://www.facebook.com/61579366744437/",
  ],
  makesOffer: [
    "Automatización empresarial con Inteligencia Artificial",
    "Automatización de facturas",
    "Automatización con n8n",
    "Automatización Inteligente",
    "Empresa de Inteligencia artificial",
    "Formación IA para PYMEs y cooperativas",
    "Inteligencia artificial para empresas",
    "Inteligencia artificial Sevilla"
  ],
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://ordinaly.ai/#website",
  name: "Ordinaly Software",
  alternateName: ["Ordinaly", "Ordinaly AI"],
  url: "https://ordinaly.ai",
  inLanguage: ["es-ES", "en-US"],
  publisher: { "@id": "https://ordinaly.ai/#organization" },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  const fullBrandName = getFullBrandName(locale);
  const ogLocale = localeHrefLangs[locale] ?? localeHrefLangs.es;

  return {
    title: {
      default: fullBrandName,
      template: "%s | Ordinaly",
    },
    description: baseDescription,
    metadataBase: new URL(metadataBaseUrl),
    manifest: "/manifest.json",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        // Google only shows favicons whose size is a multiple of 48px (≥48px)
        { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    openGraph: {
      type: "website",
      siteName,
      title: fullBrandName,
      description: ogDescription,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: fullBrandName }],
      locale: ogLocale,
    },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F5" },
    { media: "(prefers-color-scheme: dark)", color: "#141413" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;


  if (!routing.locales.includes(locale as Locale)) notFound();

  setRequestLocale(locale);

  const courses = await getSiteCourses();
  const tCommon = await getTranslations({ locale, namespace: "common" });

  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${inter.variable} ${lora.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://api.ordinaly.ai" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <CourseSchema locale={locale} />
        <ThemeInitScript />
      </head>


      <body className={`${inter.className} antialiased min-h-screen bg-background text-foreground`} suppressHydrationWarning>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-gray-900 focus:shadow-lg dark:focus:bg-neutral-900 dark:focus:text-white"
          >
            {tCommon("skipToContent")}
          </a>

          <GoogleAnalyticsLoader />
          <MicrosoftClarity />

          <NextIntlClientProvider>
            <ThemeProvider>
              <EmailVerificationProvider>
                <SiteDataProvider courses={courses}>
                  <ServiceWorkerRegistrar />
                  <AutoKeywords />
                  <HashScroll />
                  <HideOnCampaign>
                    <Navbar />
                  </HideOnCampaign>
                  <main id="main-content">{children}</main>
                  <CookieConsent />
                  <BackToTopButton />
                  <HideOnCampaign>
                    <NewsletterPrompt />
                  </HideOnCampaign>
                </SiteDataProvider>
              </EmailVerificationProvider>
            </ThemeProvider>
          </NextIntlClientProvider>
      </body>

    </html>
  );
}

