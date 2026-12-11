import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { isLocale } from "@/lib/i18n/locales";
import { getDictionary } from "@/lib/i18n";

export default async function TermsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const en = locale === "en";
  const es = locale === "es";
  return (
    <LegalDocument
      title={dict.legal.terms}
      intro={en ? "Terms for owners who list, verify, edit or promote a real chess website in the directory." : es ? "Términos para propietarios que listan, verifican, editan o dan a conocer una web de ajedrez real." : "Termos para propietarios que listan, verifican, editan ou dan a coñecer unha web de xadrez real."}
      sections={[
        { title: en ? "Eligibility & accuracy" : es ? "Requisitos y exactitud" : "Requisitos e exactitude", body: [en ? "You must control the listed website or have permission. URL, name, category, sections, country, languages, description, logo and verification claims must be accurate and not misleading." : es ? "Debes controlar la web o tener permiso. URL, nombre, categoría, secciones, país, idioma, descripción, logo y verificación deben ser correctos y no engañosos." : "Debes controlar a web ou ter permiso. URL, nome, categoría, seccións, país, idioma, descrición e logo deben ser correctos."] },
        { title: en ? "Ownership verification" : es ? "Verificación de propiedad" : "Verificación de propiedade", body: [en ? "Verification may use a unique meta tag, `/.well-known/topchesswebsites.txt`, or DNS TXT. Verified means control was checked, not quality or safety." : es ? "Verificación por meta tag, `/.well-known/topchesswebsites.txt` o DNS TXT. Verificada no implica calidad ni seguridad." : "Verificación por meta tag, `/.well-known/topchesswebsites.txt` ou DNS TXT."] },
        { title: en ? "No spam or duplicates" : es ? "No spam ni duplicados" : "No spam nin duplicados", body: [en ? "No duplicate domains, mirrors, fake sites, irrelevant promotion, paid spam, harmful content, illegal content, infringement, malware, phishing, hate, harassment, adult content targeting minors, or circumvention of limits." : es ? "No duplicados, espejos, webs falsas, spam pagado, contenido dañino/ilegal, infracción, malware, phishing, odio, acoso, contenido adulto dirigido a menores ni evasión de límites." : "No duplicados, webs falsas, spam, contido daniño, ilegal ou infracción."] },
        { title: en ? "Moderation" : es ? "Moderación" : "Moderación", body: [en ? "Submissions start pending. Admins may approve, reject, mark spam, archive, remove, correct or flag broken links. Broken automatic checks are best-effort." : es ? "Las altas empiezan pendientes. Admin puede aprobar, rechazar, marcar spam, archivar, corregir o marcar enlaces caídos. Checks automáticos son best-effort." : "Altas pendentes; admin pode aprobar, rexeitar, marcar spam ou arquivar."] },
        { title: en ? "Ranking & paid promotion" : es ? "Ranking y patrocinio" : "Ranking e patrocinio", body: [en ? "Ranking depends on real community likes, created_at tie-break, moderation and data integrity. Do not buy, fake, coerce or manipulate votes. Paid sponsored placements are not part of this free V1.0." : es ? "Ranking depende de me gusta reales, antigüedad, moderación e integridad. No compres, falsifiques, presiones ni manipules votos. Destacados patrocinados no son parte de V1.0 gratuita." : "Ranking depende de gústame reais e integridade. Non manipules votos." ] },
        { title: en ? "Owner responsibilities & removal" : es ? "Responsabilidad propietario y retirada" : "Responsabilidade e retirada", body: [en ? "Owners keep domain control, accurate content, valid logo rights and verification. Request corrections/removal. No warranties; no liability beyond applicable law." : es ? "Propietarios mantienen control de dominio, contenido correcto, derechos de logo y verificación. Solicita corrección/retirada. Sin garantías salvo ley aplicable." : "Propietarios manténen control e dereitos; solicita corrección/retirada."] },
      ]}
    />
  );
}
