"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCookiePreferences } from "@/hooks/useCookiePreferences";
import { applyConsentMode } from "@/utils/cookie-manager";
import { isCampaignPath } from "@/components/campaign/campaign-navbar-footer";

const GTM_ID = "GTM-M8PWRWDV";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let loaded = false;

/**
 * Single Google Tag Manager container for the whole site. Every Google tag, Ads conversion and
 * Clarity lives inside the container. It only loads after the visitor accepts analytics or
 * marketing cookies (Consent Mode basic); later changes reach it through applyConsentMode().
 * On every route change it pushes a `virtual_page_view` event with `page_type` (campaign | site).
 */
export default function GoogleTagManager() {
  const preferences = useCookiePreferences();
  const pathname = usePathname();
  const enabled = Boolean(preferences?.analytics || preferences?.marketing);

  useEffect(() => {
    if (!enabled || loaded) return;
    loaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // Consent Mode commands must be pushed as the `arguments` object, not an array.
      window.dataLayer!.push(arguments);
    };
    // Google expects everything denied by default and the visitor's choice sent as an update.
    window.gtag("consent", "default", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "denied",
      security_storage: "granted",
    });
    applyConsentMode();
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(script);
  }, [enabled]);

  // Declared after the loader so the consent default is always queued before the first page view.
  useEffect(() => {
    if (!enabled || !window.dataLayer) return;
    window.dataLayer.push({
      event: "virtual_page_view",
      page_path: pathname,
      page_location: window.location.href,
      page_type: isCampaignPath(pathname) ? "campaign" : "site",
    });
  }, [enabled, pathname]);

  return null;
}
