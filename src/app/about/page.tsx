import Link from "next/link";
import { ShieldCheck, Ban, CheckCircle2 } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function AboutPage() {
  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-10 pb-16">
        <div className="max-w-[44em] mb-10">
          <p className="text-[13.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
            About &amp; purpose
          </p>
          <h1 className="text-[clamp(32px,4.5vw,48px)] font-extrabold tracking-[-0.03em] mb-4">
            Helping small Indian businesses run reliable, safe websites
          </h1>
          <p className="text-[var(--muted)] text-[18px] m-0">
            Most small shops, clinics, restaurants, and coaching institutes don&apos;t
            have an in-house QA or security team. Strawhats Cyber Security bridges that
            gap with practical, human-led checks in plain English.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          <section className="card p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <CheckCircle2 className="w-5 h-5 text-[var(--pass)]" />
              <h2 className="text-[22px] font-bold">What we do</h2>
            </div>
            <ul className="pl-5 m-0 space-y-2.5 text-[15.5px] text-[var(--muted)]">
              <li>
                Test real customer journeys (UPI &amp; card checkouts, booking forms,
                enquiry forms, mobile speed) on real phones and browsers.
              </li>
              <li>
                Check common small-business security basics (broken redirects, exposed
                forms, missing HTTPS, misconfigured headers).
              </li>
              <li>
                Deliver clear, screenshot-backed reports you can hand straight to any
                freelancer or agency developer.
              </li>
              <li>
                Stay available in portal chat to clarify fixes and re-test after
                updates.
              </li>
            </ul>
          </section>

          <section className="card p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <Ban className="w-5 h-5 text-[var(--fail)]" />
              <h2 className="text-[22px] font-bold">What we don&apos;t do</h2>
            </div>
            <ul className="pl-5 m-0 space-y-2.5 text-[15.5px] text-[var(--muted)]">
              <li>
                We <strong>never</strong> test any website without the owner&apos;s
                explicit permission.
              </li>
              <li>
                This web portal only collects test requests — it{" "}
                <strong>never</strong> scans, crawls, or probes any URL automatically.
              </li>
              <li>
                We do not run destructive load/DDoS attacks, spam your customer forms,
                or access private customer records.
              </li>
              <li>
                We do not sell jargon-filled automated PDF dumps that leave you stuck
                figuring out what to fix.
              </li>
            </ul>
          </section>
        </div>

        <section className="card p-7 sm:p-8 border-[var(--accent)]/50 mb-10">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-[var(--accent)] flex-none mt-1" />
            <div>
              <h2 className="text-[22px] font-bold mb-2">
                Our permission-first commitment
              </h2>
              <p className="text-[var(--muted)] m-0">
                Every request inside our portal requires you to confirm:{" "}
                <em className="text-[var(--ink)] font-medium">
                  &ldquo;I own this website or have permission to have it tested.&rdquo;
                </em>{" "}
                Before we run any test, our team verifies your request in the admin
                panel and confirms scope with you in chat.
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="btn">
            Log in to request a test
          </Link>
          <Link href="/how-it-works" className="btn-alt">
            See how the portal works
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
