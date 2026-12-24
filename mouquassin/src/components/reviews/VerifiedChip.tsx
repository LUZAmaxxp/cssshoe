import { ShieldCheck } from "lucide-react";

interface VerifiedChipProps {
  label: string;
  variant?: "light" | "dark";
  className?: string;
}

export function VerifiedChip({ label, variant = "light", className = "" }: VerifiedChipProps) {
  const tone =
    variant === "dark"
      ? "border-brass/45 bg-brass/15 text-brass"
      : "border-brass/45 bg-brass/15 text-[#5a4524]";
  return (
    <span
      className={`inline-flex min-h-6 items-center gap-1 border px-2 py-1 text-[10px] uppercase leading-none tracking-[0.12em] ${tone} ${className}`}
    >
      <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
