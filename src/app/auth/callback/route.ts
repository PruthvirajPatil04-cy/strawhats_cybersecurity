import { NextResponse, type NextRequest } from "next/server";
import { syncUserProfileAndRole } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

function getSafeNextPath(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = getSafeNextPath(searchParams.get("next"));

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/login?setup=1`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }

  const role = await syncUserProfileAndRole(data.user);

  const destination =
    nextParam && (role === "admin" || !nextParam.startsWith("/admin"))
      ? nextParam
      : role === "admin"
        ? "/admin"
        : "/dashboard";

  return NextResponse.redirect(`${origin}${destination}`);
}
