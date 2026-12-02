import Link from "next/link";
import { ArrowRight, Ban, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CyberRadarShield } from "@/components/cyber/CyberRadarShield";
import { CyberReveal } from "@/components/cyber/CyberReveal";

export default function AboutPage() {
  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <section className="cyber-grid-bg border-b border-[var(--line)]">
        <div className="wrap w-full py-12 md:py-14">
          <div className="max-w-[46em]">
            <div className="inline-flex items-center gap-2 font-mono-tech text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2.5">
              <span className="cyber-beacon bg-[var(--pass)] text-[var(--pass)]" />
              <span>Rules of engagement // Ethics charter</span>
            </div>
            <h1 className="text-[clamp(32px,4.5vw,48px)] font-extrabold tracking-[-0.03em] mb-4">
              Helping small Indian businesses run reliable, safe websites
            </h1>
            <p className="text-[var(--muted)] text-[18px] m-0">
              Most shops, clinics, restaurants, and coaching institutes don&apos;t have
              an in-house QA or AppSec team. Strawhats Cyber Security delivers
              permission-first human verification in plain English.
            </p>
          </div>
        </div>
      </section>

      <main className="wrap w-full py-12 pb-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <CyberReveal>
            <section className="cyber-card p-6 sm:p-7 h-full">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-[var(--pass)]" />
                  <h2 className="text-[22px] font-bold">Authorized scope</h2>
                </div>
                <span className="font-mono-tech text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--pass)]/12 text-[var(--pass)]">
                  IN SCOPE
                </span>
              </div>
              <ul className="pl-5 m-0 space-y-3 text-[15.5px] text-[var(--muted)]">
                <li>
                  Test real customer journeys (UPI &amp; card checkouts, booking forms,
                  enquiry forms, mobile load speed) on real phones and browsers.
                </li>
                <li>
                  Check baseline security hygiene (missing HTTPS redirects, exposed
                  error traces, broken auth redirects, weak headers).
                </li>
                <li>
                  Deliver screenshot-backed, severity-ranked reports written clearly for
                  any agency or freelance developer.
                </li>
                <li>
                  Collaborate inside encrypted portal chat to clarify fixes and re-test
                  every patched workflow.
                </li>
              </ul>
            </section>
          </CyberReveal>

          <CyberReveal delayMs={80}>
            <section className="cyber-card p-6 sm:p-7 h-full">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5">
                  <Ban className="w-5 h-5 text-[var(--fail)]" />
                  <h2 className="text-[22px] font-bold">Hard boundaries</h2>
                </div>
                <span className="font-mono-tech text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--fail)]/12 text-[var(--fail)]">
                  STRICTLY BLOCKED
                </span>
              </div>
              <ul className="pl-5 m-0 space-y-3 text-[15.5px] text-[var(--muted)]">
                <li>
                  We <strong>never</strong> test any domain without the website
                  owner&apos;s explicit, recorded consent.
                </li>
                <li>
                  This web application only collects requests—it <strong>never</strong>{" "}
                  scans, crawls, fuzzes, or probes any URL automatically.
                </li>
                <li>
                  We never run destructive load/DDoS tests, spam customer inboxes, or
                  touch private third-party records.
                </li>
                <li>
                  We never hand you noisy, unverified automated scanner dumps filled
                  with jargon.
                </li>
              </ul>
            </section>
          </CyberReveal>
        </div>

        <CyberReveal delayMs={100}>
          <section className="cyber-card p-7 sm:p-8 border-[var(--accent)]/50">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)] flex-none">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="font-mono-tech text-[11.5px] uppercase tracking-[0.06em] text-[var(--accent)] mb-1">
                  Written authorization gate
                </div>
                <h2 className="text-[22px] font-bold mb-2">
                  Our permission-first commitment
                </h2>
                <p className="text-[var(--muted)] m-0 mb-3">
                  Every request submitted in the portal enforces an explicit sign-off:{" "}
                  <em className="text-[var(--ink)] font-medium">
                    &ldquo;I own this website or have permission to have it tested.&rdquo;
                  </em>{" "}
                  Before any test begins, our team reviews the request and confirms
                  boundaries with you directly in chat.
                </p>
                <div className="inline-flex items-center gap-2 text-[13.5px] font-mono-tech text-[var(--pass)]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Enforced in both portal UI &amp; PostgreSQL row-level rules</span>
                </div>
              </div>
            </div>
          </section>
        </CyberReveal>

        <CyberReveal delayMs={140}>
          <CyberRadarShield />
        </CyberReveal>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/login" className="btn">
            <span>Log in to request a test</span>
            <ArrowRight className="w-4 h-4" />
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
