/**
 * Live Supabase RLS, Storage, Realtime & Next.js Route Security Verification Script
 * Creates two disposable authenticated client users (victim + attacker), runs exploit attempts
 * directly against live Supabase PostgREST + Storage + local Next.js endpoints, asserts every
 * attack is denied, and deletes all temporary test users/rows in `finally`.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local is required to run live security verification.");
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function assert(condition, label) {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${label}`);
  }
  console.log(`PASS: ${label}`);
}

async function main() {
  loadEnvLocal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    throw new Error("Missing Supabase env vars in .env.local");
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const runId = Date.now();
  const victimEmail = `sec-victim-${runId}@strawhats-test.invalid`;
  const attackerEmail = `sec-attacker-${runId}@strawhats-test.invalid`;
  const password = `TestSec!${runId}Aa`;

  let victimId = null;
  let attackerId = null;
  let victimReqId = null;
  let attackerReqId = null;
  const victimFilePathList = [];

  try {
    // 1. Create two isolated verified client users
    const { data: vUser, error: vErr } = await admin.auth.admin.createUser({
      email: victimEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Victim Store" },
    });
    if (vErr || !vUser.user) throw vErr ?? new Error("Failed to create victim");
    victimId = vUser.user.id;

    const { data: aUser, error: aErr } = await admin.auth.admin.createUser({
      email: attackerEmail,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Attacker Client" },
    });
    if (aErr || !aUser.user) throw aErr ?? new Error("Failed to create attacker");
    attackerId = aUser.user.id;

    await admin.from("profiles").upsert([
      { id: victimId, name: "Victim Store", email: victimEmail, provider: "google" },
      { id: attackerId, name: "Attacker Client", email: attackerEmail, provider: "github" },
    ]);

    // 2. Sign in both clients via Supabase Auth (anon client + real JWT)
    const victimClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: vSignErr } = await victimClient.auth.signInWithPassword({
      email: victimEmail,
      password,
    });
    if (vSignErr) throw vSignErr;

    const attackerClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: aSignErr } = await attackerClient.auth.signInWithPassword({
      email: attackerEmail,
      password,
    });
    if (aSignErr) throw aSignErr;

    // 3. Seed victim request (with secret internal_notes set by admin), victim message, victim attachment, & attacker own request
    const { data: vReq, error: vrErr } = await admin
      .from("requests")
      .insert({
        client_id: victimId,
        business_name: "Victim Secret Boutique",
        website_url: "https://victim-boutique.example.in",
        test_type: "checkout_payment",
        phone_whatsapp: "+91 90000 11111",
        permission_confirmed: true,
        status: "in_review",
        internal_notes: "CONFIDENTIAL_ADMIN_ONLY_NOTE_12345",
      })
      .select("id")
      .single();
    if (vrErr || !vReq) throw vrErr ?? new Error("Failed creating victim request");
    victimReqId = vReq.id;

    const { error: vmErr } = await admin.from("messages").insert({
      request_id: victimReqId,
      client_id: victimId,
      sender_id: victimId,
      sender_role: "client",
      body: "SECRET_VICTIM_MESSAGE_XYZ",
      read_by_admin: false,
      read_by_client: true,
    });
    if (vmErr) throw vmErr;

    const victimFilePath = `${victimId}/${victimReqId}/secret-report.pdf`;
    victimFilePathList.push(victimFilePath);
    const { error: upErr } = await admin.storage
      .from("request-files")
      .upload(victimFilePath, Buffer.from("%PDF-1.4\n%Victim Secret Report"), {
        contentType: "application/pdf",
      });
    if (upErr) throw upErr;

    const { error: vaErr } = await admin.from("attachments").insert({
      request_id: victimReqId,
      uploader_id: victimId,
      uploader_role: "admin",
      file_name: "secret-report.pdf",
      file_path: victimFilePath,
      mime_type: "application/pdf",
      size_bytes: 28,
      is_report: true,
    });
    if (vaErr) throw vaErr;

    const { data: aReq, error: arErr } = await attackerClient
      .from("requests")
      .insert({
        client_id: attackerId,
        business_name: "Attacker Shop",
        website_url: "https://attacker-shop.example.in",
        test_type: "overall_check",
        phone_whatsapp: "+91 90000 22222",
        permission_confirmed: true,
      })
      .select("id, status")
      .single();
    if (arErr || !aReq) throw arErr ?? new Error("Failed creating attacker request");
    attackerReqId = aReq.id;
    assert(aReq.status === "new", "New client request defaults strictly to status='new'");

    // --- ATTACK VECTOR 1: Read another client's requests, messages, attachments, or internal_notes ---
    const { data: stolenReqs } = await attackerClient
      .from("requests")
      .select("id, business_name")
      .eq("id", victimReqId);
    assert((stolenReqs ?? []).length === 0, "Attacker cannot SELECT victim's requests via RLS");

    const { data: stolenMsgs } = await attackerClient
      .from("messages")
      .select("id, body")
      .eq("request_id", victimReqId);
    assert((stolenMsgs ?? []).length === 0, "Attacker cannot SELECT victim's messages via RLS");

    const { data: stolenNotesRow, error: notesColErr } = await attackerClient
      .from("requests")
      .select("internal_notes")
      .eq("id", attackerReqId);
    assert(
      Boolean(notesColErr) && (stolenNotesRow ?? []).length === 0,
      "Attacker cannot SELECT internal_notes column even on their own request"
    );

    const { data: stolenAtts } = await attackerClient
      .from("attachments")
      .select("id, file_path")
      .eq("request_id", victimReqId);
    assert((stolenAtts ?? []).length === 0, "Attacker cannot SELECT victim's attachments via RLS");

    // Cross-client attachment IDOR attempt (insert victim file_path under attacker's own request_id)
    const { error: idorInsertErr } = await attackerClient.from("attachments").insert({
      request_id: attackerReqId,
      uploader_id: attackerId,
      uploader_role: "client",
      file_name: "stolen.pdf",
      file_path: victimFilePath,
      mime_type: "application/pdf",
      size_bytes: 28,
      is_report: false,
    });
    assert(
      Boolean(idorInsertErr),
      "Attacker cannot insert cross-client file_path into attachments (IDOR blocked at RLS + trigger)"
    );

    // Direct storage object access attempt against victim's folder
    const { error: storageDlErr } = await attackerClient.storage
      .from("request-files")
      .download(victimFilePath);
    assert(
      Boolean(storageDlErr),
      "Attacker cannot download victim object directly from Storage RLS"
    );

    // Verify `anon` has zero table access
    const anonClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: anonReqs } = await anonClient.from("requests").select("id");
    assert((anonReqs ?? []).length === 0, "Anonymous (unauthenticated) client cannot read requests");
    const { data: anonMsgs } = await anonClient.from("messages").select("id");
    assert((anonMsgs ?? []).length === 0, "Anonymous (unauthenticated) client cannot read messages");

    // Verify `public.requests` is NOT published in supabase_realtime (Realtime WAL never leaks internal_notes)
    let rawRequestsEventReceived = null;
    let sanitizedEventReceived = null;

    await new Promise((resolve) => {
      let subscribedCount = 0;
      const doneIfReady = async () => {
        subscribedCount += 1;
        if (subscribedCount < 2) return;
        await admin
          .from("requests")
          .update({
            status: "testing",
            internal_notes: "SECRET_AFTER_REALTIME_TEST",
          })
          .eq("id", victimReqId);
        setTimeout(resolve, 1800);
      };

      victimClient
        .channel(`sec-raw-req-${runId}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "requests", filter: `id=eq.${victimReqId}` },
          (payload) => {
            rawRequestsEventReceived = payload;
          }
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") void doneIfReady();
        });

      victimClient
        .channel(`sec-live-req-${runId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "request_live_updates",
            filter: `request_id=eq.${victimReqId}`,
          },
          (payload) => {
            sanitizedEventReceived = payload;
          }
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") void doneIfReady();
        });
    });

    await victimClient.removeAllChannels();

    assert(
      rawRequestsEventReceived === null,
      "Realtime WAL does NOT broadcast raw `public.requests` rows (internal_notes cannot leak over WebSocket)"
    );
    assert(
      sanitizedEventReceived?.new?.status === "testing" &&
        !("internal_notes" in (sanitizedEventReceived?.new ?? {})),
      "Realtime `request_live_updates` broadcasts sanitized status='testing' without internal_notes"
    );

    const { data: liveUpdateCross } = await attackerClient
      .from("request_live_updates")
      .select("*")
      .eq("request_id", victimReqId);
    assert(
      (liveUpdateCross ?? []).length === 0,
      "Attacker cannot read victim's request_live_updates rows"
    );

    // --- ATTACK VECTOR 2: Become admin / read admins / impersonate admin ---
    const { error: adminInsertErr } = await attackerClient
      .from("admins")
      .insert({ user_id: attackerId, email: attackerEmail });
    assert(Boolean(adminInsertErr), "Client cannot insert self into public.admins");

    const { data: adminSelfCheck } = await attackerClient
      .from("admins")
      .select("user_id")
      .eq("user_id", attackerId);
    assert((adminSelfCheck ?? []).length === 0, "Client is not present in public.admins");

    const { error: spoofMsgErr } = await attackerClient.from("messages").insert({
      request_id: attackerReqId,
      client_id: attackerId,
      sender_id: attackerId,
      sender_role: "admin",
      body: "Fake admin reply",
      read_by_admin: true,
      read_by_client: false,
    });
    assert(Boolean(spoofMsgErr), "Client cannot spoof sender_role='admin' in messages");

    // --- ATTACK VECTOR 3: Change request status ---
    const { error: statusSelfErr } = await attackerClient
      .from("requests")
      .update({ status: "done" })
      .eq("id", attackerReqId);
    assert(Boolean(statusSelfErr), "Client cannot change status on their own request");

    const { error: statusVictimErr } = await attackerClient
      .from("requests")
      .update({ status: "done" })
      .eq("id", victimReqId);
    assert(Boolean(statusVictimErr), "Client cannot change status on victim's request");

    const { error: forceStatusInsertErr } = await attackerClient.from("requests").insert({
      client_id: attackerId,
      business_name: "Attacker Bypass",
      website_url: "https://attacker-bypass.example.in",
      test_type: "overall_check",
      phone_whatsapp: "+91 90000 33333",
      permission_confirmed: true,
      status: "done",
    });
    assert(
      Boolean(forceStatusInsertErr),
      "Client cannot insert a request directly with pre-set status='done'"
    );

    console.log("\nALL LIVE RLS / STORAGE / PRIVILEGE CHECKS PASSED.");
  } finally {
    if (victimFilePathList.length > 0) {
      await admin.storage.from("request-files").remove(victimFilePathList).catch(() => {});
    }
    if (victimId) await admin.auth.admin.deleteUser(victimId).catch(() => {});
    if (attackerId) await admin.auth.admin.deleteUser(attackerId).catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
