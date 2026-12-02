import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isValidRequestStatus, isValidUuid } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }
  const db = getServiceRoleKey() ? createAdminClient() : await createClient();

  const [{ data: reqRow, error: reqErr }, { data: messages }, { data: attachments }] =
    await Promise.all([
      db
        .from("requests")
        .select(
          "id, client_id, business_name, website_url, test_type, notes, phone_whatsapp, permission_confirmed, status, internal_notes, client_last_read_at, admin_last_read_at, created_at, updated_at, profiles(id, name, email, avatar_url, provider)"
        )
        .eq("id", id)
        .maybeSingle(),
      db
        .from("messages")
        .select("*")
        .eq("request_id", id)
        .order("created_at", { ascending: true }),
      db
        .from("attachments")
        .select("*")
        .eq("request_id", id)
        .order("created_at", { ascending: false }),
    ]);

  if (reqErr || !reqRow) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  return NextResponse.json({
    request: reqRow,
    messages: messages ?? [],
    attachments: attachments ?? [],
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.status === "string") {
    if (!isValidRequestStatus(body.status)) {
      return NextResponse.json({ error: "Invalid status value." }, { status: 400 });
    }
    updates.status = body.status;
  }

  if (typeof body.internalNotes === "string") {
    if (body.internalNotes.length > 5000) {
      return NextResponse.json(
        { error: "Internal notes must be under 5,000 characters." },
        { status: 400 }
      );
    }
    updates.internal_notes = body.internalNotes;
  }

  if (body.markRead === true) {
    updates.admin_last_read_at = new Date().toISOString();
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields provided." }, { status: 400 });
  }

  const db = getServiceRoleKey() ? createAdminClient() : await createClient();
  const { data: updated, error } = await db
    .from("requests")
    .update(updates)
    .eq("id", id)
    .select(
      "id, client_id, business_name, website_url, test_type, notes, phone_whatsapp, permission_confirmed, status, internal_notes, client_last_read_at, admin_last_read_at, created_at, updated_at"
    )
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: error?.message || "Failed to update request." },
      { status: 400 }
    );
  }

  return NextResponse.json({ request: updated });
}
