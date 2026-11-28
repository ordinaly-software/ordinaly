import type { Metadata } from "next";
import HomePage from "./page.client";
import { createPageMetadata } from "@/lib/metadata";
import { setRequestLocale } from "next-intl/server";
import { getGoogleReviews } from "@/lib/google-reviews";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isEs = locale?.startsWith("es");

  const base = createPageMetadata({
    locale,
    path: "/",
    title: isEs
      ? "Automatización empresarial con IA para PYMEs y cooperativas"
      : "Enterprise AI automation for SMEs",
    description: isEs
      ? "Consultora de software en Sevilla especializada en automatización empresarial con IA. Implantamos soluciones a medida para tu PYME en 2-4 semanas."
      : "Software consultancy in Seville specialized in enterprise automation with AI. We ship tailored solutions for your SME in just 2-4 weeks.",
    image: "/og-image.png",
  });
  return {
    ...base,
    // Absolute: skip the "| Ordinaly" template so the brand and the main keywords lead the title.
    title: {
      absolute: isEs
        ? "Ordinaly Software | Automatización empresarial con IA para PYMEs y cooperativas"
        : "Ordinaly Software | AI Business Automation for SMEs",
    },
    keywords: isEs
      ? ["automatización empresarial IA", "automatización con IA Sevilla", "agentes de IA para empresas", "automatización n8n", "agente de voz IA", "automatización de facturas", "implantación Odoo 20", "formación IA para PYMES", "consultora de software Sevilla"]
      : ["enterprise AI automation", "AI automation Seville", "AI agents for business", "n8n automation", "AI voice agent", "invoice automation", "Odoo 20 implementation", "software consultancy Spain"],
  };
}

export const revalidate = 3600; // ISR: revalidate home every hour

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const googleReviews = await getGoogleReviews();
  return <HomePage renderedAt={Date.now()} googleReviews={googleReviews} />;
}
