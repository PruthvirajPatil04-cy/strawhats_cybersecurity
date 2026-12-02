import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function ServicesPage() {
  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-10 pb-16">
        <div className="max-w-[44em] mb-10">
          <p className="text-[13.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
            Services &amp; pricing
          </p>
          <h1 className="text-[clamp(32px,4.5vw,48px)] font-extrabold tracking-[-0.03em] mb-4">
            Simple pricing
          </h1>
          <p className="text-[var(--muted)] text-[18px] m-0">
            Every plan ends with a written report you can hand straight to your
            developer. Prices shown are examples.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
          <div className="card p-6 flex flex-col">
            <h2 className="text-[22px] font-bold">Basic audit</h2>
            <div className="font-display font-extrabold text-[34px] my-2.5">
              ₹4,999{" "}
              <small className="font-sans font-normal text-[15px] text-[var(--muted)]">
                one time
              </small>
            </div>
            <ul className="pl-5 mt-3 mb-6 space-y-2 text-[15.5px] text-[var(--muted)] flex-1">
              <li>One key flow tested (checkout, booking or enquiry)</li>
              <li>2 browsers and 1 phone</li>
              <li>Report with screenshots and severity</li>
            </ul>
            <Link href="/login" className="btn-alt w-full">
              Log in to request
            </Link>
          </div>

          <div className="card p-6 flex flex-col border-2 border-[var(--accent)]">
            <div className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--accent)] mb-1">
              Most popular
            </div>
            <h2 className="text-[22px] font-bold">Standard audit</h2>
            <div className="font-display font-extrabold text-[34px] my-2.5">
              ₹12,999{" "}
              <small className="font-sans font-normal text-[15px] text-[var(--muted)]">
                one time
              </small>
            </div>
            <ul className="pl-5 mt-3 mb-6 space-y-2 text-[15.5px] text-[var(--muted)] flex-1">
              <li>Everything in Basic</li>
              <li>Mobile, tablet and desktop coverage</li>
              <li>Speed, SEO basics and accessibility checks</li>
              <li>Plain-language fix suggestions</li>
              <li>One free re-test after fixes</li>
            </ul>
            <Link href="/login" className="btn w-full">
              Log in to request
            </Link>
          </div>

          <div className="card p-6 flex flex-col">
            <h2 className="text-[22px] font-bold">Monthly monitoring</h2>
            <div className="font-display font-extrabold text-[34px] my-2.5">
              ₹3,999{" "}
              <small className="font-sans font-normal text-[15px] text-[var(--muted)]">
                per month
              </small>
            </div>
            <ul className="pl-5 mt-3 mb-6 space-y-2 text-[15.5px] text-[var(--muted)] flex-1">
              <li>Re-test every month and after site updates</li>
              <li>Priority issue alerts</li>
              <li>Fix coordination with a trusted developer</li>
            </ul>
            <Link href="/login" className="btn-alt w-full">
              Log in to request
            </Link>
          </div>
        </div>

        <section className="pt-10 border-t border-[var(--line)]">
          <h2 className="text-[28px] font-bold tracking-[-0.02em] mb-2">
            Not sure which plan fits?
          </h2>
          <p className="text-[var(--muted)] max-w-[38em] mb-5">
            Log in and use our &ldquo;Talk to us&rdquo; chat before submitting a
            request. Tell us about your business and we&apos;ll recommend the lightest
            check you need.
          </p>
          <Link href="/login" className="btn">
            Log in to talk to us
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
