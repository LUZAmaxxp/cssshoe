"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { Card } from "@/components/admin/ui/Card";
import { LANDING_SECTIONS, type SectionCounts, type SectionId } from "@/lib/landing-images";

interface SectionRailProps {
  counts: SectionCounts;
  className?: string;
}

export function SectionRail({ counts, className = "" }: SectionRailProps) {
  const [activeSection, setActiveSection] = useState<SectionId>("carousel");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const visibility = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibility.set(entry.target.id, entry.isIntersecting);
        }
        const firstVisible = LANDING_SECTIONS.find((section) =>
          visibility.get(`landing-section-${section.id}`)
        );
        if (firstVisible) setActiveSection(firstVisible.id);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: 0 }
    );

    for (const section of LANDING_SECTIONS) {
      const target = document.getElementById(`landing-section-${section.id}`);
      if (target) observer.observe(target);
    }

    return () => observer.disconnect();
  }, []);

  const handleNavigate = (event: MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    event.preventDefault();
    const target = document.getElementById(`landing-section-${id}`);
    if (!target) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#landing-section-${id}`);
    setActiveSection(id);
  };

  return (
    <Card className={`p-4 md:p-3 lg:p-4 ${className}`}>
      <h2 className="hidden font-sans text-sm text-muted-foreground lg:block">Sections</h2>
      <nav
        aria-label="Landing page sections"
        className="flex gap-2 overflow-x-auto pb-1 lg:mt-3 lg:flex-col lg:overflow-visible lg:pb-0"
      >
        {LANDING_SECTIONS.map((section) => {
          const active = activeSection === section.id;
          const count = counts[section.id] ?? { done: 0, total: 0 };
          const percent = count.total > 0 ? (count.done / count.total) * 100 : 0;

          return (
            <a
              key={section.id}
              href={`#landing-section-${section.id}`}
              aria-current={active ? "location" : undefined}
              onClick={(event) => handleNavigate(event, section.id)}
              className={`flex min-h-11 shrink-0 flex-col justify-center gap-1.5 rounded-xl px-3 py-2.5 text-start transition-colors duration-[250ms] motion-reduce:transition-none lg:min-w-0 ${
                active ? "bg-background ring-1 ring-inset ring-charcoal" : "hover:bg-background/60"
              }`}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-charcoal">{section.name}</span>
                <span className="text-xs text-admin-muted">
                  {count.done} / {count.total}
                </span>
              </span>
              <span
                className="h-1 w-full overflow-hidden rounded-full bg-charcoal/10"
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-full bg-brass transition-[width] duration-[250ms] motion-reduce:transition-none"
                  style={{ width: `${percent}%` }}
                />
              </span>
            </a>
          );
        })}
      </nav>
    </Card>
  );
}
