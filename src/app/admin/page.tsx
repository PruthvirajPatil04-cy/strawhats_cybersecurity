import { redirect } from "next/navigation";
import {
  AdminDashboardClient,
  type AdminGeneralThread,
} from "@/components/AdminDashboardClient";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { AdminRequestRow, MessageRow, ProfileRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    redirect("/login?next=/admin");
  }
  if (ctx.role !== "admin") {
    redirect("/dashboard");
  }

  const db = getServiceRoleKey() ? createAdminClient() : await createClient();

  const [{ data: requestsData }, { data: allMessagesData }] = await Promise.all([
    db
      .from("requests")
      .select(
        "id, client_id, business_name, website_url, test_type, notes, phone_whatsapp, permission_confirmed, status, internal_notes, client_last_read_at, admin_last_read_at, created_at, updated_at, profiles(id, name, email, avatar_url, provider)"
      )
      .order("created_at", { ascending: false }),
    db
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true }),
  ]);

  const allMessages = (allMessagesData ?? []) as MessageRow[];
  const unreadByReq = new Map<string, number>();
  const generalByClient = new Map<string, MessageRow[]>();

  for (const m of allMessages) {
    if (m.request_id) {
      if (m.sender_role === "client" && !m.read_by_admin) {
        unreadByReq.set(m.request_id, (unreadByReq.get(m.request_id) ?? 0) + 1);
      }
    } else {
      const arr = generalByClient.get(m.client_id) ?? [];
      arr.push(m);
      generalByClient.set(m.client_id, arr);
    }
  }

  const initialRequests: AdminRequestRow[] = (requestsData ?? []).map((r) => {
    const profileObj = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    return {
      ...(r as Omit<AdminRequestRow, "profiles">),
      profiles: (profileObj ?? null) as AdminRequestRow["profiles"],
      unread_client_messages: unreadByReq.get(r.id) ?? 0,
    };
  });

  const generalClientIds = Array.from(generalByClient.keys());
  const generalProfileMap = new Map<
    string,
    Pick<ProfileRow, "id" | "name" | "email" | "avatar_url" | "provider">
  >();

  if (generalClientIds.length > 0) {
    const { data: profiles } = await db
      .from("profiles")
      .select("id, name, email, avatar_url, provider")
      .in("id", generalClientIds);

    for (const p of profiles ?? []) {
      generalProfileMap.set(p.id, p);
    }
  }

  const initialGeneralThreads: AdminGeneralThread[] = Array.from(
    generalByClient.entries()
  )
    .map(([clientId, messages]) => {
      const client = generalProfileMap.get(clientId) ?? {
        id: clientId,
        name: "Client",
        email: "",
        avatar_url: null,
        provider: "oauth",
      };
      const unreadCount = messages.filter(
        (m) => m.sender_role === "client" && !m.read_by_admin
      ).length;
      const lastMessageAt = messages[messages.length - 1]?.created_at ?? "";
      return { client, messages, unreadCount, lastMessageAt };
    })
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));

  return (
    <div className="min-h-full flex flex-col">
      <SiteHeader />

      <main className="wrap w-full py-8 pb-16">
        <AdminDashboardClient
          adminUserId={ctx.user.id}
          initialRequests={initialRequests}
          initialGeneralThreads={initialGeneralThreads}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
