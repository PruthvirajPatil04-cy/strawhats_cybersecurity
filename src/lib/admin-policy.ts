import type { UserRole } from "@/types/database";

export interface MinimalAuthUser {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

/**
 * Only trust a user's email for admin elevation when Supabase confirms
 * email verification (`email_confirmed_at`) and OAuth metadata does not mark it unverified.
 */
export function hasVerifiedUserEmail(
  user: MinimalAuthUser | null | undefined
): boolean {
  if (!user?.email?.trim()) return false;
  if (!user.email_confirmed_at) return false;
  if (user.user_metadata && user.user_metadata.email_verified === false) {
    return false;
  }
  return true;
}

export function isVerifiedConfiguredAdmin(
  user: MinimalAuthUser | null | undefined,
  configuredAdminEmail: string | null
): boolean {
  if (!configuredAdminEmail || !hasVerifiedUserEmail(user)) {
    return false;
  }
  return (
    user!.email!.trim().toLowerCase() === configuredAdminEmail.trim().toLowerCase()
  );
}

/**
 * Resolves effective portal role:
 * - When ADMIN_EMAIL is set, ONLY a verified user matching ADMIN_EMAIL is admin
 *   (ignoring stale rows in `public.admins`).
 * - When ADMIN_EMAIL is unset, a verified user with an explicit `public.admins` row is admin.
 */
export function resolveEffectiveRole(params: {
  user: MinimalAuthUser | null | undefined;
  configuredAdminEmail: string | null;
  hasAdminRow: boolean;
}): UserRole {
  const { user, configuredAdminEmail, hasAdminRow } = params;
  if (!user) return "client";

  if (configuredAdminEmail) {
    return isVerifiedConfiguredAdmin(user, configuredAdminEmail)
      ? "admin"
      : "client";
  }

  return hasVerifiedUserEmail(user) && hasAdminRow ? "admin" : "client";
}
