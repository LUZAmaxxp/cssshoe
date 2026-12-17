export default function ProductLoading() {
  return (
    <main className="container mx-auto px-4 py-8 pt-24">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <div className="aspect-square bg-muted animate-pulse" />
        <div className="p-8 space-y-4">
          <div className="h-4 bg-muted rounded w-1/4 animate-pulse" />
          <div className="h-8 bg-muted rounded w-1/2 animate-pulse" />
          <div className="h-6 bg-muted rounded w-1/6 animate-pulse" />
          <div className="space-y-2 pt-4">
            <div className="h-3 bg-muted rounded w-full animate-pulse" />
            <div className="h-3 bg-muted rounded w-5/6 animate-pulse" />
            <div className="h-3 bg-muted rounded w-2/3 animate-pulse" />
          </div>
        </div>
      </div>
    </main>
  );
}
