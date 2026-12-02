// Supabase Edge Function: notify-admin
// Sends an email via Resend to ADMIN_EMAIL on every new request or new client message.
// If RESEND_API_KEY is not configured, email sending is safely skipped.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

interface NotifyPayload {
  event: "new_request" | "new_client_message";
  adminEmail?: string;
  portalUrl?: string;
  requestId?: string | null;
  businessName?: string | null;
  websiteUrl?: string;
  testType?: string;
  phoneWhatsapp?: string;
  clientName?: string;
  clientEmail?: string;
  notes?: string | null;
  messagePreview?: string;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\//g, "&#x2F;");
}

serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  const authHeader = req.headers.get("authorization") ?? "";
  if (serviceRoleKey && authHeader !== `Bearer ${serviceRoleKey}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let payload: NotifyPayload;
  try {
    payload = (await req.json()) as NotifyPayload;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const resendApiKey = Deno.env.get("RESEND_API_KEY")?.trim();
  const targetEmail = (payload.adminEmail || Deno.env.get("ADMIN_EMAIL") || "").trim();

  if (!resendApiKey) {
    console.log("notify-admin: RESEND_API_KEY not set; skipping email notification.");
    return new Response(
      JSON.stringify({ ok: true, skipped: true, reason: "RESEND_API_KEY not configured" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!targetEmail) {
    return new Response(
      JSON.stringify({ ok: true, skipped: true, reason: "ADMIN_EMAIL not configured" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  const fromAddress =
    Deno.env.get("RESEND_FROM_EMAIL")?.trim() ||
    "Strawhats Cyber Security <onboarding@resend.dev>";

  const portalUrl = escapeHtml(payload.portalUrl || "https://localhost:3000/admin");
  let subject = "Strawhats Portal Notification";
  let html = "";

  if (payload.event === "new_request") {
    const biz = escapeHtml(payload.businessName || "Unknown business");
    const url = escapeHtml(payload.websiteUrl || "");
    const testType = escapeHtml(payload.testType || "");
    const phone = escapeHtml(payload.phoneWhatsapp || "");
    const clientName = escapeHtml(payload.clientName || "Client");
    const clientEmail = escapeHtml(payload.clientEmail || "");
    const notes = payload.notes ? escapeHtml(payload.notes) : "None";

    subject = `[Strawhats] New test request: ${payload.businessName || "Client"}`;
    html = `
      <div style="font-family:sans-serif;max-width:560px;color:#14213d;line-height:1.5">
        <h2 style="margin:0 0 12px">New website test request</h2>
        <p><strong>Business:</strong> ${biz}</p>
        <p><strong>Website:</strong> ${url}</p>
        <p><strong>Test type:</strong> ${testType}</p>
        <p><strong>Client:</strong> ${clientName} (${clientEmail})</p>
        <p><strong>Phone / WhatsApp:</strong> ${phone}</p>
        <p><strong>Notes:</strong> ${notes}</p>
        <p style="margin-top:20px">
          <a href="${portalUrl}" style="background:#2f5bea;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600">
            Open Admin Panel
          </a>
        </p>
      </div>
    `;
  } else {
    const clientName = escapeHtml(payload.clientName || "Client");
    const clientEmail = escapeHtml(payload.clientEmail || "");
    const biz = payload.businessName
      ? escapeHtml(payload.businessName)
      : "General Talk to us chat";
    const preview = escapeHtml(payload.messagePreview || "");

    subject = `[Strawhats] New message from ${payload.clientName || "Client"}`;
    html = `
      <div style="font-family:sans-serif;max-width:560px;color:#14213d;line-height:1.5">
        <h2 style="margin:0 0 12px">New client message</h2>
        <p><strong>Context:</strong> ${biz}</p>
        <p><strong>From:</strong> ${clientName} (${clientEmail})</p>
        <blockquote style="margin:12px 0;padding:10px 14px;background:#f5f7fa;border-left:3px solid #2f5bea">
          ${preview}
        </blockquote>
        <p style="margin-top:20px">
          <a href="${portalUrl}" style="background:#2f5bea;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600">
            Reply in Admin Panel
          </a>
        </p>
      </div>
    `;
  }

  const resendRes = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendApiKey}`,
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [targetEmail],
      subject,
      html,
    }),
  });

  if (!resendRes.ok) {
    const errText = await resendRes.text();
    console.error("Resend API error:", resendRes.status, errText);
    return new Response(
      JSON.stringify({ ok: false, error: "Resend request failed" }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  return new Response(JSON.stringify({ ok: true, sent: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
