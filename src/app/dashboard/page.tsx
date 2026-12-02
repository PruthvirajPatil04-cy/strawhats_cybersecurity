import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquare, Plus } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  REQUEST_CLIENT_COLUMNS,
  TEST_TYPE_LABELS,
  type ClientRequestRow,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect("/login?next=/dashboard");
  }

  const supabase = await createClient();

  const [{ data: requestsData }, { data: unreadMessages }] = await Promise.all([
    supabase
      .from("requests")
      .select(REQUEST_CLIENT_COLUMNS)
      .eq("client_id", ctx.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("id, request_id")
      .eq("client_id", ctx.user.id)
      .eq("sender_role", "admin")
      .eq("read_by_client", false),
  ]);

  const requests = (requestsData ?? []) as ClientRequestRow[];
  const unreadByReq = new Map<string, number>();
  let unreadGeneral = 0;

  for (const m of unreadMessages ?? []) {
    if (m.request_id) {
      unreadByReq.set(m.request_id, (unreadByReq.get(m.request_id) ?? 0) + 1);
    } else {
      unreadGeneral += 1;
    }
  }

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-8 pb-16 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)] mb-1">
              Client portal
            </p>
            <h1 className="text-[clamp(28px,4vw,38px)] font-extrabold tracking-[-0.02em]">
              Welcome, {ctx.profile?.name || "there"}
            </h1>
            <p className="text-[var(--muted)] m-0">
              Track your website test requests, chat with our testers, and download
              your reports.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/chat" className="btn-alt">
              <MessageSquare className="w-4 h-4" />
              <span>Talk to us</span>
              {unreadGeneral > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] text-[12px] font-bold">
                  {unreadGeneral}
                </span>
              )}
            </Link>
            <Link href="/requests/new" className="btn">
              <Plus className="w-4 h-4" />
              <span>New test request</span>
            </Link>
          </div>
        </div>

        <section className="card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-bold mb-1">
              Have a question before sending a test request?
            </h2>
            <p className="text-[15px] text-[var(--muted)] m-0">
              Use our general chat to ask what plan fits your site or check test
              timelines before submitting.
            </p>
          </div>
          <Link href="/chat" className="btn-alt flex-none">
            Open &ldquo;Talk to us&rdquo; chat
          </Link>
        </section>

        <section className="space-y-4">
          <h2 className="text-[22px] font-bold">Your test requests</h2>

          {requests.length === 0 ? (
            <div className="card p-8 text-center space-y-3">
              <p className="text-[17px] font-semibold m-0">
                You haven&apos;t submitted a test request yet.
              </p>
              <p className="text-[var(--muted)] text-[15px] max-w-[32em] mx-auto m-0">
                Tell us which website flow matters most — like UPI checkout or your
                booking form — and we&apos;ll confirm before testing.
              </p>
              <div className="pt-2">
                <Link href="/requests/new" className="btn">
                  Create your first request
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-3.5">
              {requests.map((req) => {
                const unread = unreadByReq.get(req.id) ?? 0;
                return (
                  <Link
                    key={req.id}
                    href={`/requests/${req.id}`}
                    className="card p-5 no-underline hover:border-[var(--accent)] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5 mb-1">
                        <h3 className="text-[19px] font-bold text-[var(--ink)]">
                          {req.business_name}
                        </h3>
                        <StatusBadge status={req.status} />
                        {unread > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[12px] font-bold bg-[var(--accent)] text-[var(--accent-ink)]">
                            {unread} new {unread === 1 ? "reply" : "replies"}
                          </span>
                        )}
                      </div>
                      <p className="text-[14.5px] text-[var(--muted)] m-0 truncate">
                        {req.website_url} · {TEST_TYPE_LABELS[req.test_type]}
                      </p>
                    </div>

                    <div className="text-[14px] text-[var(--muted)] flex-none sm:text-right">
                      <div>
                        {new Date(req.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                      <span className="text-[var(--accent)] font-semibold">
                        Open request &rarr;
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
