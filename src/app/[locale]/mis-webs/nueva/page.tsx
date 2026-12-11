import { Suspense } from "react";
import { notFound } from "next/navigation";
import { WebsiteForm } from "@/components/owner/WebsiteForm";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/locales";

export default async function NewWebsitePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-serif text-3xl font-semibold">{dict.owner.add}</h1>
      <p className="mt-2 mb-6 text-muted-foreground">{dict.owner.subtitle}</p>
      <Suspense fallback={<div className="text-sm text-muted-foreground">Cargando formulario…</div>}><WebsiteForm locale={locale} dict={dict} mode="create" /></Suspense>
    </div>
  );
}
