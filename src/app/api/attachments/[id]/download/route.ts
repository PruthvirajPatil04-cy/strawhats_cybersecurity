import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { getServiceRoleKey } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getCurrentUserContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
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

  if (ctx.role !== "admin") {
    const { data: reqRow } = await supabase
      .from("requests")
      .select("id")
      .eq("id", attachment.request_id)
      .eq("client_id", ctx.user.id)
      .maybeSingle();

    if (!reqRow) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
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
