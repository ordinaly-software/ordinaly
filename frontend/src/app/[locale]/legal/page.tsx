import type { Metadata } from "next";
import LegalPage from "./page.client";
import { createPageMetadata } from "@/lib/metadata";
import BreadcrumbSchema from "@/components/seo/breadcrumb-schema";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isEs = locale?.startsWith("es");

  return createPageMetadata({
      locale,
      path: "/legal",
      title: isEs ? "Aviso legal, privacidad y cookies" : "Legal notice, privacy and cookies",
      description: isEs
        ? "Términos de servicio, política de privacidad, política de cookies y licencias de Ordinaly Software S.L."
        : "Terms of service, privacy policy, cookie policy and licenses for Ordinaly Software S.L.",
      image: "/static/backgrounds/api_background.webp",
    });
}

export default async function Legal({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isEs = locale?.startsWith("es");
  return (
    <>
      <BreadcrumbSchema
        locale={locale}
        items={[
          { name: isEs ? "Inicio" : "Home", path: "/" },
          { name: isEs ? "Legal" : "Legal" },
        ]}
      />
      <LegalPage />
    </>
  );
}
