import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { notifyAdminByEmail } from "@/lib/notify";
import { checkMemoryRateLimit } from "@/lib/rate-limit";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isValidUuid, sanitizeMessageBody } from "@/lib/validation";
import { RATE_LIMITS } from "@/types/database";

export async function POST(request: NextRequest) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const msgCheck = sanitizeMessageBody(String(payload.body ?? ""));
  if (!msgCheck.ok || !msgCheck.sanitized) {
    return NextResponse.json({ error: msgCheck.error }, { status: 400 });
  }

  const requestId =
    typeof payload.requestId === "string" && payload.requestId.trim()
      ? payload.requestId.trim()
      : null;

  if (requestId && !isValidUuid(requestId)) {
    return NextResponse.json({ error: "Invalid requestId." }, { status: 400 });
  }

  const supabase = await createClient();

  if (ctx.role === "admin") {
    let targetClientId =
      typeof payload.clientId === "string" && payload.clientId.trim()
        ? payload.clientId.trim()
        : null;

    const db = getServiceRoleKey() ? createAdminClient() : supabase;

    if (requestId) {
      const { data: reqRow, error: reqErr } = await db
        .from("requests")
        .select("id, client_id")
        .eq("id", requestId)
        .maybeSingle();

      if (reqErr || !reqRow) {
        return NextResponse.json({ error: "Request not found." }, { status: 404 });
      }
      targetClientId = reqRow.client_id;
    }

    if (!targetClientId || !isValidUuid(targetClientId)) {
      return NextResponse.json(
        { error: "Valid target clientId is required for general chat." },
        { status: 400 }
      );
    }

    const { data: inserted, error: insertErr } = await db
      .from("messages")
      .insert({
        request_id: requestId,
        client_id: targetClientId,
        sender_id: ctx.user.id,
        sender_role: "admin",
        body: msgCheck.sanitized,
        read_by_admin: true,
        read_by_client: false,
      })
      .select("*")
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: insertErr?.message || "Failed to send reply." },
        { status: 400 }
      );
    }

    if (requestId) {
      await db
        .from("requests")
        .update({ admin_last_read_at: new Date().toISOString() })
        .eq("id", requestId);
    }

    return NextResponse.json({ message: inserted }, { status: 201 });
  }

  // Client message flow
  const memCheck = checkMemoryRateLimit(
    `msg:${ctx.user.id}`,
    60 * 1000,
    RATE_LIMITS.MESSAGES_PER_MINUTE
  );
  if (!memCheck.allowed) {
    return NextResponse.json(
      {
        error: `Slow down: maximum ${RATE_LIMITS.MESSAGES_PER_MINUTE} messages per minute. Try again in ${memCheck.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
  const { count } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("sender_id", ctx.user.id)
    .eq("sender_role", "client")
    .gte("created_at", oneMinuteAgo);

  if (typeof count === "number" && count >= RATE_LIMITS.MESSAGES_PER_MINUTE) {
    return NextResponse.json(
      {
        error: `Slow down: maximum ${RATE_LIMITS.MESSAGES_PER_MINUTE} messages per minute.`,
      },
      { status: 429 }
    );
  }

  let businessName: string | null = null;
  if (requestId) {
    const { data: ownedReq, error: ownedErr } = await supabase
      .from("requests")
      .select("id, business_name")
      .eq("id", requestId)
      .eq("client_id", ctx.user.id)
      .maybeSingle();

    if (ownedErr || !ownedReq) {
      return NextResponse.json({ error: "Request not found." }, { status: 404 });
    }
    businessName = ownedReq.business_name;
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("messages")
    .insert({
      request_id: requestId,
      client_id: ctx.user.id,
      sender_id: ctx.user.id,
      sender_role: "client",
      body: msgCheck.sanitized,
      read_by_admin: false,
      read_by_client: true,
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    const status = insertErr?.message?.includes("Rate limit") ? 429 : 400;
    return NextResponse.json(
      { error: insertErr?.message || "Failed to send message." },
      { status }
    );
  }

  await notifyAdminByEmail({
    event: "new_client_message",
    requestId,
    businessName,
    clientName: ctx.profile?.name || ctx.user.email || "Client",
    clientEmail: ctx.profile?.email || ctx.user.email || "",
    messagePreview: msgCheck.sanitized.slice(0, 300),
  });

  return NextResponse.json({ message: inserted }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const requestId =
    typeof payload.requestId === "string" && payload.requestId.trim()
      ? payload.requestId.trim()
      : null;

  if (requestId && !isValidUuid(requestId)) {
    return NextResponse.json({ error: "Invalid requestId." }, { status: 400 });
  }

  const supabase = await createClient();

  if (ctx.role === "admin") {
    const db = getServiceRoleKey() ? createAdminClient() : supabase;
    const clientId =
      typeof payload.clientId === "string" && payload.clientId.trim()
        ? payload.clientId.trim()
        : null;

    if (requestId) {
      await db
        .from("messages")
        .update({ read_by_admin: true })
        .eq("request_id", requestId)
        .eq("sender_role", "client")
        .eq("read_by_admin", false);

      await db
        .from("requests")
        .update({ admin_last_read_at: new Date().toISOString() })
        .eq("id", requestId);
    } else if (clientId) {
      await db
        .from("messages")
        .update({ read_by_admin: true })
        .is("request_id", null)
        .eq("client_id", clientId)
        .eq("sender_role", "client")
        .eq("read_by_admin", false);
    }
    return NextResponse.json({ ok: true });
  }

  // Client marks admin messages as read
  if (requestId) {
    await supabase
      .from("messages")
      .update({ read_by_client: true })
      .eq("request_id", requestId)
      .eq("client_id", ctx.user.id)
      .eq("read_by_client", false);

    await supabase
      .from("requests")
      .update({ client_last_read_at: new Date().toISOString() })
      .eq("id", requestId)
      .eq("client_id", ctx.user.id);
  } else {
    await supabase
      .from("messages")
      .update({ read_by_client: true })
      .is("request_id", null)
      .eq("client_id", ctx.user.id)
      .eq("read_by_client", false);
  }

  return NextResponse.json({ ok: true });
}
