import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container mx-auto px-4 py-16 pt-24 text-center min-h-[60vh] flex flex-col items-center justify-center">
      <p className="font-heading text-6xl text-brass-ink mb-4">404</p>
      <h1 className="text-2xl font-heading text-charcoal mb-3">
        Page not found
      </h1>
      <p className="text-muted-foreground mb-8 max-w-md">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        href="/shop"
        className="bg-charcoal text-cream px-8 py-3 text-sm tracking-widest uppercase hover:bg-brass hover:text-charcoal transition-colors"
      >
        Browse the collection
      </Link>
    </main>
  );
}
