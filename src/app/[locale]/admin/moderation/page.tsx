import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ModerationButtons } from "@/components/moderation/ModerationButtons";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/locales";
import { getAuthUser } from "@/lib/supabase/server";
import { findDuplicateDomains as findDuplicateDomainsAction } from "@/lib/actions/websites";

export const dynamic = "force-dynamic";

export default async function AdminModerationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return <div className="mx-auto max-w-3xl px-4 py-12">{dict.auth.needLogin}</div>;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return <div className="mx-auto max-w-3xl px-4 py-12 text-muted-foreground">{dict.moderation.notAdmin}</div>;

  const [{ data: pending }, { data: rejected }, { data: spam }, { data: down }, { data: logs }, duplicates] = await Promise.all([
    supabase.from("websites").select("*, categories(slug,name_i18n)").eq("status", "pending").order("created_at", { ascending: true }),
    supabase.from("websites").select("id,name,url,domain,created_at").eq("status", "rejected").order("updated_at", { ascending: false }).limit(30),
    supabase.from("websites").select("id,name,url,domain,created_at").eq("status", "spam").order("updated_at", { ascending: false }).limit(30),
    supabase.from("websites").select("id,name,url,domain,last_checked_at,last_http_status").eq("is_down", true).limit(50),
    supabase.from("moderation_log").select("*").order("created_at", { ascending: false }).limit(50),
    findDuplicateDomainsAction(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-serif text-3xl font-semibold">{dict.moderation.title}</h1>
      <p className="mt-2 mb-6 text-muted-foreground">{dict.moderation.subtitle}</p>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold">{dict.moderation.queue}</h2>
        {(pending ?? []).length === 0 ? <p className="rounded-lg border border-dashed p-6 text-muted-foreground">{dict.moderation.noPending}</p> : null}
        {(pending ?? []).map((website) => (
          <Card key={website.id as string}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><CardTitle className="font-serif text-xl">{website.name as string}</CardTitle><a className="text-sm text-primary hover:underline" href={website.url as string} target="_blank" rel="noopener noreferrer">{website.url as string}</a></div>
                <Badge variant={website.verified ? "default" : "outline"}>{website.verified ? dict.ranking.verified : dict.ranking.pending}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">{JSON.stringify(website.description_i18n ?? {}).slice(0, 500)}</p>
              <div className="text-xs text-muted-foreground">{website.domain as string} · {(website.country as string | null) ?? "–"} · {((website.languages as string[]) ?? []).join(",")}</div>
              <ModerationButtons websiteId={website.id as string} locale={locale} actions={[{ action: "approve", label: dict.moderation.approve, variant: "default" }, { action: "reject", label: dict.moderation.reject, variant: "destructive" }, { action: "spam", label: dict.moderation.spam, variant: "destructive" }]} />
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>{dict.moderation.duplicateDomain}</CardTitle></CardHeader><CardContent>{duplicates.length === 0 ? <p className="text-sm text-muted-foreground">–</p> : <ul className="space-y-1 text-sm">{duplicates.map((duplicate) => <li key={duplicate.domain}><code>{duplicate.domain}</code> · {duplicate.count}</li>)}</ul>}</CardContent></Card>
        <Card><CardHeader><CardTitle>{dict.moderation.down}</CardTitle></CardHeader><CardContent>{(down ?? []).length === 0 ? <p className="text-sm text-muted-foreground">–</p> : <ul className="space-y-2 text-sm">{(down ?? []).map((website) => <li key={website.id as string}><a className="underline" href={website.url as string} target="_blank" rel="noopener noreferrer">{website.name as string}</a><div className="text-xs text-muted-foreground">HTTP {(website.last_http_status as number | null) ?? "network"} · {(website.last_checked_at as string | null) ?? dict.common.notAvailable}</div></li>)}</ul>}</CardContent></Card>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Rechazadas</CardTitle></CardHeader><CardContent className="space-y-3">{(rejected ?? []).map((website) => <div key={website.id as string} className="rounded-md border p-2 text-sm"><div className="font-medium">{website.name as string}</div><div className="text-xs text-muted-foreground">{website.domain as string}</div><ModerationButtons websiteId={website.id as string} locale={locale} actions={[{ action: "restore", label: dict.moderation.restore }, { action: "spam", label: dict.moderation.spam }]} /></div>)}</CardContent></Card>
        <Card><CardHeader><CardTitle>Spam</CardTitle></CardHeader><CardContent className="space-y-3">{(spam ?? []).map((website) => <div key={website.id as string} className="rounded-md border p-2 text-sm"><div className="font-medium">{website.name as string}</div><div className="text-xs text-muted-foreground">{website.domain as string}</div><ModerationButtons websiteId={website.id as string} locale={locale} actions={[{ action: "restore", label: dict.moderation.restore }, { action: "reject", label: dict.moderation.reject }]} /></div>)}</CardContent></Card>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-serif text-2xl font-semibold">{dict.moderation.log}</h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm"><thead className="bg-muted"><tr><th className="p-2 text-left">Fecha</th><th className="p-2 text-left">Acción</th><th className="p-2 text-left">Web</th><th className="p-2 text-left">Nota</th></tr></thead><tbody>{(logs ?? []).map((log) => <tr key={log.id as number} className="border-t"><td className="p-2">{new Date(log.created_at as string).toLocaleString(locale)}</td><td className="p-2">{log.action as string}</td><td className="p-2">{(log.website_id as string | null) ?? "–"}</td><td className="p-2">{(log.note as string | null) ?? ""}</td></tr>)}</tbody></table>
        </div>
      </section>
    </div>
  );
}
