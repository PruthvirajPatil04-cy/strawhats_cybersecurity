"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSafeNextPath } from "@/lib/validation";

type Provider = "google" | "github" | "facebook";

export function LoginButtons({
  nextPath,
  disabled,
}: {
  nextPath?: string;
  disabled?: boolean;
}) {
  const [loadingProvider, setLoadingProvider] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(provider: Provider) {
    if (disabled) return;
    setError(null);
    setLoadingProvider(provider);

    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const callbackUrl = new URL("/auth/callback", origin);
      const safeNext = getSafeNextPath(nextPath);
      if (safeNext) {
        callbackUrl.searchParams.set("next", safeNext);
      }

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        setLoadingProvider(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start sign-in. Please try again."
      );
      setLoadingProvider(null);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-[var(--fail)]/40 bg-[var(--fail)]/10 text-[var(--fail)] text-[14.5px]"
        >
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={disabled || loadingProvider !== null}
        onClick={() => handleLogin("google")}
        className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg border-[1.5px] border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15.5px] hover:border-[var(--ink)] transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>
          {loadingProvider === "google" ? "Connecting to Google..." : "Continue with Google"}
        </span>
      </button>

      <button
        type="button"
        disabled={disabled || loadingProvider !== null}
        onClick={() => handleLogin("github")}
        className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg border-[1.5px] border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15.5px] hover:border-[var(--ink)] transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
        </svg>
        <span>
          {loadingProvider === "github" ? "Connecting to GitHub..." : "Continue with GitHub"}
        </span>
      </button>

      <button
        type="button"
        disabled={disabled || loadingProvider !== null}
        onClick={() => handleLogin("facebook")}
        className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg border-[1.5px] border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15.5px] hover:border-[var(--ink)] transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#1877F2"
            d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
          />
        </svg>
        <span>
          {loadingProvider === "facebook"
            ? "Connecting to Facebook..."
            : "Continue with Facebook"}
        </span>
      </button>
    </div>
  );
}
