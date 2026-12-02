import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUserContext } from "@/lib/auth";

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

      <main className="wrap w-full">
        {/* Hero */}
        <section className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-8 md:gap-11 items-center pt-6 pb-16 md:py-14">
          <div>
            <p className="text-[13.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-3">
              Website &amp; security testing for Indian small businesses
            </p>
            <h1 className="text-[clamp(36px,5.4vw,58px)] font-extrabold tracking-[-0.03em] mb-5">
              We test your website before your customers find the problems.
            </h1>
            <p className="text-[var(--muted)] text-[18.5px] max-w-[32em] mb-7">
              Broken checkout, a booking form that never sends, a page that crawls on
              mobile data, or a basic security gap. We find these issues, explain them
              in plain language, and help you get them fixed inside our client portal.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={primaryHref} className="btn">
                {primaryLabel}
              </Link>
              <Link href="/services" className="btn-alt">
                See pricing
              </Link>
              <Link href="/how-it-works" className="btn-alt">
                How it works
              </Link>
            </div>
            <p className="text-[13.5px] text-[var(--muted)] mt-4">
              Owner permission required for every test. Log in with Google, GitHub, or
              Facebook to submit a request or talk to us directly.
            </p>
          </div>

          <div
            className="card p-5 text-[15px]"
            aria-label="Example test run"
          >
            <h2 className="text-[17px] font-bold mb-1">
              Test run: online clothing shop
            </h2>
            <small className="text-[var(--muted)] block">
              Tested on 2 browsers and 3 phones
            </small>
            <ul className="list-none m-0 mt-3.5 p-0">
              <li className="flex gap-2.5 py-2.5 border-t border-[var(--line)]">
                <span className="flex-none w-[54px] font-semibold text-[13px] text-[var(--pass)]">
                  Passed
                </span>
                <span>Search and product filters</span>
              </li>
              <li className="flex gap-2.5 py-2.5 border-t border-[var(--line)]">
                <span className="flex-none w-[54px] font-semibold text-[13px] text-[var(--pass)]">
                  Passed
                </span>
                <span>Add to cart</span>
              </li>
              <li className="flex gap-2.5 py-2.5 border-t border-[var(--line)]">
                <span className="flex-none w-[54px] font-semibold text-[13px] text-[var(--fail)]">
                  Failed
                </span>
                <span>UPI payment returns a blank page on Android</span>
              </li>
              <li className="flex gap-2.5 py-2.5 border-t border-[var(--line)]">
                <span className="flex-none w-[54px] font-semibold text-[13px] text-[var(--warn)]">
                  Slow
                </span>
                <span>Home page takes 7 seconds on mobile data</span>
              </li>
              <li className="flex gap-2.5 py-2.5 border-t border-[var(--line)]">
                <span className="flex-none w-[54px] font-semibold text-[13px] text-[var(--fail)]">
                  Failed
                </span>
                <span>Order confirmation email never arrives</span>
              </li>
            </ul>
            <div className="mt-3 pt-3 border-t-[1.5px] border-[var(--ink)] font-semibold">
              2 failed, 1 slow, 2 passed. Fix list included.
            </div>
          </div>
        </section>

        {/* Who we help */}
        <section className="py-14 border-t border-[var(--line)]">
          <h2 className="text-[clamp(28px,4vw,40px)] font-bold tracking-[-0.02em] mb-3">
            Built for small businesses that sell or take bookings online
          </h2>
          <p className="text-[var(--muted)] max-w-[38em] mb-8">
            If a customer can&apos;t complete the form, payment, or booking, you lose
            them without ever knowing.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="pt-4 border-t-2 border-[var(--ink)]">
              <h3 className="text-[18px] font-bold mb-1.5">Online shops</h3>
              <p className="text-[var(--muted)] text-[15px] m-0">
                Cart, checkout, UPI, card and COD payments, mobile product pages.
              </p>
            </div>
            <div className="pt-4 border-t-2 border-[var(--ink)]">
              <h3 className="text-[18px] font-bold mb-1.5">Clinics</h3>
              <p className="text-[var(--muted)] text-[15px] m-0">
                Appointment forms, confirmation messages, map and call buttons.
              </p>
            </div>
            <div className="pt-4 border-t-2 border-[var(--ink)]">
              <h3 className="text-[18px] font-bold mb-1.5">
                Restaurants &amp; cloud kitchens
              </h3>
              <p className="text-[var(--muted)] text-[15px] m-0">
                Online menu, ordering, table booking, WhatsApp order buttons.
              </p>
            </div>
            <div className="pt-4 border-t-2 border-[var(--ink)]">
              <h3 className="text-[18px] font-bold mb-1.5">Coaching classes</h3>
              <p className="text-[var(--muted)] text-[15px] m-0">
                Enquiry and registration forms, fee payment, student logins.
              </p>
            </div>
            <div className="pt-4 border-t-2 border-[var(--ink)]">
              <h3 className="text-[18px] font-bold mb-1.5">
                Salons &amp; local services
              </h3>
              <p className="text-[var(--muted)] text-[15px] m-0">
                Booking forms, galleries, contact buttons, Google profile links.
              </p>
            </div>
          </div>
        </section>

        {/* Sample finding */}
        <section className="py-14 border-t border-[var(--line)]">
          <h2 className="text-[clamp(28px,4vw,40px)] font-bold tracking-[-0.02em] mb-3">
            What a finding looks like
          </h2>
          <p className="text-[var(--muted)] max-w-[36em] mb-8">
            No jargon. Every issue is written so you can forward it to your developer
            as is.
          </p>
          <div className="card p-6 max-w-[660px]">
            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              <span className="bg-[var(--fail)] text-white rounded-full px-3 py-0.5 text-[13px] font-semibold">
                Critical
              </span>
              <strong className="text-[17px]">
                Payment page is blank after choosing UPI
              </strong>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-x-4 gap-y-2 text-[15.5px] m-0">
              <dt className="text-[var(--muted)] font-medium">Steps</dt>
              <dd className="m-0">
                Add any item, go to checkout, choose UPI on Android Chrome.
              </dd>
              <dt className="text-[var(--muted)] font-medium">Expected</dt>
              <dd className="m-0">UPI app opens and the order completes.</dd>
              <dt className="text-[var(--muted)] font-medium">Actual</dt>
              <dd className="m-0">Blank white page. The order is not placed.</dd>
              <dt className="text-[var(--muted)] font-medium">Suggested fix</dt>
              <dd className="m-0">
                Check the payment gateway&apos;s mobile redirect setting.
              </dd>
            </dl>
          </div>
        </section>

        {/* Portal CTA */}
        <section className="py-14 border-t border-[var(--line)]">
          <div className="card p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h2 className="text-[clamp(24px,3.2vw,32px)] font-bold tracking-[-0.02em] mb-2">
                Ready to have your website checked?
              </h2>
              <p className="text-[var(--muted)] m-0 max-w-[34em]">
                Log in to our portal to send a test request, chat with us before you
                decide, or download your reports in one place.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 flex-none">
              <Link href={primaryHref} className="btn">
                {primaryLabel}
              </Link>
              <Link href="/about" className="btn-alt">
                Our safety promise
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
