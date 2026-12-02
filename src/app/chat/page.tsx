import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RealtimeChat } from "@/components/RealtimeChat";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MessageRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function GeneralChatPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect("/login?next=/chat");
  }

  const supabase = await createClient();
  const { data: messagesData } = await supabase
    .from("messages")
    .select("*")
    .eq("client_id", ctx.user.id)
    .is("request_id", null)
    .order("created_at", { ascending: true });

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-8 pb-16 space-y-6 max-w-[780px]">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-[14.5px] text-[var(--muted)] hover:text-[var(--ink)] no-underline mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to dashboard</span>
          </Link>
          <h1 className="text-[clamp(28px,4vw,38px)] font-extrabold tracking-[-0.02em] mb-2">
            Talk to us
          </h1>
          <p className="text-[var(--muted)] m-0">
            Not ready to send a full test request yet? Ask us about pricing, how
            testing works, or what flow to check first.
          </p>
        </div>

        <RealtimeChat
          initialMessages={(messagesData ?? []) as MessageRow[]}
          currentUserId={ctx.user.id}
          currentRole="client"
          clientId={ctx.user.id}
          requestId={null}
          emptyPrompt="Say hello! Ask us any question before sending a website test request."
        />
      </main>

      <SiteFooter />
    </div>
  );
}
