import Link from "next/link";
import {
  Activity,
  ArrowRight,
  FileWarning,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CyberHeroTerminal } from "@/components/cyber/CyberHeroTerminal";
import { CyberRadarShield } from "@/components/cyber/CyberRadarShield";
import { CyberReveal } from "@/components/cyber/CyberReveal";
import { getCurrentUserContext } from "@/lib/auth";

const TICKER_ITEMS = [
  "UPI & PAYMENT GATEWAY INTEGRITY",
  "TLS / HTTPS HEADER HYGIENE",
  "BOOKING & ENQUIRY FORM VERIFICATION",
  "ANDROID 4G PERFORMANCE PROFILING",
  "PERMISSION-FIRST HUMAN AUDITS",
  "PLAIN-ENGLISH FIX REPORTS",
  "POST-PATCH RE-TEST SIGN-OFF",
];

const SECTORS = [
  {
    code: "SEC-01",
    title: "Online shops",
    surface: "Checkout · Cart · UPI / Card / COD",
    detail:
      "Prevent silent checkout drops on mobile browsers, coupon logic bugs, and missing order alerts.",
  },
  {
    code: "SEC-02",
    title: "Clinics & healthcare",
    surface: "Appointments · TLS · Contact flows",
    detail:
      "Verify patient booking forms, confirmation SMS/emails, map links, and HTTPS data safety.",
  },
  {
    code: "SEC-03",
    title: "Restaurants & kitchens",
    surface: "Menus · Ordering · WhatsApp routes",
    detail:
      "Ensure live menus load cleanly on 4G, table reservations submit, and WhatsApp links route properly.",
  },
  {
    code: "SEC-04",
    title: "Coaching institutes",
    surface: "Admissions · Fee portal · Student auth",
    detail:
      "Audit enquiry forms, fee payment redirects, receipt downloads, and basic student login hygiene.",
  },
  {
    code: "SEC-05",
    title: "Salons & local services",
    surface: "Booking · Galleries · Lead capture",
    detail:
      "Confirm slot bookings, call buttons, heavy image loading, and Google profile handoffs.",
  },
];

const METHODOLOGY = [
  {
    code: "PILLAR 01",
    title: "Real-device flow testing",
    icon: Smartphone,
    description:
      "We step through your actual checkout, booking, and enquiry paths on real Android phones and desktop browsers—catching bugs automated scripts miss.",
  },
  {
    code: "PILLAR 02",
    title: "Baseline cyber hygiene",
    icon: ShieldCheck,
    description:
      "We inspect HTTPS redirects, security headers, form error leaks, and broken auth redirects with zero invasive scanning or customer spam.",
  },
  {
    code: "PILLAR 03",
    title: "Guided fix & re-test",
    icon: RefreshCw,
    description:
      "Every issue ships with exact steps, screenshots, and suggested fixes. Once your developer updates the site, tell us in chat and we re-verify.",
  },
];

