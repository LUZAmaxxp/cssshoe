"use client";

import Link from "next/link";
import { useState } from "react";
import { MotionConfig } from "framer-motion";
import { PillNav } from "@/components/admin/PillNav";
import { TopActions } from "@/components/admin/TopActions";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <MotionConfig reducedMotion="user">
      <div className="admin-shell min-h-screen bg-background flex flex-col px-4 md:px-10 py-6">
        <header className="grid grid-cols-2 md:grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 mb-8">
          <Link
            href="/admin"
            className="press font-brand text-sm md:text-base text-charcoal justify-self-start flex min-h-11 items-center"
          >
            Lyzane
          </Link>
          <PillNav
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />
          <TopActions onMenuClick={() => setMobileMenuOpen((open) => !open)} />
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </MotionConfig>
  );
}
