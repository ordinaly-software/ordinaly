"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { CheckCircle2, XCircle, Loader2, Home } from "lucide-react";

export default function ConfirmDeletePage() {
  const t = useTranslations("deleteAccountConfirm");
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.ordinaly.ai";

    fetch(`${apiUrl}/auth/delete/confirm/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    })
      .then((res) => {
        if (res.ok) {
          localStorage.removeItem("auth_token");
          localStorage.removeItem("pending_email");
          localStorage.removeItem("deletion_requested");
          document.cookie = "access_token=; path=/; max-age=0";
          document.cookie = "email_verified=; path=/; max-age=0";
          window.dispatchEvent(new Event("auth-state-changed"));
          setStatus("success");
        } else {
          setStatus("error");
        }
      })
      .catch(() => setStatus("error"));
  }, [token]);

  const icons = {
    loading: <Loader2 className="h-10 w-10 animate-spin" />,
    success: <CheckCircle2 className="h-10 w-10" />,
    error: <XCircle className="h-10 w-10" />,
  };

  const iconColors = {
    loading: "text-cobalt dark:text-cobalt",
    success: "text-clay dark:text-[#F6D2C5]",
    error: "text-red-600 dark:text-red-400",
  };

  const titles = {
    loading: t("loadingTitle"),
    success: t("successTitle"),
    error: t("errorTitle"),
  };

  const descriptions = {
    loading: t("loadingDesc"),
    success: t("successDesc"),
    error: t("errorDesc"),
  };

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
                <div className={`inline-flex h-20 w-20 items-center justify-center rounded-3xl border border-white/70 bg-white/70 shadow-lg dark:border-white/35 dark:bg-white/25 ${iconColors[status]}`}>
                  {icons[status]}
                </div>

                <div className="space-y-4">
                  <h2 className="max-w-xs text-2xl font-semibold leading-tight text-slate-dark dark:text-slate-100">
                    {titles[status]}
                  </h2>
                </div>
              </div>
            </div>

            <div className="px-7 py-10 sm:px-10 lg:px-12">
              <h1 className="text-3xl font-bold leading-tight text-gray-900 dark:text-white sm:text-4xl">
                {titles[status]}
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600 dark:text-gray-300 sm:text-lg">
                {descriptions[status]}
              </p>

              {status !== "loading" && (
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/"
                    className={
                      status === "success"
                        ? "inline-flex items-center justify-center gap-2 rounded-full bg-clay-fill px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#9A3C1A] dark:bg-clay-fill dark:text-white dark:hover:bg-[#9A3C1A]"
                        : "inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                    }
                  >
                    <Home className="h-4 w-4" />
                    {status === "success" ? t("successButton") : t("errorButton")}
                  </Link>
                </div>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
