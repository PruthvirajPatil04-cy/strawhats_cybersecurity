import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getContactEmail } from "@/lib/env";

export default function PrivacyPage() {
  const email = getContactEmail();

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-10 pb-16 max-w-[740px]">
        <p className="text-[13.5px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-2">
          Privacy policy
        </p>
        <h1 className="text-[clamp(30px,4vw,42px)] font-extrabold tracking-[-0.03em] mb-6">
          What data we store and why
        </h1>

        <div className="space-y-6 text-[var(--muted)]">
          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              1. Account details from OAuth login
            </h2>
            <p className="m-0">
              When you sign in using Google, GitHub, or Facebook, we store your display
              name, email address, profile picture URL (if provided), and OAuth
              provider name in our database so we can identify your workspace and keep
              your requests private to you.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              2. Test requests, chat messages, and uploaded files
            </h2>
            <p className="m-0">
              When you submit a test request or send a message in the portal, we store
              your business name, website URL, test scope, phone or WhatsApp number,
              permission confirmation, chat messages, and any screenshots or PDF reports
              uploaded to your request. Files are stored in a private storage bucket and
              accessed only via short-lived signed links.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              3. Who can see your data
            </h2>
            <p className="m-0">
              Row-level security ensures you can only view your own requests, messages,
              and attachments. Only authorized Strawhats Cyber Security administrators
              can view client requests to perform and coordinate the requested testing.
              We never sell or share your data with third-party marketers.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="text-[20px] font-bold text-[var(--ink)] mb-2">
              4. Deletion &amp; contact
            </h2>
            <p className="m-0">
              You can request deletion of your account, requests, messages, and
              uploaded files at any time by emailing{" "}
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
