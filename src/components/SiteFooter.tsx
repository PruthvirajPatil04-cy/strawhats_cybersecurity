import Link from "next/link";
import { getContactEmail } from "@/lib/env";

export function SiteFooter() {
  const email = getContactEmail();

  return (
    <footer className="wrap w-full mt-auto py-9 pb-12 border-t border-[var(--line)] text-[var(--muted)] text-[14.5px] flex flex-wrap justify-between items-center gap-4">
      <span>
        &copy; {new Date().getFullYear()} Strawhats Cyber Security. Website testing
        for small businesses in India.
      </span>

      <div className="flex flex-wrap items-center gap-5">
        <Link href="/how-it-works" className="hover:text-[var(--ink)] no-underline">
          How it works
        </Link>
        <Link href="/services" className="hover:text-[var(--ink)] no-underline">
          Pricing
        </Link>
        <Link href="/about" className="hover:text-[var(--ink)] no-underline">
          About
        </Link>
        <Link href="/privacy" className="hover:text-[var(--ink)] no-underline">
          Privacy
        </Link>
        <Link href="/terms" className="hover:text-[var(--ink)] no-underline">
          Terms
        </Link>
        <a
          href={`mailto:${email}`}
          className="hover:text-[var(--ink)] no-underline font-medium text-[var(--ink)]"
        >
          {email}
        </a>
      </div>
    </footer>
  );
}
