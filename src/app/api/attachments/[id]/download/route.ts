import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  isSafeAttachmentPathForRequest,
  isValidUuid,
} from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  const supabase = await createClient();
  const db =
    ctx.role === "admin" && getServiceRoleKey() ? createAdminClient() : supabase;

  const { data: attachment, error: attErr } = await db
    .from("attachments")
    .select("id, request_id, file_name, file_path")
    .eq("id", id)
    .maybeSingle();

  if (attErr || !attachment) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  const { data: reqRow } = await db
    .from("requests")
    .select("id, client_id")
    .eq("id", attachment.request_id)
    .maybeSingle();

  if (!reqRow) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  if (ctx.role !== "admin" && reqRow.client_id !== ctx.user.id) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  // Enforce strict tenant + request folder isolation before using service_role signed download URLs
  if (
    !isSafeAttachmentPathForRequest({
      filePath: attachment.file_path,
      clientId: reqRow.client_id,
      requestId: reqRow.id,
    })
  ) {
    return NextResponse.json({ error: "Invalid attachment path." }, { status: 403 });
  }

  const storageClient = getServiceRoleKey() ? createAdminClient() : supabase;
  const { data: signed, error: signErr } = await storageClient.storage
    .from("request-files")
    .createSignedUrl(attachment.file_path, 60, {
      download: attachment.file_name,
    });

  if (signErr || !signed) {
    return NextResponse.json(
      { error: signErr?.message || "Could not generate download link." },
      { status: 500 }
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}
