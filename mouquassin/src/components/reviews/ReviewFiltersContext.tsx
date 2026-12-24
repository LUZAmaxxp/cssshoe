"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReviewSort } from "@/lib/review-utils";

interface ReviewFiltersValue {
  rating?: number;
  tag?: string;
  sort: ReviewSort;
  hasActiveFilters: boolean;
  setRating: (rating?: number) => void;
  setTag: (tag?: string) => void;
  setSort: (sort: ReviewSort) => void;
  clearFilters: () => void;
}

const ReviewFiltersContext = createContext<ReviewFiltersValue | undefined>(undefined);

export function ReviewFiltersProvider({
  children,
  initialSort = "recent",
}: {
  children: React.ReactNode;
  initialSort?: ReviewSort;
}) {
  const [rating, setRatingState] = useState<number | undefined>(undefined);
  const [tag, setTagState] = useState<string | undefined>(undefined);
  const [sort, setSortState] = useState<ReviewSort>(initialSort);

  const setRating = useCallback((next?: number) => {
    setRatingState(next && next >= 1 && next <= 5 ? next : undefined);
  }, []);
  const setTag = useCallback((next?: string) => {
    setTagState(next || undefined);
  }, []);
  const setSort = useCallback((next: ReviewSort) => {
    setSortState(next);
  }, []);
  const clearFilters = useCallback(() => {
    setRatingState(undefined);
    setTagState(undefined);
  }, []);

  const value = useMemo<ReviewFiltersValue>(
    () => ({
      rating,
      tag,
      sort,
      hasActiveFilters: rating !== undefined || tag !== undefined,
      setRating,
      setTag,
      setSort,
      clearFilters,
    }),
    [rating, tag, sort, setRating, setTag, setSort, clearFilters]
  );

  return <ReviewFiltersContext.Provider value={value}>{children}</ReviewFiltersContext.Provider>;
}

export function useReviewFilters(): ReviewFiltersValue {
  const ctx = useContext(ReviewFiltersContext);
  if (!ctx) throw new Error("useReviewFilters must be used inside ReviewFiltersProvider");
  return ctx;
}
