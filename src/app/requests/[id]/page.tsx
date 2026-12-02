import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RealtimeChat } from "@/components/RealtimeChat";
import { RequestAttachments } from "@/components/RequestAttachments";
import { RequestDetailLive } from "@/components/RequestDetailLive";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validation";
import {
  REQUEST_CLIENT_COLUMNS,
  type AttachmentRow,
  type ClientRequestRow,
  type MessageRow,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect("/login");
  }

  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }
  const supabase = await createClient();

  const { data: reqRow } = await supabase
    .from("requests")
    .select(REQUEST_CLIENT_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (!reqRow) {
    notFound();
  }

  const request = reqRow as ClientRequestRow;
  if (ctx.role !== "admin" && request.client_id !== ctx.user.id) {
    notFound();
  }

  const [{ data: messagesData }, { data: attachmentsData }] = await Promise.all([
    supabase
      .from("messages")
      .select("*")
      .eq("request_id", request.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("attachments")
      .select("*")
      .eq("request_id", request.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-8 pb-16 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={ctx.role === "admin" ? "/admin" : "/dashboard"}
            className="inline-flex items-center gap-1.5 text-[14.5px] text-[var(--muted)] hover:text-[var(--ink)] no-underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {ctx.role === "admin" ? "Back to admin panel" : "Back to dashboard"}
            </span>
          </Link>
        </div>

        <RequestDetailLive initialRequest={request} />

        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
          <RealtimeChat
            initialMessages={(messagesData ?? []) as MessageRow[]}
            currentUserId={ctx.user.id}
            currentRole={ctx.role}
            clientId={request.client_id}
            requestId={request.id}
            emptyPrompt="Ask anything about this test, share test login details, or tell us when a fix is ready to re-test."
          />

          <RequestAttachments
            requestId={request.id}
            initialAttachments={(attachmentsData ?? []) as AttachmentRow[]}
            currentRole={ctx.role}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
