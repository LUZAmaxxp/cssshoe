"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { AmbientBackground } from "@/components/admin/AmbientBackground";
import { MobileTabBar } from "@/components/admin/MobileTabBar";
import { PillNav } from "@/components/admin/PillNav";
import { TopActions } from "@/components/admin/TopActions";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 8;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-scrolled={scrolled ? "true" : "false"}
        className="admin-shell relative min-h-screen bg-background"
      >
        <AmbientBackground />
        <div className="mx-auto flex min-h-screen w-full max-w-[1360px] flex-col px-4 pb-32 md:px-10 lg:pb-8">
          <header className="sticky top-4 z-40 mb-8 grid grid-cols-[1fr_auto] items-center gap-3 lg:grid-cols-[11rem_minmax(0,1fr)_auto]">
            <Link
              href="/admin"
              className="press flex min-h-11 w-fit items-center justify-self-start font-brand text-sm text-charcoal md:text-base"
            >
              Lyzane
            </Link>
            <PillNav />
            <TopActions />
          </header>
          <main className="flex-1">{children}</main>
        </div>
        <MobileTabBar />
      </div>
    </MotionConfig>
  );
}
