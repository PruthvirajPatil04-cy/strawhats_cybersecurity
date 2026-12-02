import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  isSafeAttachmentPathForRequest,
  isValidUuid,
  validateAttachmentMeta,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const requestId = typeof body.requestId === "string" ? body.requestId.trim() : "";
  const filePath = typeof body.filePath === "string" ? body.filePath.trim() : "";
  const fileName = typeof body.fileName === "string" ? body.fileName : "";
  const mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
  const sizeBytes = Number(body.sizeBytes ?? 0);
  const isReport = ctx.role === "admin" && body.isReport === true;

  if (!isValidUuid(requestId) || !filePath) {
    return NextResponse.json(
      { error: "Valid requestId and filePath are required." },
      { status: 400 }
    );
  }

  const metaCheck = validateAttachmentMeta({ fileName, mimeType, sizeBytes });
  if (!metaCheck.ok || !metaCheck.safeName) {
    return NextResponse.json({ error: metaCheck.error }, { status: 400 });
  }

  const supabase = await createClient();
  const db =
    ctx.role === "admin" && getServiceRoleKey() ? createAdminClient() : supabase;

  const { data: reqRow, error: reqErr } = await db
    .from("requests")
    .select("id, client_id")
    .eq("id", requestId)
    .maybeSingle();

  if (reqErr || !reqRow) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  if (ctx.role !== "admin" && reqRow.client_id !== ctx.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (
    !isSafeAttachmentPathForRequest({
      filePath,
      clientId: reqRow.client_id,
      requestId: reqRow.id,
    })
  ) {
    return NextResponse.json({ error: "Invalid attachment path." }, { status: 400 });
  }

  const { data: created, error: insertErr } = await db
    .from("attachments")
    .insert({
      request_id: reqRow.id,
      uploader_id: ctx.user.id,
      uploader_role: ctx.role,
      file_name: metaCheck.safeName,
      file_path: filePath,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      is_report: isReport,
    })
    .select("*")
    .single();

  if (insertErr || !created) {
    return NextResponse.json(
      { error: insertErr?.message || "Could not save attachment record." },
      { status: 400 }
    );
  }

  return NextResponse.json({ attachment: created }, { status: 201 });
}
