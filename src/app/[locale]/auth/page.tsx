import { notFound } from "next/navigation";
import { AuthForm } from "@/components/owner/AuthForm";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/locales";

export default async function AuthPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; error?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams;
  const dict = getDictionary(locale);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-serif text-3xl font-semibold">{dict.auth.title}</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">{dict.auth.subtitle}</p>
      {sp.error ? <p role="alert" className="mb-4 rounded-md border border-destructive/30 p-3 text-sm text-destructive">{sp.error === "oauth" ? dict.auth.oauthError : sp.error}</p> : null}
      <AuthForm locale={locale} dict={dict} next={sp.next} />
    </div>
  );
}