export default async function HomePage() {
  const ctx = await getCurrentUserContext();
  const primaryHref = ctx
    ? ctx.role === "admin"
      ? "/admin"
      : "/requests/new"
    : "/login";
  const primaryLabel = ctx
    ? ctx.role === "admin"
      ? "Open admin panel"
      : "Request a test"
    : "Log in to request a test";

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      {/* Hero Command Section */}
      <section className="cyber-grid-bg border-b border-[var(--line)]">
        <div className="wrap w-full grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] gap-9 lg:gap-11 items-center pt-8 pb-14 md:py-16">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--accent)]/35 bg-[var(--surface)] text-[12px] font-mono-tech font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-4">
              <span className="cyber-beacon bg-[var(--pass)] text-[var(--pass)]" />
              <span>Website &amp; cyber hygiene · India SMBs</span>
            </div>

            <h1 className="text-[clamp(34px,5.2vw,56px)] font-extrabold tracking-[-0.03em] mb-5">
              We test your website before your customers find the problems.
            </h1>

            <p className="text-[var(--muted)] text-[18px] max-w-[34em] mb-7">
              Broken UPI checkouts, silent booking failures, slow mobile pages, or
              exposed configuration gaps. We identify issues with written owner
              permission, document fixes in plain English, and collaborate inside your
              private client portal.
            </p>

            <div className="flex flex-wrap gap-3 mb-7">
              <Link href={primaryHref} className="btn">
                <span>{primaryLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/services" className="btn-alt">
                See pricing
              </Link>
              <Link href="/how-it-works" className="btn-alt">
                How it works
              </Link>
            </div>

            {/* Structured Hero Telemetry Bar */}
            <div className="grid grid-cols-3 gap-3 pt-5 border-t border-[var(--line)] max-w-[540px]">
              <div>
                <div className="font-mono-tech text-[11px] uppercase text-[var(--muted)]">
                  Consent
                </div>
                <div className="font-display font-bold text-[16px] text-[var(--ink)]">
                  100% Owner-Signed
                </div>
              </div>
              <div>
                <div className="font-mono-tech text-[11px] uppercase text-[var(--muted)]">
                  Methodology
                </div>
                <div className="font-display font-bold text-[16px] text-[var(--ink)]">
                  Human + Real Phones
                </div>
              </div>
              <div>
                <div className="font-mono-tech text-[11px] uppercase text-[var(--muted)]">
                  Automation
                </div>
                <div className="font-display font-bold text-[16px] text-[var(--ink)]">
                  0 Auto Scanners
                </div>
              </div>
            </div>
          </div>

          <CyberHeroTerminal />
        </div>
      </section>

      {/* Live Capability Ticker */}
      <div
        className="cyber-marquee border-b border-[var(--line)] bg-[var(--surface)] py-3 overflow-hidden"
        aria-label="Testing capabilities summary"
      >
        <div className="cyber-marquee-track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="flex items-center gap-4 px-5 font-mono-tech text-[12px] font-medium tracking-[0.06em] text-[var(--muted)] whitespace-nowrap"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      <main className="wrap w-full">
        {/* Sector Matrix */}
        <section className="py-16">
          <CyberReveal>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-mono-tech text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                  01 // Sectors we protect
                </p>
                <h2 className="text-[clamp(28px,4vw,40px)] font-bold tracking-[-0.02em] m-0">
                  Built for small businesses that sell or book online
                </h2>
              </div>
              <p className="text-[var(--muted)] text-[15.5px] max-w-[28em] m-0">
                When a payment, booking, or enquiry fails silently, customers leave
                without telling you.
              </p>
            </div>
          </CyberReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {SECTORS.map((sector, idx) => (
              <CyberReveal key={sector.code} delayMs={idx * 65}>
                <article className="cyber-card p-5 h-full flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono-tech text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--accent)]/10 text-[var(--accent)]">
                      {sector.code}
                    </span>
                    <Activity className="w-3.5 h-3.5 text-[var(--muted)]" />
                  </div>
                  <h3 className="text-[18px] font-bold mb-1.5">{sector.title}</h3>
                  <p className="font-mono-tech text-[11.5px] text-[var(--accent)] mb-2.5">
                    {sector.surface}
                  </p>
                  <p className="text-[var(--muted)] text-[14.5px] m-0 mt-auto">
                    {sector.detail}
                  </p>
                </article>
              </CyberReveal>
            ))}
          </div>
        </section>

        {/* Inspection Methodology + Cyber Radar Telemetry */}
        <section className="py-16 border-t border-[var(--line)] space-y-8">
          <CyberReveal>
            <div>
              <p className="font-mono-tech text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                02 // Inspection architecture
              </p>
              <h2 className="text-[clamp(28px,4vw,40px)] font-bold tracking-[-0.02em] mb-3">
                Structured testing backed by human judgment
              </h2>
              <p className="text-[var(--muted)] max-w-[40em] m-0">
                No automated attack bots, no generic PDF dumps. Every engagement moves
                through three disciplined phases inside your private portal.
              </p>
            </div>
          </CyberReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {METHODOLOGY.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <CyberReveal key={pillar.code} delayMs={idx * 80}>
                  <div className="cyber-card p-6 h-full">
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-mono-tech text-[11.5px] font-semibold text-[var(--muted)]">
                        {pillar.code}
                      </span>
                      <div className="p-2 rounded-lg bg-[var(--accent)]/10 text-[var(--accent)]">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-[20px] font-bold mb-2">{pillar.title}</h3>
                    <p className="text-[var(--muted)] text-[15px] m-0">
                      {pillar.description}
                    </p>
                  </div>
                </CyberReveal>
              );
            })}
          </div>

          <CyberReveal delayMs={120}>
            <CyberRadarShield />
          </CyberReveal>
        </section>

        {/* Sample Advisory Finding */}
        <section className="py-16 border-t border-[var(--line)]">
          <CyberReveal>
            <div className="grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-8 items-start">
              <div>
                <p className="font-mono-tech text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                  03 // Sample finding briefing
                </p>
                <h2 className="text-[clamp(28px,4vw,40px)] font-bold tracking-[-0.02em] mb-3">
                  What an issue briefing looks like
                </h2>
                <p className="text-[var(--muted)] mb-5">
                  Every problem is written clearly—with reproduction steps, expected vs.
                  actual behavior, and a practical fix note you can forward straight to
                  your developer.
                </p>
                <div className="space-y-2.5 text-[14.5px] text-[var(--muted)]">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[var(--pass)] flex-none" />
                    <span>Stored privately in your encrypted client workspace</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileWarning className="w-4 h-4 text-[var(--accent)] flex-none" />
                    <span>Includes PDF export + annotated screenshots</span>
                  </div>
                </div>
              </div>

              <div className="cyber-card overflow-hidden">
                <div className="px-6 py-3.5 border-b border-[var(--line)] bg-[var(--bg)]/60 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-tech text-[12px] text-[var(--muted)]">
                    ADVISORY ID: SH-UPI-2026-04
                  </span>
                  <span className="bg-[var(--fail)] text-white rounded-full px-3 py-0.5 font-mono-tech text-[11.5px] font-bold">
                    SEVERITY: CRITICAL
                  </span>
                </div>

                <div className="p-6">
                  <h3 className="text-[19px] font-bold mb-4">
                    Payment page renders blank white screen after choosing UPI
                  </h3>

                  <dl className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-x-4 gap-y-3 text-[15px] m-0">
                    <dt className="font-mono-tech text-[12.5px] uppercase text-[var(--muted)] pt-0.5">
                      Steps
                    </dt>
                    <dd className="m-0">
                      Add any product to cart, open checkout, select UPI on Android Chrome.
                    </dd>
                    <dt className="font-mono-tech text-[12.5px] uppercase text-[var(--muted)] pt-0.5">
                      Expected
                    </dt>
                    <dd className="m-0">
                      UPI intent opens smoothly and order confirmation completes.
                    </dd>
                    <dt className="font-mono-tech text-[12.5px] uppercase text-[var(--muted)] pt-0.5">
                      Actual
                    </dt>
                    <dd className="m-0 text-[var(--fail)] font-medium">
                      Blank white viewport. Customer payment stalls and order is lost.
                    </dd>
                    <dt className="font-mono-tech text-[12.5px] uppercase text-[var(--muted)] pt-0.5">
                      Remediation
                    </dt>
                    <dd className="m-0">
                      Enable mobile redirect callback URL and relax blocked frame policy
                      on the gateway return endpoint.
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </CyberReveal>
        </section>

        {/* Portal Launch Command CTA */}
        <section className="py-14 border-t border-[var(--line)]">
          <CyberReveal>
            <div className="cyber-card cyber-grid-bg p-7 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <div className="font-mono-tech text-[12px] uppercase tracking-[0.06em] text-[var(--accent)] mb-1.5">
                  04 // Ready when you are
                </div>
                <h2 className="text-[clamp(24px,3.2vw,34px)] font-bold tracking-[-0.02em] mb-2">
                  Ready to verify your website safely?
                </h2>
                <p className="text-[var(--muted)] m-0 max-w-[36em]">
                  Sign in with Google, GitHub, or Facebook to submit a test request,
                  chat with our testers before committing, and download signed PDF
                  reports in one private dashboard.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 flex-none">
                <Link href={primaryHref} className="btn">
                  <span>{primaryLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/about" className="btn-alt bg-[var(--surface)]">
                  Rules of engagement
                </Link>
              </div>
            </div>
          </CyberReveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
