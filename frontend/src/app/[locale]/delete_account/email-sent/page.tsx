"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Clock3, Home, MailCheck, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  DELETE_ACCOUNT_COOLDOWN_KEY,
  getEmailCooldownRemaining,
  parseCooldownSeconds,
  setEmailCooldown,
} from "@/lib/email-confirmation";
import { localizeApiError } from "@/lib/api-errors";

export default function EmailSent() {
  const t = useTranslations("deleteAccountEmailSent");
  const tApi = useTranslations("apiErrors");
  const params = useParams<{ locale?: string | string[] }>();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState("");
  const localeParam = params?.locale;
  const locale = Array.isArray(localeParam) ? localeParam[0] : localeParam;
  const homeHref = useMemo(() => (locale ? `/${locale}` : "/"), [locale]);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.ordinaly.ai";

  useEffect(() => {
    const requested = localStorage.getItem("deletion_requested");
    if (!requested) {
      router.replace(homeHref);
      return;
    }
    setSeconds(getEmailCooldownRemaining(DELETE_ACCOUNT_COOLDOWN_KEY));
    setAllowed(true);
  }, [homeHref, router]);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const handleResend = async () => {
    setResending(true);
    setResendError("");

    try {
      const token = localStorage.getItem("auth_token");
      const res = await fetch(`${apiUrl}/auth/delete/request/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Token ${token}` } : {}),
        },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const apiMessage = data.error || data.detail || t("resendError");
        const cooldownSeconds =
          parseCooldownSeconds(data.remaining_seconds) ||
          parseCooldownSeconds(apiMessage);

        if (cooldownSeconds) {
          setEmailCooldown(DELETE_ACCOUNT_COOLDOWN_KEY, cooldownSeconds);
          setSeconds(cooldownSeconds);
          setResendError("");
          return;
        }

        setResendError(localizeApiError(apiMessage, tApi));
        return;
      }

      setEmailCooldown(DELETE_ACCOUNT_COOLDOWN_KEY);
      setSeconds(getEmailCooldownRemaining(DELETE_ACCOUNT_COOLDOWN_KEY));
    } catch {
      setResendError(t("resendError"));
    } finally {
      setResending(false);
    }
  };

  if (!allowed) {
    return null;
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-ivory-light text-gray-800 transition-colors duration-300 dark:bg-slate-dark dark:text-white">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-20 h-96 w-96 rounded-full bg-cobalt/20 blur-3xl dark:bg-cobalt/15" />
        <div className="absolute top-20 right-0 h-[24rem] w-[24rem] rounded-full bg-cobalt-light/20 blur-3xl dark:bg-cobalt-light/15" />
        <div className="absolute bottom-[-10rem] left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-[color-mix(in_srgb,var(--swatch--clay)_15%,transparent)] blur-3xl dark:bg-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)]" />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
        <article className="w-full overflow-hidden rounded-3xl border border-gray-200/80 bg-white/90 shadow-[0_35px_100px_rgba(15,23,42,0.16)] backdrop-blur-xl dark:border-gray-700/60 dark:bg-gray-900/65 dark:shadow-[0_35px_100px_rgba(2,6,23,0.55)]">
          <div className="grid lg:grid-cols-[minmax(280px,0.95fr)_minmax(0,1.2fr)]">
            <div className="relative overflow-hidden bg-gradient-to-br from-cobalt/20 via-cobalt-light/20 to-[color-mix(in_srgb,var(--swatch--clay)_10%,transparent)] px-7 py-10 dark:from-cobalt/18 dark:via-cobalt-light/18 dark:to-[color-mix(in_srgb,var(--swatch--clay)_12%,transparent)] sm:px-10">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.35),transparent_58%)] dark:bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.2),transparent_58%)]" />
              <div className="relative flex h-full flex-col justify-between gap-10">
                <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl border border-white/70 bg-white/70 text-slate-dark shadow-lg dark:border-white/35 dark:bg-white/25 dark:text-white">
                  <MailCheck className="h-10 w-10" />
                </div>

                <div className="space-y-4">
                  <h2 className="max-w-xs text-2xl font-semibold leading-tight text-slate-dark dark:text-slate-100">
                    {t("panelTitle")}
                  </h2>
                </div>
              </div>
            </div>

            <div className="px-7 py-10 sm:px-10 lg:px-12">
              <h1 className="text-3xl font-bold leading-tight text-gray-900 dark:text-white sm:text-4xl">
                {t("title")}
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600 dark:text-gray-300 sm:text-lg">
                {t("description")}
              </p>

              <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-300">
                {t("quickHint")}
              </div>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-amber-100/80 px-4 py-2 text-sm font-medium text-amber-900 dark:border-amber-300/40 dark:bg-amber-300/12 dark:text-amber-200">
                <Clock3 className="h-4 w-4" />
                {seconds > 0
                  ? t("resendIn", { seconds })
                  : t("resendReady")}
              </div>

              {resendError && (
                <p className="mt-3 text-sm font-medium text-red-500 dark:text-red-400">
                  {resendError}
                </p>
              )}

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={homeHref}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-clay-fill px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#9A3C1A] dark:bg-clay-fill dark:text-white dark:hover:bg-[#9A3C1A]"
                >
                  <Home className="h-4 w-4" />
                  {t("backHome")}
                </Link>

                {seconds === 0 && (
                  <button
                    onClick={handleResend}
                    disabled={resending}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {resending ? t("resending") : t("resendButton")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
