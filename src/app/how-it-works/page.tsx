import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Lock,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { CyberReveal } from "@/components/cyber/CyberReveal";

const PHASES = [
  {
    phase: "PHASE 01",
    badge: "Auth · 10 sec",
    title: "Log in with OAuth",
    icon: Lock,
    description:
      "Sign in using your verified Google, GitHub, or Facebook account. This provisions your isolated business workspace—no extra passwords to remember.",
  },
  {
    phase: "PHASE 02",
    badge: "Status: New",
    title: "Send a test request",
    icon: Send,
    description:
      "Provide your business name, website URL, target flow (UPI checkout, booking form, enquiry, or security check), WhatsApp contact, and owner permission sign-off.",
  },
  {
    phase: "PHASE 03",
    badge: "Status: In review",
    title: "Scope confirmation",
    icon: ShieldCheck,
    description:
      "Our team verifies your permission confirmation, checks your target scope inside the admin console, and aligns with you before touching any flow.",
  },
  {
    phase: "PHASE 04",
    badge: "Status: Testing",
    title: "Real-time portal chat",
    icon: MessageSquare,
    description:
      "Share temporary staging credentials or ask questions directly inside live chat while we test across real mobile devices and browsers.",
  },
  {
    phase: "PHASE 05",
    badge: "Status: Report ready",
    title: "Receive plain-English report",
    icon: FileText,
    description:
      "Download your severity-ranked PDF report and annotated screenshots directly from your private request timeline.",
  },
  {
    phase: "PHASE 06",
    badge: "Status: Fixing → Done",
    title: "Fix support & re-test",
    icon: RefreshCw,
    description:
      "Hand the findings to your developer, tell us in chat once fixes deploy, and we re-verify every broken path before marking the audit Done.",
  },
];

const PORTAL_GUARANTEES = [
  "Live status timeline from New through Done",
  "Row-level database isolation per business account",
  "Signed URL downloads for private PDF reports & screenshots",
  "Pre-request 'Talk to us' chat if you have questions first",
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <section className="cyber-grid-bg border-b border-[var(--line)]">
        <div className="wrap w-full py-12 md:py-14">
          <div className="max-w-[46em]">
            <div className="inline-flex items-center gap-2 font-mono-tech text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2.5">
              <span className="cyber-beacon bg-[var(--accent)] text-[var(--accent)]" />
              <span>Operational workflow // 6 phases</span>
            </div>
            <h1 className="text-[clamp(32px,4.5vw,48px)] font-extrabold tracking-[-0.03em] mb-4">
              Six clear steps from request to verified fix
            </h1>
            <p className="text-[var(--muted)] text-[18px] m-0">
              Every engagement follows a predictable, auditable pipeline—nothing is
              ever tested without your written owner authorization.
            </p>
          </div>
        </div>
      </section>

      <main className="wrap w-full py-12 pb-16 space-y-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PHASES.map((step, idx) => {
            const Icon = step.icon;
            return (
              <CyberReveal key={step.phase} delayMs={idx * 70}>
                <article className="cyber-card p-6 h-full flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="font-mono-tech text-[11.5px] font-bold px-2.5 py-0.5 rounded bg-[var(--accent)]/10 text-[var(--accent)]">
                      {step.phase}
                    </span>
                    <div className="p-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)]">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <h2 className="text-[20px] font-bold mb-2">{step.title}</h2>
                  <p className="text-[var(--muted)] text-[15px] mb-4 flex-1">
                    {step.description}
                  </p>
                  <div className="pt-3 border-t border-[var(--line)] font-mono-tech text-[11.5px] text-[var(--muted)]">
                    {step.badge}
                  </div>
                </article>
              </CyberReveal>
            );
          })}
        </div>

        <CyberReveal>
          <section className="cyber-card p-7 sm:p-9">
            <p className="font-mono-tech text-[12px] uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
              Portal architecture
            </p>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] mb-3">
              Why testing work happens inside the logged-in portal
            </h2>
            <p className="text-[var(--muted)] mb-5 max-w-[46em]">
              Public marketing pages only introduce how we work. Real audits involve
              sensitive business details—target URLs, test notes, screenshots, security
              findings, and owner permission records—so everything lives inside your
              authenticated portal.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {PORTAL_GUARANTEES.map((item) => (
                <div
                  key={item}
                  className="p-3.5 rounded-lg bg-[var(--bg)]/70 border border-[var(--line)] flex items-center gap-2.5 text-[15px]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[var(--pass)] flex-none" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </section>
        </CyberReveal>

        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="btn">
            <span>Log in to request a test</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/services" className="btn-alt">
            View services &amp; pricing
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
