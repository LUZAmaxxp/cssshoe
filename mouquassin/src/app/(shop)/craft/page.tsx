import type { Metadata } from "next";
import { CraftStudio } from "@/components/craft/CraftStudio";
import { decodeDesign, type CraftStrings } from "@/lib/craft";
import { getServerLocale } from "@/i18n/server";
import { fetchProductBySlug } from "@/lib/shop-data";
import en from "@/locales/craft.en.json";
import fr from "@/locales/craft.fr.json";
import ar from "@/locales/craft.ar.json";

const STRINGS: Record<string, CraftStrings> = { en, fr, ar };
type Search = Promise<{ design?: string | string[]; from?: string | string[] }>;
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata(): Promise<Metadata> {
  const s = STRINGS[await getServerLocale()] ?? en;
  return { title: s.title, description: s.description, alternates: { canonical: "/craft" } };
}

export default async function CraftPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const s = STRINGS[await getServerLocale()] ?? en;
  const initial = decodeDesign(one(q.design));
  // Look up the product name by slug; never print the raw `from` parameter.
  const fromSlug = one(q.from);
  let fromName: string | undefined;
  if (fromSlug) {
    const product = await fetchProductBySlug(fromSlug).catch(() => null);
    fromName = product?.name;
  }
  return (
    <main className="bg-cream" style={{ paddingTop: "calc(var(--lz-nav-h, 80px) + 24px)" }}>
      <CraftStudio
        strings={s}
        whatsappNumber={process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? ""}
        initial={initial}
        fromName={fromName}
      />
    </main>
  );
}
