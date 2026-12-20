"use client";

import { useRef } from "react";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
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
      className={`admin-rise inline-flex items-center gap-1 rounded-admin-pill bg-charcoal/5 p-1 ${className}`}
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
            className={`press min-h-11 px-4 py-2 rounded-admin-pill text-sm ${
              selected
                ? "bg-brass text-charcoal"
                : "text-charcoal/70 hover:text-charcoal hover:bg-charcoal/5"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
