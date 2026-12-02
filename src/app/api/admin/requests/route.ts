import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET() {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const db = getServiceRoleKey() ? createAdminClient() : await createClient();

  const [{ data: requests, error: reqErr }, { data: unreadMsgs }] = await Promise.all([
    db
      .from("requests")
      .select(
        "id, client_id, business_name, website_url, test_type, notes, phone_whatsapp, permission_confirmed, status, internal_notes, client_last_read_at, admin_last_read_at, created_at, updated_at, profiles(id, name, email, avatar_url, provider)"
      )
      .order("created_at", { ascending: false }),
    db
      .from("messages")
      .select("id, request_id, client_id")
      .eq("sender_role", "client")
      .eq("read_by_admin", false),
  ]);

  if (reqErr) {
    return NextResponse.json({ error: reqErr.message }, { status: 500 });
  }

  const unreadByReq = new Map<string, number>();
  let unreadGeneralCount = 0;

  for (const m of unreadMsgs ?? []) {
    if (m.request_id) {
      unreadByReq.set(m.request_id, (unreadByReq.get(m.request_id) ?? 0) + 1);
    } else {
      unreadGeneralCount += 1;
    }
  }

  const enriched = (requests ?? []).map((r) => ({
    ...r,
    unread_client_messages: unreadByReq.get(r.id) ?? 0,
  }));

  return NextResponse.json({
    requests: enriched,
    unreadGeneralCount,
  });
}
