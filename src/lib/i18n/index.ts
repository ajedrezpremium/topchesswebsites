import en from "@/i18n/messages/en.json";
import es from "@/i18n/messages/es.json";
import fr from "@/i18n/messages/fr.json";
import pt from "@/i18n/messages/pt.json";
import de from "@/i18n/messages/de.json";
import { DEFAULT_LOCALE, type Locale } from "./locales";

export type Dictionary = typeof en;

const dictionaries: Record<Locale, Dictionary> = {
  en: en as Dictionary,
  es: es as Dictionary,
  fr: fr as Dictionary,
  pt: pt as Dictionary,
  de: de as Dictionary,
};

export function getDictionary(locale: Locale = DEFAULT_LOCALE): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

export function localizedName(
  value: Record<string, string> | null | undefined,
  locale: Locale,
  fallback = "",
): string {
  if (!value) return fallback;
  return value[locale] ?? value.en ?? value.es ?? Object.values(value)[0] ?? fallback;
}

export function localizedDescription(
  value: Record<string, string> | null | undefined,
  locale: Locale,
  fallback = "",
): string {
  return localizedName(value, locale, fallback);
}
