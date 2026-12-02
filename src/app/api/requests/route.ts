import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUserContext } from "@/lib/auth";
import { notifyAdminByEmail } from "@/lib/notify";
import { checkMemoryRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import {
  isValidTestType,
  validateBusinessName,
  validatePhoneWhatsapp,
  validateWebsiteUrl,
} from "@/lib/validation";
import {
  RATE_LIMITS,
  REQUEST_CLIENT_COLUMNS,
  TEST_TYPE_LABELS,
} from "@/types/database";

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

  const businessCheck = validateBusinessName(String(body.businessName ?? ""));
  if (!businessCheck.ok || !businessCheck.normalized) {
    return NextResponse.json({ error: businessCheck.error }, { status: 400 });
  }

  const urlCheck = validateWebsiteUrl(String(body.websiteUrl ?? ""));
  if (!urlCheck.ok || !urlCheck.normalized) {
    return NextResponse.json({ error: urlCheck.error }, { status: 400 });
  }

  const testTypeRaw = String(body.testType ?? "");
  if (!isValidTestType(testTypeRaw)) {
    return NextResponse.json({ error: "Please select what to test." }, { status: 400 });
  }

  const phoneCheck = validatePhoneWhatsapp(String(body.phoneWhatsapp ?? ""));
  if (!phoneCheck.ok || !phoneCheck.normalized) {
    return NextResponse.json({ error: phoneCheck.error }, { status: 400 });
  }

  if (body.permissionConfirmed !== true) {
    return NextResponse.json(
      { error: "You must confirm that you own this website or have permission to test it." },
      { status: 400 }
    );
  }

  const rawNotes = typeof body.notes === "string" ? body.notes.trim() : "";
  if (rawNotes.length > 3000) {
    return NextResponse.json(
      { error: "Notes must be under 3,000 characters." },
      { status: 400 }
    );
  }

  // Fast-path memory rate limit
  const memCheck = checkMemoryRateLimit(
    `req:${ctx.user.id}`,
    60 * 60 * 1000,
    RATE_LIMITS.REQUESTS_PER_HOUR
  );
  if (!memCheck.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached: maximum ${RATE_LIMITS.REQUESTS_PER_HOUR} requests per hour. Try again in ${memCheck.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  const supabase = await createClient();

  // Persistent DB rate limit check across serverless instances
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error: countErr } = await supabase
    .from("requests")
    .select("id", { count: "exact", head: true })
    .eq("client_id", ctx.user.id)
    .gte("created_at", oneHourAgo);

  if (!countErr && typeof count === "number" && count >= RATE_LIMITS.REQUESTS_PER_HOUR) {
    return NextResponse.json(
      {
        error: `Rate limit reached: maximum ${RATE_LIMITS.REQUESTS_PER_HOUR} requests per hour.`,
      },
      { status: 429 }
    );
  }

  const { data: created, error: insertErr } = await supabase
    .from("requests")
    .insert({
      client_id: ctx.user.id,
      business_name: businessCheck.normalized,
      website_url: urlCheck.normalized,
      test_type: testTypeRaw,
      notes: rawNotes || null,
      phone_whatsapp: phoneCheck.normalized,
      permission_confirmed: true,
    })
    .select(REQUEST_CLIENT_COLUMNS)
    .single();

  if (insertErr || !created) {
    const status = insertErr?.message?.includes("Rate limit") ? 429 : 400;
    return NextResponse.json(
      { error: insertErr?.message || "Could not create request." },
      { status }
    );
  }

  await notifyAdminByEmail({
    event: "new_request",
    requestId: created.id,
    businessName: created.business_name,
    websiteUrl: created.website_url,
    testType: TEST_TYPE_LABELS[testTypeRaw],
    phoneWhatsapp: created.phone_whatsapp,
    clientName: ctx.profile?.name || ctx.user.email || "Client",
    clientEmail: ctx.profile?.email || ctx.user.email || "",
    notes: created.notes,
  });

  return NextResponse.json({ request: created }, { status: 201 });
}
