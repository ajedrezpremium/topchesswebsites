import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORIES, SECTIONS } from "@/lib/categories";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { RANKING_SORTS, type RankingSort } from "@/lib/ranking";

interface FiltersBarProps {
  locale: Locale;
  dict: Dictionary;
  values: {
    q?: string;
    category?: string;
    section?: string;
    language?: string;
    country?: string;
    novedades?: boolean;
    weekly?: boolean;
    sort?: string;
    direction?: string;
    view?: string;
  };
  availableLanguages?: string[];
  availableCountries?: string[];
}

export function FiltersBar({ locale, dict, values, availableLanguages = ["es", "en", "gl", "fr", "de", "pt", "it"], availableCountries = [] }: FiltersBarProps) {
  const currentSort = (RANKING_SORTS as readonly string[]).includes(values.sort ?? "") ? (values.sort as RankingSort) : "position";
  return (
    <form method="GET" action={`/${locale}`} className="rounded-xl border bg-card p-4" aria-label={dict.filters.title}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span className="font-medium">{dict.filters.search}</span>
          <Input name="q" defaultValue={values.q ?? ""} placeholder={dict.hero.searchPlaceholder} />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{dict.filters.category}</span>
          <select name="category" defaultValue={values.category ?? ""} className="h-9 w-full rounded-md border bg-background px-2">
            <option value="">{dict.filters.allFem}</option>
            {CATEGORIES.map((category) => <option key={category.slug} value={category.slug}>{category.name[locale] ?? category.name.es}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{dict.filters.section}</span>
          <select name="section" defaultValue={values.section ?? ""} className="h-9 w-full rounded-md border bg-background px-2">
            <option value="">{dict.filters.allFem}</option>
            {SECTIONS.map((section) => <option key={section.slug} value={section.slug}>{section.name[locale] ?? section.name.es}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{dict.filters.language}</span>
          <select name="language" defaultValue={values.language ?? ""} className="h-9 w-full rounded-md border bg-background px-2">
            <option value="">{dict.filters.all}</option>
            {availableLanguages.map((language) => <option key={language} value={language}>{language}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{dict.filters.country}</span>
          <Input name="country" maxLength={2} placeholder="ES" defaultValue={values.country ?? ""} list="countries-list" />
          <datalist id="countries-list">{availableCountries.map((country) => <option key={country} value={country} />)}</datalist>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{dict.filters.sort}</span>
          <select name="sort" defaultValue={currentSort} className="h-9 w-full rounded-md border bg-background px-2">
            {RANKING_SORTS.map((sort) => <option key={sort} value={sort}>{(dict.sort as Record<string, string>)[sort] ?? sort}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">{dict.filters.direction}</span>
          <select name="direction" defaultValue={values.direction ?? "asc"} className="h-9 w-full rounded-md border bg-background px-2">
            <option value="asc">{dict.filters.asc}</option>
            <option value="desc">{dict.filters.desc}</option>
          </select>
        </label>
        <div className="flex flex-col justify-end gap-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="novedades" defaultChecked={values.novedades} />{dict.filters.novedades}</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="weekly" defaultChecked={values.weekly} />{dict.filters.weekly}</label>
        </div>
      </div>
      <input type="hidden" name="view" value={values.view ?? "table"} />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit">{dict.filters.title}</Button>
        <Button asChild variant="outline"><a href={`/${locale}`}>{dict.filters.reset}</a></Button>
      </div>
    </form>
  );
}
