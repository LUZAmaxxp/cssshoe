import { Skeleton } from "@/components/ui/Skeleton";

export default function ProductLoading() {
  return (
    <main className="bg-surface pb-16" aria-busy="true">
      <div className="mx-auto max-w-[1400px] px-4 pt-24 md:px-8 md:pt-28 lg:px-12">
        <Skeleton className="mb-6 h-3 w-48" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
          <Skeleton shape="media" />
          <div className="space-y-4 pt-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-24" />
            <div className="h-px w-full bg-border" />
            <Skeleton className="h-3 w-28" />
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-[52px] w-full rounded-none" />
              ))}
            </div>
            <Skeleton className="h-[52px] w-full rounded-none" />
            <Skeleton className="h-[52px] w-full rounded-none" />
          </div>
        </div>
      </div>
    </main>
  );
}
