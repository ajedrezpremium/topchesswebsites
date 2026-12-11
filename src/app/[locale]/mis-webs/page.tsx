import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LogoUpload } from "@/components/owner/LogoUpload";
import { VerificationInstructions } from "@/components/owner/VerificationInstructions";
import { CategoryAvatar } from "@/components/avatar/CategoryAvatar";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/locales";
import { getMyWebsites, getWebsiteStats } from "@/lib/actions/websites";
import { getAuthUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MyWebsitesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const dict = getDictionary(locale);
  const { user } = await getAuthUser();
  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <h1 className="font-serif text-3xl font-semibold">{dict.owner.title}</h1>
        <p className="mt-3 text-muted-foreground">{dict.auth.needLogin}</p>
        <Button asChild className="mt-5"><Link href={`/${locale}/auth?next=${encodeURIComponent(`/${locale}/mis-webs`)}`}>{dict.auth.title}</Link></Button>
      </div>
    );
  }

  const websites = await getMyWebsites();
  const stats = await Promise.all(websites.map((website) => getWebsiteStats(website.id)));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-serif text-3xl font-semibold">{dict.owner.title}</h1><p className="mt-2 max-w-3xl text-muted-foreground">{dict.owner.subtitle}</p></div>
        <Button asChild className="gap-2"><Link href={`/${locale}/mis-webs/nueva`}><Plus className="h-4 w-4" />{dict.owner.add}</Link></Button>
      </div>

      {websites.length === 0 ? <div className="mt-8 rounded-lg border border-dashed p-8 text-center text-muted-foreground">{dict.owner.empty}</div> : null}

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {websites.map((website, index) => {
          const webStats = stats[index] ?? { votes: 0, visits: 0, positionEvolution: [] };
          const statusLabel =
            website.status === "approved" ? dict.owner.approved : website.status === "rejected" ? dict.owner.rejected : website.status === "spam" ? dict.owner.spam : dict.owner.pendingReview;
          return (
            <Card key={website.id}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {website.logo_url ? <Image src={website.logo_url} alt="" width={48} height={48} className="h-12 w-12 rounded object-contain" /> : <CategoryAvatar categorySlug={website.category_slug ?? ""} locale={locale} size={48} />}
                    <div><CardTitle className="font-serif text-xl">{website.name}</CardTitle><div className="text-sm text-muted-foreground">{website.domain}</div></div>
                  </div>
                  <Badge variant={website.status === "approved" ? "default" : "outline"}>{statusLabel}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap gap-4 text-sm">
                  <span>{website.verified ? dict.owner.verified : dict.owner.unverified}</span>
                  <span>{website.likes_count} {dict.ranking.likes}</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-md border p-3 text-center"><div className="text-xs text-muted-foreground">{dict.owner.votes}</div><div className="font-semibold">{webStats.votes}</div></div>
                  <div className="rounded-md border p-3 text-center"><div className="text-xs text-muted-foreground">{dict.owner.visits}</div><div className="font-semibold">{webStats.visits}</div></div>
                  <div className="rounded-md border p-3 text-center"><div className="text-xs text-muted-foreground">{dict.owner.positionEvolution}</div><div className="font-semibold">{webStats.positionEvolution.at(-1)?.position ?? "–"}</div></div>
                </div>
                {webStats.positionEvolution.length ? (
                  <div className="max-h-32 overflow-y-auto rounded-md border text-xs">
                    <table className="w-full"><tbody>{webStats.positionEvolution.slice(-7).map((row) => <tr key={row.snapshot_date} className="border-b"><td className="p-1">{row.snapshot_date}</td><td className="p-1">#{row.position}</td><td className="p-1">{row.likes}</td></tr>)}</tbody></table>
                  </div>
                ) : null}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2"><div className="text-sm font-medium">{dict.owner.logo}</div><LogoUpload websiteId={website.id} locale={locale} label={dict.owner.uploadLogo} currentLogo={website.logo_url} /></div>
                  <div className="flex items-end gap-2"><Button asChild variant="outline"><Link href={`/${locale}/mis-webs/${website.id}/editar`}>{dict.owner.edit}</Link></Button>{website.status === "approved" ? <Button asChild variant="ghost"><Link href={`/${locale}/websites/${website.id}`}>{dict.ranking.visit}</Link></Button> : null}</div>
                </div>
                <VerificationInstructions website={website} locale={locale} dict={dict} />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
