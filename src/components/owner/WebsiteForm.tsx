"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, SECTIONS } from "@/lib/categories";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { createWebsite, updateWebsite } from "@/lib/actions/websites";
import type { Website } from "@/lib/types";

interface WebsiteFormProps {
  locale: Locale;
  dict: Dictionary;
  mode: "create" | "edit";
  websiteId?: string;
  initial?: Website | null;
}

function initialCategory(website: Website | null | undefined, fallback?: string | null): string {
  if (website?.category_slug) return website.category_slug;
  if (fallback && CATEGORIES.some((category) => category.slug === fallback)) return fallback;
  return "informacion";
}

export function WebsiteForm({ locale, dict, mode, websiteId, initial }: WebsiteFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefill = useMemo(() => Object.fromEntries(searchParams?.entries() ?? []), [searchParams]);
  const [name, setName] = useState(initial?.name ?? prefill.name ?? "");
  const [url, setUrl] = useState(initial?.url ?? prefill.url ?? "");
  const [categorySlug, setCategorySlug] = useState(initialCategory(initial, prefill.category));
  const [selectedSections, setSelectedSections] = useState<string[]>(initial?.sections ?? []);
  const [country, setCountry] = useState(initial?.country ?? "");
  const [languages, setLanguages] = useState((initial?.languages ?? ["en"]).join(","));
  const [descriptionEs, setDescriptionEs] = useState(initial?.description_i18n?.es ?? prefill.description ?? prefill.descriptionEs ?? "");
  const [descriptionEn, setDescriptionEn] = useState(initial?.description_i18n?.en ?? prefill.descriptionEn ?? "");
  const [descriptionFr, setDescriptionFr] = useState(initial?.description_i18n?.fr ?? "");
  const [descriptionPt, setDescriptionPt] = useState(initial?.description_i18n?.pt ?? "");
  const [descriptionDe, setDescriptionDe] = useState(initial?.description_i18n?.de ?? "");
  const [suggesting, setSuggesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function toggleSection(slug: string) {
    setSelectedSections((current) => (current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug].slice(0, 10)));
  }

  async function suggestWithAi() {
    if (!name || !url) return;
    setSuggesting(true);
    setError("");
    try {
      const response = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, url, description: descriptionEs || descriptionEn, locale }),
      });
      const data = (await response.json()) as {
        suggestion?: { descriptionEs?: string; descriptionEn?: string; descriptionFr?: string; descriptionPt?: string; descriptionDe?: string; categorySlug?: string; sections?: string[] };
        error?: string;
      };
      if (data.suggestion) {
        if (data.suggestion.descriptionEs) setDescriptionEs(data.suggestion.descriptionEs);
        if (data.suggestion.descriptionEn) setDescriptionEn(data.suggestion.descriptionEn);
        if (data.suggestion.descriptionFr) setDescriptionFr(data.suggestion.descriptionFr);
        if (data.suggestion.descriptionPt) setDescriptionPt(data.suggestion.descriptionPt);
        if (data.suggestion.descriptionDe) setDescriptionDe(data.suggestion.descriptionDe);
        if (data.suggestion.categorySlug) setCategorySlug(data.suggestion.categorySlug);
        if (data.suggestion.sections) setSelectedSections(data.suggestion.sections);
      } else {
        setError(data.error ?? dict.owner.saveError);
      }
    } catch {
      setError(dict.agent.error);
    } finally {
      setSuggesting(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const formData = new FormData();
    formData.set("name", name);
    formData.set("url", url);
    formData.set("categorySlug", categorySlug);
    formData.set("country", country.trim().toUpperCase());
    formData.set("languages", languages);
    formData.set("descriptionEs", descriptionEs);
    formData.set("descriptionEn", descriptionEn);
    formData.set("descriptionFr", descriptionFr);
    formData.set("descriptionPt", descriptionPt);
    formData.set("descriptionDe", descriptionDe);
    selectedSections.forEach((section) => formData.append("sections", section));

    const result = mode === "create" ? await createWebsite(formData, locale) : await updateWebsite(websiteId ?? "", formData, locale);
    setSaving(false);
    if (!result.ok) {
      setError(result.error ?? dict.owner.saveError);
      return;
    }
    setMessage(dict.owner.saveSuccess);
    if (mode === "create" && result.id) router.push(`/${locale}/mis-webs`);
    else router.refresh();
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">{dict.owner.name}</Label>
          <Input id="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="url">{dict.owner.url}</Label>
          <Input id="url" type="url" value={url} onChange={(event) => setUrl(event.target.value)} required placeholder="https://…" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">{dict.owner.category}</Label>
          <select id="category" value={categorySlug} onChange={(event) => setCategorySlug(event.target.value)} className="h-9 w-full rounded-md border bg-background px-2">
            {CATEGORIES.map((category) => <option key={category.slug} value={category.slug}>{category.name[locale] ?? category.name.es}</option>)}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="country">{dict.owner.country}</Label>
          <Input id="country" value={country} onChange={(event) => setCountry(event.target.value)} maxLength={2} placeholder="ES" />
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="languages">{dict.owner.languages}</Label>
          <Input id="languages" value={languages} onChange={(event) => setLanguages(event.target.value)} placeholder="en,es,fr,pt,de" />
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">{dict.owner.sections}</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map((section) => (
            <label key={section.slug} className="flex items-center gap-2 rounded-md border p-2 text-sm">
              <input type="checkbox" checked={selectedSections.includes(section.slug)} onChange={() => toggleSection(section.slug)} />
              {section.name[locale] ?? section.name.es}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="descriptionEs">{dict.owner.descriptionEs}</Label>
          <Textarea id="descriptionEs" value={descriptionEs} onChange={(event) => setDescriptionEs(event.target.value)} maxLength={500} rows={5} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="descriptionEn">{dict.owner.descriptionEn}</Label>
          <Textarea id="descriptionEn" value={descriptionEn} onChange={(event) => setDescriptionEn(event.target.value)} maxLength={500} rows={5} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="descriptionFr">{dict.owner.descriptionFr}</Label>
          <Textarea id="descriptionFr" value={descriptionFr} onChange={(event) => setDescriptionFr(event.target.value)} maxLength={500} rows={5} />
          <Label htmlFor="descriptionPt">{dict.owner.descriptionPt}</Label>
          <Textarea id="descriptionPt" value={descriptionPt} onChange={(event) => setDescriptionPt(event.target.value)} maxLength={500} rows={5} />
          <Label htmlFor="descriptionDe">{dict.owner.descriptionDe}</Label>
          <Textarea id="descriptionDe" value={descriptionDe} onChange={(event) => setDescriptionDe(event.target.value)} maxLength={500} rows={5} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={() => void suggestWithAi()} disabled={suggesting || !name || !url} className="gap-2">
          <Sparkles className="h-4 w-4" />{suggesting ? dict.agent.thinking : dict.owner.aiSuggest}
        </Button>
        <span className="text-xs text-muted-foreground">{dict.owner.aiSuggestHelp}</span>
      </div>

      {error ? <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div> : null}
      {message ? <div role="status" className="rounded-md border bg-muted p-3 text-sm">{message}</div> : null}

      <div className="flex gap-3">
        <Button type="submit" disabled={saving}>{saving ? dict.agent.thinking : dict.owner.save}</Button>
        <Button type="button" variant="outline" onClick={() => router.push(`/${locale}/mis-webs`)}>{dict.owner.cancel}</Button>
      </div>
    </form>
  );
}
