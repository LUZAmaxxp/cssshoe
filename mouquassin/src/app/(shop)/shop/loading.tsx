import { Skeleton } from "@/components/ui/Skeleton";

export default function ShopLoading() {
  return (
    <main className="container mx-auto px-4 py-6 pt-20 md:py-8 md:pt-24" aria-busy="true">
      <Skeleton className="mb-2 h-8 w-48 rounded" />
      <Skeleton className="mb-8 h-4 w-72 rounded" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <Skeleton shape="media" />
            <div className="mt-3 space-y-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
