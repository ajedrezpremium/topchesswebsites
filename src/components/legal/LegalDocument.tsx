import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export interface LegalSection {
  title: string;
  body: string[];
}

export function LegalDocument({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  const operator = process.env.NEXT_PUBLIC_LEGAL_OPERATOR || "Titular por configurar";
  const contact = process.env.NEXT_PUBLIC_LEGAL_CONTACT_EMAIL || "Contacto legal por configurar";
  return (
    <article className="mx-auto max-w-4xl px-4 py-10">
      <p className="mb-2 text-sm font-medium text-muted-foreground">{SITE_NAME} · {SITE_TAGLINE}</p>
      <h1 className="font-serif text-3xl font-semibold md:text-4xl">{title}</h1>
      <p className="mt-4 leading-7 text-muted-foreground">{intro}</p>
      <div className="mt-4 rounded-lg border bg-muted/40 p-4 text-sm">
        <div><strong>Titular / responsable:</strong> {operator}</div>
        <div><strong>Contacto:</strong> {contact}</div>
      </div>
      <div className="mt-8 space-y-7">
        {sections.map((section) => (
          <section key={section.title} className="space-y-3">
            <h2 className="font-serif text-xl font-semibold">{section.title}</h2>
            {section.body.map((paragraph, index) => <p key={index} className="leading-7 text-muted-foreground">{paragraph}</p>)}
          </section>
        ))}
      </div>
      <p className="mt-8 text-xs text-muted-foreground">Plantilla demo V1.0. Debe revisarse por asesoría legal antes de uso comercial o tratamiento real de datos.</p>
    </article>
  );
}
