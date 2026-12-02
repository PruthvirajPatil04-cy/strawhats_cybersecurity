import "server-only";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/env";
import { getServiceRoleKey, isConfiguredAdminEmail } from "@/lib/env.server";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { ProfileRow, UserRole } from "@/types/database";

export interface AuthContext {
  user: User;
  profile: ProfileRow | null;
  role: UserRole;
}

export function extractUserProfileFields(user: User) {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const appMeta = (user.app_metadata ?? {}) as Record<string, unknown>;

  const name =
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta.name === "string" && meta.name.trim()) ||
    (typeof meta.user_name === "string" && meta.user_name.trim()) ||
    user.email?.split("@")[0] ||
    "Business Owner";

  const avatarUrl =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;

  const provider =
    (typeof appMeta.provider === "string" && appMeta.provider) ||
    (Array.isArray(appMeta.providers) && typeof appMeta.providers[0] === "string"
      ? appMeta.providers[0]
      : "oauth");

  return {
    id: user.id,
    name,
    email: user.email ?? "",
    avatar_url: avatarUrl,
    provider,
  };
}

/**
 * Ensures the user has a profile row and syncs the `admins` table when their email matches ADMIN_EMAIL.
 */
export async function syncUserProfileAndRole(user: User): Promise<UserRole> {
  const fields = extractUserProfileFields(user);
  const serviceKey = getServiceRoleKey();
  const isAdminByEnv = isConfiguredAdminEmail(user.email);

  if (serviceKey) {
    const adminClient = createAdminClient();
    await adminClient.from("profiles").upsert(fields, { onConflict: "id" });

    if (isAdminByEnv && user.email) {
      await adminClient.from("admins").upsert(
        {
          user_id: user.id,
          email: user.email.toLowerCase(),
        },
        { onConflict: "user_id" }
      );
      return "admin";
    }

    const { data: adminRow } = await adminClient
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    return adminRow ? "admin" : "client";
  }

  // Fallback using authenticated user's session if service role key is not yet set locally
  const supabase = await createClient();
  await supabase.from("profiles").upsert(fields, { onConflict: "id" });

  if (isAdminByEnv) {
    return "admin";
  }

  const { data: adminRow } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  return adminRow ? "admin" : "client";
}

export async function getCurrentUserContext(): Promise<AuthContext | null> {
  // Always read request cookies so pages rendering auth-aware UI stay dynamic
  await cookies();
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let role: UserRole = isConfiguredAdminEmail(user.email) ? "admin" : "client";

  if (!profile) {
    role = await syncUserProfileAndRole(user);
    const refreshed = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    profile = refreshed.data;
  } else {
    const { data: adminRow } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (adminRow) {
      role = "admin";
    } else if (role === "admin" && getServiceRoleKey() && user.email) {
      const adminClient = createAdminClient();
      await adminClient
        .from("admins")
        .upsert(
          { user_id: user.id, email: user.email.toLowerCase() },
          { onConflict: "user_id" }
        );
    }
  }

  return {
    user,
    profile: (profile as ProfileRow | null) ?? null,
    role,
  };
}
