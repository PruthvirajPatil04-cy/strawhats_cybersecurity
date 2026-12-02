import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function HowItWorksPage() {
  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-10 pb-16">
        <div className="max-w-[44em] mb-10">
          <p className="text-[13.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
            How it works
          </p>
          <h1 className="text-[clamp(32px,4.5vw,48px)] font-extrabold tracking-[-0.03em] mb-4">
            Six clear steps from request to verified fix
          </h1>
          <p className="text-[var(--muted)] text-[18px] m-0">
            You stay in control at every stage, and nothing is ever tested without your
            written permission.
          </p>
        </div>

        <ol className="steps-list grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
          <li className="card p-6">
            <h2 className="text-[20px] font-bold mb-2">1. Log in</h2>
            <p className="text-[var(--muted)] text-[15.5px] m-0">
              Sign in with your Google, GitHub, or Facebook account. Takes 10 seconds
              and creates your private business workspace.
            </p>
          </li>
          <li className="card p-6">
            <h2 className="text-[20px] font-bold mb-2">2. Send a request</h2>
            <p className="text-[var(--muted)] text-[15.5px] m-0">
              Share your business name, website URL, what flow matters most (UPI
              checkout, booking form, enquiry, or security check), and confirm owner
              permission.
            </p>
          </li>
          <li className="card p-6">
            <h2 className="text-[20px] font-bold mb-2">3. We confirm</h2>
            <p className="text-[var(--muted)] text-[15.5px] m-0">
              We review your request, check scope, and confirm the test plan with you
              before testing begins.
            </p>
          </li>
          <li className="card p-6">
            <h2 className="text-[20px] font-bold mb-2">4. We chat</h2>
            <p className="text-[var(--muted)] text-[15.5px] m-0">
              Ask questions, share screenshots, or coordinate test accounts directly in
              real-time chat inside the portal.
            </p>
          </li>
          <li className="card p-6">
            <h2 className="text-[20px] font-bold mb-2">5. You get a report</h2>
            <p className="text-[var(--muted)] text-[15.5px] m-0">
              Download your plain-language PDF report and screenshots right from your
              request page — written clearly so your developer can act fast.
            </p>
          </li>
          <li className="card p-6">
            <h2 className="text-[20px] font-bold mb-2">6. We help fix and re-test</h2>
            <p className="text-[var(--muted)] text-[15.5px] m-0">
              Once your team applies the fixes, tell us in chat. We re-test the flow
              and mark the request Done when everything passes.
            </p>
          </li>
        </ol>

        <section className="card p-7 sm:p-9 mb-10">
          <h2 className="text-[26px] font-bold tracking-[-0.02em] mb-3">
            Why we use a logged-in portal
          </h2>
          <p className="text-[var(--muted)] mb-4">
            Public pages only explain who we are and how we work. Real testing involves
            sensitive details — your website flows, screenshots, bug reports, and
            owner permission records — so all real work happens inside your private
            client portal.
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-5 m-0 text-[15.5px] text-[var(--muted)]">
            <li>Live status tracking from New to Done</li>
            <li>Private real-time chat with our testers</li>
            <li>Secure screenshot uploads and PDF report downloads</li>
            <li>General &ldquo;Talk to us&rdquo; chat even before your first request</li>
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="btn">
            Log in to request a test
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
