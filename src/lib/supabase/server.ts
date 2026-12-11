import "server-only";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/site";

export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();
  if (!url || !anonKey) return null;

  let cookieStore;
  try {
    cookieStore = await cookies();
  } catch {
    // Outside a request scope (unit tests, scripts): no session cookies exist.
    return null;
  }

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component. Session refresh is handled in proxy.
        }
      },
    },
  });
}

export async function getAuthUser() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, user: null };
  const { data, error } = await supabase.auth.getUser();
  if (error) return { supabase, user: null };
  return { supabase, user: data.user };
}

export async function getProfileRole(): Promise<{ userId: string | null; role: string; email?: string | null }> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { userId: null, role: "visitor" };
  const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { userId: user.id, role: (data?.role as string | undefined) ?? "user", email: user.email };
}

export async function requireAdmin() {
  const auth = await getProfileRole();
  return auth.role === "admin" ? auth : null;
}
