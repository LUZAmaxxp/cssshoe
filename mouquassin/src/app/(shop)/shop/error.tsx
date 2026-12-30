"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ShopError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="container mx-auto px-4 py-16 pt-24 text-center">
      <p className="text-muted-foreground mb-6">
        Something went wrong loading the collection.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={reset}
          className="border border-ink px-6 py-3 text-xs uppercase tracking-wider text-ink hover:bg-ink hover:text-surface transition-colors"
        >
          Try again
        </button>
        <Link
          href="/"
          className="border border-border px-6 py-3 text-xs uppercase tracking-wider text-muted-foreground hover:text-ink transition-colors"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}
