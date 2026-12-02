import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { NewRequestForm } from "@/components/NewRequestForm";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUserContext } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewRequestPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect("/login?next=/requests/new");
  }

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-8 pb-16 space-y-6">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-[14.5px] text-[var(--muted)] hover:text-[var(--ink)] no-underline mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to dashboard</span>
          </Link>
          <h1 className="text-[clamp(28px,4vw,38px)] font-extrabold tracking-[-0.02em] mb-2">
            Request a website test
          </h1>
          <p className="text-[var(--muted)] max-w-[40em] m-0">
            Share your website and the flow you want us to test. Nothing is tested
            until we confirm with you in chat.
          </p>
        </div>

        <NewRequestForm />
      </main>

      <SiteFooter />
    </div>
  );
}
