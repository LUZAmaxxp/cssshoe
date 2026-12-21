"use client";

import { useRef } from "react";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  variant?: "default" | "glass";
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
  variant = "default",
}: SegmentedProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const focusIndex = (index: number) => {
    const wrapped = (index + options.length) % options.length;
    onChange(options[wrapped].value);
    refs.current[wrapped]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`admin-rise inline-flex items-center gap-1 rounded-admin-pill p-1 ${
        variant === "glass" ? "glass" : "bg-charcoal/5"
      } ${className}`}
    >
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                event.preventDefault();
                focusIndex(index + 1);
              } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                event.preventDefault();
                focusIndex(index - 1);
              } else if (event.key === "Home") {
                event.preventDefault();
                focusIndex(0);
              } else if (event.key === "End") {
                event.preventDefault();
                focusIndex(options.length - 1);
              }
            }}
            className={`press min-h-11 rounded-admin-pill px-4 py-2 text-sm ${
              selected
                ? variant === "glass"
                  ? "glass-active text-charcoal"
                  : "bg-brass text-charcoal"
                : "text-charcoal/70 hover:bg-white/50 hover:text-charcoal"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {option.label}
              {typeof option.count === "number" && (
                <span className={selected ? "text-charcoal/70" : "text-charcoal/45"}>
                  {option.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
