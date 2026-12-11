import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { isLocale } from "@/lib/i18n/locales";
import { getDictionary } from "@/lib/i18n";

export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const es = locale === "es";
  const en = locale === "en";
  return (
    <LegalDocument
      title={dict.legal.avisoLegal}
      intro={en ? "Legal notice for the free TopChessWebsites demo directory." : es ? "Aviso legal de la demo gratuita TopChessWebsites." : "Aviso legal da demo gratuíta TopChessWebsites."}
      sections={[
        { title: en ? "Object" : es ? "Objeto" : "Obxecto", body: [en ? "This website provides a community ranking of chess websites, ownership submission, verification, moderation and an AI assistant." : es ? "Esta web ofrece ranking comunitario de webs de ajedrez, alta de propietarios, verificación, moderación y asistente IA." : "Esta web ofrece ranking comunitario de webs de xadrez, alta de propietarios, verificación, moderación e asistente IA."] },
        { title: en ? "Responsibility" : es ? "Responsabilidad" : "Responsabilidade", body: [en ? "Listed websites remain independent. Inclusion, ranking or verification is not editorial endorsement, safety guarantee or legal recommendation." : es ? "Las webs listadas son independientes. Inclusión, ranking o verificación no implican respaldo editorial, garantía de seguridad ni recomendación legal." : "As webs listadas son independentes. Inclusión, ranking ou verificación non implican respaldo editorial nin garantía."] },
        { title: en ? "User content" : es ? "Contenido de usuarios" : "Contido de usuarios", body: [en ? "Owners are responsible for accuracy, legality, copyright, logos, descriptions, links and any content they submit. Admins may reject, remove, mark spam or archive content." : es ? "Los propietarios responden por exactitud, legalidad, derechos de autor, logos, descripciones, enlaces y contenido enviado. Admin puede rechazar, eliminar, marcar spam o archivar." : "Propietarios responden por exactitude, legalidade, dereitos, logos, descricións, enlaces e contido enviado. Admin pode rexeitar, eliminar, marcar spam ou arquivar."] },
        { title: en ? "Intellectual property" : es ? "Propiedad intelectual" : "Propiedade intelectual", body: [en ? "Trademarks, logos and content belong to their holders. Request correction or removal through contact." : es ? "Marcas, logos y contenidos pertenecen a sus titulares. Solicita corrección o retirada por contacto." : "Marcas, logos e contidos pertencen aos seus titulares. Solicita corrección ou retirada por contacto."] },
      ]}
    />
  );
}
