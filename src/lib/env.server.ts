import "server-only";

export function getServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key || key === "your-supabase-service-role-key") {
    return null;
  }
  return key;
}

export function getAdminEmail(): string | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email || email === "your-admin-email@example.com") {
    return null;
  }
  return email;
}

export function isConfiguredAdminEmail(email?: string | null): boolean {
  const configured = getAdminEmail();
  if (!configured || !email) return false;
  return email.trim().toLowerCase() === configured;
}
