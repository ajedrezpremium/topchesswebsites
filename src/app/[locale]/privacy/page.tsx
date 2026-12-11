import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { isLocale } from "@/lib/i18n/locales";
import { getDictionary } from "@/lib/i18n";

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const en = locale === "en";
  const es = locale === "es";
  return (
    <LegalDocument
      title={dict.legal.privacy}
      intro={en ? "RGPD/GDPR privacy notice for accounts, voting, directory listings, moderation, stats, verification and AI." : es ? "Información RGPD sobre cuentas, votación, fichas, moderación, estadísticas, verificación e IA." : "Información RGPD sobre contas, votación, fichas, moderación, estatísticas, verificación e IA."}
      sections={[
        { title: en ? "Data controller" : es ? "Responsable" : "Responsable", body: [en ? "The operator named above controls directory and account data. Contact must be configured before production." : es ? "El titular indicado arriba es responsable de cuentas y directorio. Configura contacto antes de producción." : "O titular indicado arriba responde de contas e directorio. Configura contacto antes de produción."] },
        { title: en ? "Data processed" : es ? "Datos tratados" : "Datos tratados", body: [en ? "Account email, profile name/avatar, role, owned websites, logos, verification token/status, likes, timestamps, rate-limit events, moderation logs, visits (hashed session, referrer, locale), ranking snapshots, AI prompts sent to providers, and technical server logs." : es ? "Email, perfil, rol, webs propias, logos, token/estado de verificación, me gusta, fechas, eventos de rate limit, logs de moderación, visitas (sesión hasheada, referrer, idioma), snapshots, prompts enviados a proveedores IA y logs técnicos." : "Email, perfil, rol, webs propias, logos, token/estado de verificación, gústame, datas, eventos, logs, visitas, snapshots, prompts IA e logs técnicos."] },
        { title: en ? "Purposes and legal bases" : es ? "Finalidades y bases" : "Finalidades e bases", body: [en ? "Provide directory, authentication, voting, owner panel, verification, moderation, realtime ranking, stats, security, AI assistance; legal bases include contract, legitimate interest, consent where required, and legal obligation." : es ? "Ofrecer directorio, auth, votación, panel, verificación, moderación, ranking realtime, estadísticas, seguridad e IA; bases: contrato, interés legítimo, consentimiento si procede, obligación legal." : "Ofrecer directorio, auth, votación, panel, verificación, moderación, ranking, estatísticas, seguridade e IA."] },
        { title: en ? "Recipients" : es ? "Destinatarios" : "Destinatarios", body: [en ? "Infrastructure providers such as Supabase, Vercel, GitHub, OAuth providers, AI providers (Groq, OpenRouter, Gemini) when configured, and public disclosure of approved listing data. No sale of personal data." : es ? "Proveedores de infraestructura (Supabase, Vercel, GitHub, OAuth), proveedores IA (Groq, OpenRouter, Gemini) si se configuran, y publicación de datos de webs aprobadas. No se venden datos personales." : "Provedores de infraestructura e IA se configuran; publicación de datos de webs aprobadas. Non se venden datos."] },
        { title: en ? "Retention" : es ? "Conservación" : "Conservación", body: [en ? "Account and listing data are kept while active; likes and snapshots support ranking history; logs are limited; deletion/anonymization requests are handled through contact." : es ? "Cuentas y webs mientras estén activas; likes y snapshots para evolución; logs limitados; derecho a supresión/anonimización por contacto." : "Contas e webs mentres activas; logs limitados; dereito a supresión por contacto."] },
        { title: en ? "Rights" : es ? "Derechos" : "Dereitos", body: [en ? "Access, rectification, deletion, restriction, portability, objection and withdrawal of consent; complaint to a supervisory authority." : es ? "Acceso, rectificación, supresión, limitación, portabilidad, oposición, retirada de consentimiento y reclamación ante autoridad de control." : "Acceso, rectificación, supresión, limitación, portabilidade, oposición e reclamación."] },
        { title: en ? "International transfers & minors" : es ? "Transferencias e menores" : "Transferencias e menores", body: [en ? "Providers may process data in other countries with appropriate safeguards. The directory is not directed to minors without verifiable consent where required." : es ? "Proveedores pueden tratar datos en otros países con garantías. No se dirige a menores sin consentimiento cuando sea necesario." : "Provedores poden tratar datos noutros países con garantías." ] },
      ]}
    />
  );
}
