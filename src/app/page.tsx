import { redirect } from "next/navigation";

/**
 * The magic link can land on the root with a PKCE `code` (Supabase falls back
 * to its site_url when the requested redirect is not allowlisted). Forward the
 * code to the locale callback instead of dropping it, so the session is
 * exchanged and the user is not stuck on an unreachable URL.
 */
export default async function RootPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  const forwarded = query.toString();
  redirect(forwarded ? `/en/auth/callback?${forwarded}` : "/en");
}
