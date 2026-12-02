import "server-only";
import { getPublicSupabaseEnv, getSiteUrl, isSupabaseConfigured } from "@/lib/env";
import { getAdminEmail, getServiceRoleKey } from "@/lib/env.server";

export type AdminNotificationPayload =
  | {
      event: "new_request";
      requestId: string;
      businessName: string;
      websiteUrl: string;
      testType: string;
      phoneWhatsapp: string;
      clientName: string;
      clientEmail: string;
      notes?: string | null;
    }
  | {
      event: "new_client_message";
      requestId: string | null;
      businessName?: string | null;
      clientName: string;
      clientEmail: string;
      messagePreview: string;
    };

/**
 * Invokes the Supabase Edge Function `notify-admin` (which uses Resend if RESEND_API_KEY is set).
 * Fails silently with a console warning so portal flows never break if email isn't configured.
 */
export async function notifyAdminByEmail(payload: AdminNotificationPayload): Promise<void> {
  if (!isSupabaseConfigured()) return;

  const adminEmail = getAdminEmail();
  const serviceKey = getServiceRoleKey();
  if (!adminEmail || !serviceKey) {
    return;
  }

  try {
    const { url } = getPublicSupabaseEnv();
    const endpoint = `${url.replace(/\/+$/, "")}/functions/v1/notify-admin`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({
        ...payload,
        adminEmail,
        portalUrl: `${getSiteUrl()}/admin`,
      }),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      console.warn("notify-admin edge function returned non-OK:", response.status, text);
    }
  } catch (err) {
    console.warn("notify-admin edge function call failed (non-blocking):", err);
  }
}
