import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isValidUuid, validateAttachmentMeta } from "@/lib/validation";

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
  const fileName = typeof body.fileName === "string" ? body.fileName : "";
  const mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
  const sizeBytes = Number(body.sizeBytes ?? 0);
  const requestedIsReport = body.isReport === true;

  if (!isValidUuid(requestId)) {
    return NextResponse.json({ error: "Valid requestId is required." }, { status: 400 });
  }

  const metaCheck = validateAttachmentMeta({ fileName, mimeType, sizeBytes });
  if (!metaCheck.ok || !metaCheck.safeName) {
    return NextResponse.json({ error: metaCheck.error }, { status: 400 });
  }

  if (requestedIsReport && ctx.role !== "admin") {
    return NextResponse.json(
      { error: "Only admins can attach official report files." },
      { status: 403 }
    );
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

  const filePath = `${reqRow.client_id}/${reqRow.id}/${crypto.randomUUID()}-${metaCheck.safeName}`;

  const storageClient = getServiceRoleKey() ? createAdminClient() : supabase;
  const { data: signed, error: signErr } = await storageClient.storage
    .from("request-files")
    .createSignedUploadUrl(filePath);

  if (signErr || !signed) {
    return NextResponse.json(
      { error: signErr?.message || "Could not prepare upload URL." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    signedUrl: signed.signedUrl,
    token: signed.token,
    path: filePath,
    safeName: metaCheck.safeName,
  });
}
