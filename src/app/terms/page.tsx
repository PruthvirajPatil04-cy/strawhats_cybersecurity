import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getContactEmail } from "@/lib/env";

export default function TermsPage() {
  const email = getContactEmail();

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-10 pb-16 max-w-[740px]">
        <p className="text-[13.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
          Terms of service
        </p>
        <h1 className="text-[clamp(30px,4vw,42px)] font-extrabold tracking-[-0.03em] mb-6">
          Clear rules for requesting a website test
        </h1>

        <div className="space-y-6 text-[var(--muted)]">
          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              1. Owner authorization required
            </h2>
            <p className="m-0">
              You may only submit websites or online tools that you own or have explicit
              written permission from the owner to test. Submitting third-party websites
              without authorization is strictly prohibited.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              2. Portal purpose &amp; no automated scanning
            </h2>
            <p className="m-0">
              This portal is solely for submitting test requests, communicating with our
              team, and exchanging screenshots and reports. The web application itself
              does not scan, crawl, or probe submitted URLs.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              3. Acceptable use &amp; rate limits
            </h2>
            <p className="m-0">
              To keep the portal fast and reliable for all small businesses, automated
              spam, abusive chat content, or oversized/unsupported file uploads are
              blocked and rate-limited.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              4. Governing law &amp; contact
            </h2>
            <p className="m-0">
              These terms are governed by the laws of India, with jurisdiction in
              Bengaluru, Karnataka. Questions? Email{" "}
              <a
                href={`mailto:${email}`}
                className="text-[var(--accent)] font-semibold"
              >
                {email}
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
