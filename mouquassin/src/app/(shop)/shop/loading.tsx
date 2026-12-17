export default function ShopLoading() {
  return (
    <main className="container mx-auto px-4 py-6 pt-20 md:py-8 md:pt-24">
      <div className="h-8 bg-muted rounded w-48 mb-2 animate-pulse" />
      <div className="h-4 bg-muted rounded w-72 mb-8 animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-square bg-muted rounded" />
            <div className="mt-3 space-y-2">
              <div className="h-3 bg-muted rounded w-1/3" />
              <div className="h-4 bg-muted rounded w-2/3" />
              <div className="h-3 bg-muted rounded w-1/4" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
