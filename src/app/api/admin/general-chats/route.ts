import { NextResponse } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { MessageRow, ProfileRow } from "@/types/database";

export interface GeneralChatThread {
  client: Pick<ProfileRow, "id" | "name" | "email" | "avatar_url" | "provider">;
  messages: MessageRow[];
  unreadCount: number;
  lastMessageAt: string;
}

export async function GET() {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const db = getServiceRoleKey() ? createAdminClient() : await createClient();

  const { data: msgs, error } = await db
    .from("messages")
    .select("*")
    .is("request_id", null)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const messages = (msgs ?? []) as MessageRow[];
  const clientIds = Array.from(new Set(messages.map((m) => m.client_id)));

  const profileMap = new Map<
    string,
    Pick<ProfileRow, "id" | "name" | "email" | "avatar_url" | "provider">
  >();

  if (clientIds.length > 0) {
    const { data: profiles } = await db
      .from("profiles")
      .select("id, name, email, avatar_url, provider")
      .in("id", clientIds);

    for (const p of profiles ?? []) {
      profileMap.set(p.id, p);
    }
  }

  const grouped = new Map<string, MessageRow[]>();
  for (const m of messages) {
    const arr = grouped.get(m.client_id) ?? [];
    arr.push(m);
    grouped.set(m.client_id, arr);
  }

  const threads: GeneralChatThread[] = [];
  for (const [cid, list] of grouped.entries()) {
    const client = profileMap.get(cid) ?? {
      id: cid,
      name: "Client",
      email: "",
      avatar_url: null,
      provider: "oauth",
    };
    const unreadCount = list.filter(
      (m) => m.sender_role === "client" && !m.read_by_admin
    ).length;
    const lastMessageAt = list[list.length - 1]?.created_at ?? "";
    threads.push({ client, messages: list, unreadCount, lastMessageAt });
  }

  threads.sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));

  return NextResponse.json({ threads });
}
