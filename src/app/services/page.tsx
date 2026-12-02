import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CyberReveal } from "@/components/cyber/CyberReveal";

const TIERS = [
  {
    code: "TIER 01",
    name: "Basic audit",
    price: "₹4,999",
    cadence: "one time",
    featured: false,
    features: [
      "One key flow tested (checkout, booking or enquiry)",
      "2 browsers and 1 phone",
      "Report with screenshots and severity",
    ],
  },
  {
    code: "TIER 02 · RECOMMENDED",
    name: "Standard audit",
    price: "₹12,999",
    cadence: "one time",
    featured: true,
    features: [
      "Everything in Basic",
      "Mobile, tablet and desktop coverage",
      "Speed, SEO basics and accessibility checks",
      "Plain-language fix suggestions",
      "One free re-test after fixes",
    ],
  },
  {
    code: "TIER 03",
    name: "Monthly monitoring",
    price: "₹3,999",
    cadence: "per month",
    featured: false,
    features: [
      "Re-test every month and after site updates",
      "Priority issue alerts",
      "Fix coordination with a trusted developer",
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <section className="cyber-grid-bg border-b border-[var(--line)]">
        <div className="wrap w-full py-12 md:py-14">
          <div className="max-w-[46em]">
            <div className="inline-flex items-center gap-2 font-mono-tech text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2.5">
              <span className="cyber-beacon bg-[var(--accent)] text-[var(--accent)]" />
              <span>Services &amp; transparent pricing</span>
            </div>
            <h1 className="text-[clamp(32px,4.5vw,48px)] font-extrabold tracking-[-0.03em] mb-4">
              Simple, predictable pricing
            </h1>
            <p className="text-[var(--muted)] text-[18px] m-0">
              Every plan ends with a clear written report you can hand straight to your
              developer. Prices shown are examples.
            </p>
          </div>
        </div>
      </section>

      <main className="wrap w-full py-12 pb-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {TIERS.map((tier, idx) => (
            <CyberReveal key={tier.name} delayMs={idx * 80}>
              <div
                className={`cyber-card p-6 sm:p-7 h-full flex flex-col ${
                  tier.featured
                    ? "border-2 border-[var(--accent)] cyber-featured-glow"
                    : ""
                }`}
              >
                <div className="font-mono-tech text-[11.5px] font-bold uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
                  {tier.code}
                </div>
                <h2 className="text-[23px] font-bold">{tier.name}</h2>
                <div className="font-display font-extrabold text-[36px] my-3">
                  {tier.price}{" "}
                  <small className="font-sans font-normal text-[15px] text-[var(--muted)]">
                    {tier.cadence}
                  </small>
                </div>
                <ul className="list-none pl-0 mt-3 mb-7 space-y-2.5 text-[15px] text-[var(--muted)] flex-1">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[var(--pass)] flex-none mt-1" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/login"
                  className={tier.featured ? "btn w-full" : "btn-alt w-full"}
                >
                  <span>Log in to request</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </CyberReveal>
          ))}
        </div>

        <CyberReveal delayMs={120}>
          <section className="cyber-card cyber-grid-bg p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-tech text-[12px] text-[var(--accent)] mb-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>PRE-REQUEST GUIDANCE</span>
              </div>
              <h2 className="text-[26px] font-bold tracking-[-0.02em] mb-2">
                Not sure which plan fits your site?
              </h2>
              <p className="text-[var(--muted)] max-w-[38em] m-0">
                Log in and use our &ldquo;Talk to us&rdquo; portal chat before sending
                a request. Tell us what your website runs on and we&apos;ll recommend
                the lightest check you need.
              </p>
            </div>
            <Link href="/login" className="btn flex-none">
              <span>Log in to talk to us</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        </CyberReveal>
      </main>

      <SiteFooter />
    </div>
  );
}
