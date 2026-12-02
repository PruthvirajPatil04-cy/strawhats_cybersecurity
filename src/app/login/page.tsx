import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginButtons } from "@/components/LoginButtons";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUserContext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; setup?: string }>;
}) {
  const ctx = await getCurrentUserContext();
  if (ctx) {
    redirect(ctx.role === "admin" ? "/admin" : "/dashboard");
  }

  const params = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-12 pb-20 flex-1 flex items-center justify-center">
        <div className="card p-7 sm:p-9 w-full max-w-[460px]">
          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
            Client &amp; Admin Portal
          </p>
          <h1 className="text-[30px] font-extrabold tracking-[-0.02em] mb-2">
            Log in to Strawhats
          </h1>
          <p className="text-[var(--muted)] text-[15.5px] mb-6">
            Sign in with Google, GitHub, or Facebook to submit a website test request,
            chat with us, and view your reports.
          </p>

          {!configured && (
            <div className="mb-5 p-4 rounded-lg border border-[var(--warn)]/50 bg-[var(--warn)]/10 text-[14.5px]">
              <strong className="block mb-1 text-[var(--ink)]">
                Supabase environment not configured yet
              </strong>
              <span className="text-[var(--muted)]">
                Copy <code>.env.example</code> to <code>.env.local</code>, add your
                Supabase URL and keys, and enable Google/GitHub/Facebook OAuth in
                Supabase Auth. See <code>README.md</code> for exact steps.
              </span>
            </div>
          )}

          {params.error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-lg border border-[var(--fail)]/40 bg-[var(--fail)]/10 text-[var(--fail)] text-[14.5px]"
            >
              Sign-in could not be completed ({params.error}). Please try again.
            </div>
          )}

          <LoginButtons nextPath={params.next} disabled={!configured} />

          <p className="text-[13.5px] text-[var(--muted)] mt-6 mb-0">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="text-[var(--ink)] underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-[var(--ink)] underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
