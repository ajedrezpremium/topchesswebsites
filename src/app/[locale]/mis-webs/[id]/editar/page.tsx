import { notFound } from "next/navigation";
import { WebsiteForm } from "@/components/owner/WebsiteForm";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/locales";
import { getWebsiteForEdit } from "@/lib/actions/websites";

export const dynamic = "force-dynamic";

export default async function EditWebsitePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const website = await getWebsiteForEdit(id);
  if (!website) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-3xl font-semibold">{dict.owner.edit}</h1>
      <p className="mt-2 mb-6 text-muted-foreground">{website.name}</p>
      <WebsiteForm locale={locale} dict={dict} mode="edit" websiteId={id} initial={website} />
    </div>
  );
}
