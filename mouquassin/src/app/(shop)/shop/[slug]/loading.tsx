export default function ProductLoading() {
  return (
    <main className="bg-cream pb-16">
      <div className="mx-auto max-w-[1400px] px-4 pt-24 md:px-8 md:pt-28 lg:px-12">
        <div className="mb-6 h-3 w-48 animate-pulse bg-muted" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
          <div className="aspect-[4/5] w-full animate-pulse bg-[#ece7df]" />
          <div className="space-y-4 pt-2">
            <div className="h-3 w-20 animate-pulse bg-muted" />
            <div className="h-10 w-3/4 animate-pulse bg-muted" />
            <div className="h-6 w-24 animate-pulse bg-muted" />
            <div className="h-px w-full bg-border" />
            <div className="h-3 w-28 animate-pulse bg-muted" />
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-[52px] animate-pulse bg-muted" />
              ))}
            </div>
            <div className="h-[52px] w-full animate-pulse bg-muted" />
            <div className="h-[52px] w-full animate-pulse bg-muted" />
          </div>
        </div>
      </div>
    </main>
  );
}
