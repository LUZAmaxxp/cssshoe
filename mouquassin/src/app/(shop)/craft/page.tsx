import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Craft",
  description: "Lyzane craft — coming soon.",
};

export default function CraftPage() {
  return (
    <main className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 pt-24 text-center">
      <p className="mb-4 text-[11px] uppercase tracking-[0.3em] text-brass-ink">Lyzane Craft</p>
      <h1 className="mb-4 font-heading text-3xl text-ink md:text-4xl">Coming soon</h1>
      <p className="mb-8 max-w-md text-muted-foreground">
        This page is coming soon. We&apos;re preparing something special.
      </p>
      <Link
        href="/shop"
        className="bg-ink px-8 py-3 text-sm uppercase tracking-widest text-surface transition-colors hover:bg-brass hover:text-charcoal"
      >
        Browse the collection
      </Link>
    </main>
  );
}
