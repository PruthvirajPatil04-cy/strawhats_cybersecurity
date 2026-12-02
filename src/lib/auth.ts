import "server-only";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  isVerifiedConfiguredAdmin,
  resolveEffectiveRole,
} from "@/lib/admin-policy";
import { isSupabaseConfigured } from "@/lib/env";
import { getAdminEmail, getServiceRoleKey } from "@/lib/env.server";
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
 * Ensures the user has a profile row and syncs the `admins` table when their verified email matches ADMIN_EMAIL.
 * Stale rows in `admins` are pruned immediately if ADMIN_EMAIL is configured.
 */
export async function syncUserProfileAndRole(user: User): Promise<UserRole> {
  const fields = extractUserProfileFields(user);
  const serviceKey = getServiceRoleKey();
  const configuredAdminEmail = getAdminEmail();
  const isVerifiedEnvAdmin = isVerifiedConfiguredAdmin(user, configuredAdminEmail);

  if (serviceKey) {
    const adminClient = createAdminClient();
    await adminClient.from("profiles").upsert(fields, { onConflict: "id" });

    if (configuredAdminEmail) {
      // Prune stale admin entries so old ADMIN_EMAIL accounts lose both app and RLS admin privileges.
      await adminClient
        .from("admins")
        .delete()
        .neq("email", configuredAdminEmail);

      if (isVerifiedEnvAdmin && user.email) {
        await adminClient.from("admins").upsert(
          {
            user_id: user.id,
            email: user.email.trim().toLowerCase(),
          },
          { onConflict: "user_id" }
        );
        return "admin";
      }

      return "client";
    }

    const { data: adminRow } = await adminClient
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    return resolveEffectiveRole({
      user,
      configuredAdminEmail: null,
      hasAdminRow: Boolean(adminRow),
    });
  }

  // Fallback using authenticated user's session if service role key is not yet set locally
  const supabase = await createClient();
  await supabase.from("profiles").upsert(fields, { onConflict: "id" });

  if (configuredAdminEmail) {
    return isVerifiedEnvAdmin ? "admin" : "client";
  }

  const { data: adminRow } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  return resolveEffectiveRole({
    user,
    configuredAdminEmail: null,
    hasAdminRow: Boolean(adminRow),
  });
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

  const configuredAdminEmail = getAdminEmail();
  const serviceKey = getServiceRoleKey();

  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  let role: UserRole;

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
      .select("user_id, email")
      .eq("user_id", user.id)
      .maybeSingle();

    role = resolveEffectiveRole({
      user,
      configuredAdminEmail,
      hasAdminRow: Boolean(adminRow),
    });

    if (serviceKey && configuredAdminEmail) {
      if (role === "admin" && !adminRow && user.email) {
        const adminClient = createAdminClient();
        await adminClient
          .from("admins")
          .upsert(
            { user_id: user.id, email: user.email.trim().toLowerCase() },
            { onConflict: "user_id" }
          );
      } else if (role !== "admin" && adminRow) {
        // Demote stale admin row immediately so Postgres `is_admin()` matches ADMIN_EMAIL
        const adminClient = createAdminClient();
        await adminClient.from("admins").delete().eq("user_id", user.id);
      }
    }
  }

  return {
    user,
    profile: (profile as ProfileRow | null) ?? null,
    role,
  };
}
