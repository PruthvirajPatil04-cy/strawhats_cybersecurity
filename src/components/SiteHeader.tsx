import Link from "next/link";
import { getCurrentUserContext } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";

export async function SiteHeader() {
  const ctx = await getCurrentUserContext();

  return (
    <header className="wrap w-full flex flex-wrap items-center justify-between gap-4 py-5">
      <Link
        href="/"
        className="font-display font-extrabold text-[20px] sm:text-[22px] tracking-[-0.02em] no-underline text-[var(--ink)]"
      >
        Strawhats <span className="text-[var(--accent)]">Cyber Security</span>
      </Link>

      <nav
        aria-label="Primary navigation"
        className="flex flex-wrap items-center gap-4 sm:gap-6 text-[15px]"
      >
        <Link
          href="/how-it-works"
          className="hidden sm:inline text-[var(--muted)] hover:text-[var(--ink)] no-underline transition-colors"
        >
          How it works
        </Link>
        <Link
          href="/services"
          className="hidden sm:inline text-[var(--muted)] hover:text-[var(--ink)] no-underline transition-colors"
        >
          Services &amp; pricing
        </Link>
        <Link
          href="/about"
          className="hidden md:inline text-[var(--muted)] hover:text-[var(--ink)] no-underline transition-colors"
        >
          About
        </Link>

        <ThemeToggle />

        {ctx ? (
          <div className="flex items-center gap-2.5">
            {ctx.role === "admin" ? (
              <Link href="/admin" className="btn !py-2 !px-4 !text-[14.5px]">
                Admin panel
              </Link>
            ) : (
              <Link href="/dashboard" className="btn !py-2 !px-4 !text-[14.5px]">
                Client portal
              </Link>
            )}
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="btn-alt !py-2 !px-3.5 !text-[14px]"
              >
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <Link href="/login" className="btn !py-2.5 !px-4 !text-[15px]">
            Log in
          </Link>
        )}
      </nav>
    </header>
  );
}
