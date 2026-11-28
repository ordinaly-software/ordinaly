"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { MailPlus, Mail, ArrowLeft } from "lucide-react";
import {
  setEmailCooldown,
  VERIFY_EMAIL_COOLDOWN_KEY,
} from "@/lib/email-confirmation";
import { localizeApiError } from "@/lib/api-errors";

export default function ChangeEmailPage() {
  const t = useTranslations("changeEmail");
  const tApi = useTranslations("apiErrors");
  const [newEmail, setNewEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [oldEmail, setOldEmail] = useState("");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.ordinaly.ai";

  useEffect(() => {
    const savedEmail = localStorage.getItem("pending_email");
    if (savedEmail) setOldEmail(savedEmail);
  }, []);

  const handleSubmit = async () => {
    setError("");
    setSuccess("");
    setLoading(true);

    const token = localStorage.getItem("auth_token");

    try {
      const res = await fetch(`${apiUrl}/auth/change-email-unverified/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Token ${token}` } : {}),
        },
        body: JSON.stringify({ new_email: newEmail }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        const msg =
          data.non_field_errors?.[0] ||
          data.new_email?.[0] ||
          data.detail ||
          data.error ||
          t("error");
        setError(localizeApiError(msg, tApi));
        return;
      }

      localStorage.setItem("pending_email", newEmail);
      setEmailCooldown(VERIFY_EMAIL_COOLDOWN_KEY);
      setSuccess(t("success"));
      setNewEmail("");
    } catch {
      setLoading(false);
      setError(t("networkError"));
    }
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
                <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl border border-white/70 bg-white/70 text-slate-dark shadow-lg dark:border-white/35 dark:bg-white/25 dark:text-white">
                  <MailPlus className="h-10 w-10" />
                </div>

                <div className="space-y-4">
                  <h2 className="max-w-xs text-2xl font-semibold leading-tight text-slate-dark dark:text-slate-100">
                    {t("title")}
                  </h2>
                </div>
              </div>
            </div>

            <div className="px-7 py-10 sm:px-10 lg:px-12">
              <h1 className="text-3xl font-bold leading-tight text-gray-900 dark:text-white sm:text-4xl">
                {t("title")}
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600 dark:text-gray-300 sm:text-lg">
                {t("currentEmail")}
              </p>

              <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800/50 dark:text-gray-300">
                <Mail className="h-4 w-4" />
                {oldEmail}
              </div>

              <div className="mt-6 space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("newEmailLabel")}
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className={`w-full rounded-xl border px-4 py-3 text-base transition-all bg-gray-50 dark:bg-gray-800/50 text-gray-900 dark:text-white ${
                    error
                      ? "border-red-400 bg-red-50 dark:border-red-500/50 dark:bg-red-900/20"
                      : "border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-clay dark:focus:ring-clay"
                  }`}
                  placeholder={t("newEmailPlaceholder")}
                />
              </div>

              {error && (
                <p className="mt-3 text-sm font-medium text-red-500 dark:text-red-400">
                  {error}
                </p>
              )}

              {success && (
                <div className="mt-4 rounded-xl border border-clay/35 bg-clay/10 px-4 py-3 text-sm font-medium text-[#8F442C] dark:border-clay/30 dark:bg-clay/16 dark:text-[#F6D2C5]">
                  {success}
                </div>
              )}

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={handleSubmit}
                  disabled={loading || !newEmail.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-clay-fill px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#9A3C1A] disabled:opacity-50 dark:bg-clay-fill dark:text-white dark:hover:bg-[#9A3C1A]"
                >
                  <MailPlus className="h-4 w-4" />
                  {loading ? t("saving") : t("save")}
                </button>

                <Link
                  href="/verify-email"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <ArrowLeft className="h-4 w-4" />
                  {t("backToVerify")}
                </Link>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
