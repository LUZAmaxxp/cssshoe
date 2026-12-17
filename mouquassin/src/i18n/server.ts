import { cookies } from "next/headers";
import { Locale, defaultLocale, locales } from "./config";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import fr from "@/locales/fr.json";

const translations: Record<Locale, typeof en> = { en, ar, fr };

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const keys = path.split(".");
  let current: unknown = obj;
  for (const key of keys) {
    if (current && typeof current === "object" && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return path;
    }
  }
  return current;
}

/** Resolved locale from the `locale` cookie (server-side). */
export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const raw = cookieStore.get("locale")?.value;
  return raw && (locales as readonly string[]).includes(raw)
    ? (raw as Locale)
    : defaultLocale;
}

/**
 * Server-component counterpart of the client `useLocale().t`: resolves the
 * locale from the `locale` cookie and returns a translation lookup function.
 */
export async function getServerT(): Promise<(key: string) => string> {
  const locale = await getServerLocale();
  const dict = translations[locale] as Record<string, unknown>;

  return (key: string): string => {
    const val = getNestedValue(dict, key);
    return typeof val === "string" ? val : key;
  };
}
