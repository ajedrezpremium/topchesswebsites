import es from "@/i18n/messages/es.json";
import en from "@/i18n/messages/en.json";
import gl from "@/i18n/messages/gl.json";
import { DEFAULT_LOCALE, type Locale } from "./locales";

export type Dictionary = typeof es;

const dictionaries: Record<Locale, Dictionary> = {
  es: es as Dictionary,
  en: en as Dictionary,
  gl: gl as Dictionary,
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
  return value[locale] ?? value.es ?? value.en ?? value.gl ?? Object.values(value)[0] ?? fallback;
}

export function localizedDescription(
  value: Record<string, string> | null | undefined,
  locale: Locale,
  fallback = "",
): string {
  return localizedName(value, locale, fallback);
}
