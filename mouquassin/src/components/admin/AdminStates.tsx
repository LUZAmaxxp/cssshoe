"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

export function LoadingBlock({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="space-y-5" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-32 rounded-admin-card bg-charcoal/[0.04] animate-pulse" />
        ))}
      </div>
      <div
        className="h-72 rounded-admin-card bg-charcoal/[0.04] animate-pulse"
        aria-hidden="true"
      />
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center min-h-64 gap-3 text-center rounded-admin-card bg-admin-card p-6"
      role="alert"
    >
      <AlertCircle className="w-8 h-8 text-burgundy" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-charcoal px-5 py-2 text-sm text-cream hover:bg-charcoal/85 transition-colors"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
