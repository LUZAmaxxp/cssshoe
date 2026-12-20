"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Plus, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { EASE, ORIGIN_TOP_END } from "@/components/admin/animation";

interface TopActionsProps {
  onMenuClick: () => void;
}

export function TopActions({ onMenuClick }: TopActionsProps) {
  const { data: session } = useSession();
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!avatarMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setAvatarMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAvatarMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [avatarMenuOpen]);

  const initial = (
    session?.user?.name || session?.user?.email || "A"
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="flex items-center gap-2 justify-self-end">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
        className="press md:hidden min-h-11 min-w-11 rounded-full bg-admin-card shadow-admin text-charcoal flex items-center justify-center hover:-translate-y-px"
      >
        <Menu className="w-5 h-5" aria-hidden="true" />
      </button>

      <Link
        href="/admin/products/new"
        aria-label="Add Product"
        className="press group inline-flex min-h-11 items-center gap-2 rounded-admin-pill bg-burgundy text-cream px-3 sm:px-5 text-sm hover:-translate-y-px hover:bg-charcoal"
      >
        <Plus
          className="w-4 h-4 transition-transform duration-300 ease-out group-hover:rotate-90"
          aria-hidden="true"
        />
        <span className="hidden sm:inline">Add Product</span>
      </Link>

      <div ref={wrapRef} className="relative">
        <button
          type="button"
          onClick={() => setAvatarMenuOpen((open) => !open)}
          aria-haspopup="menu"
          aria-expanded={avatarMenuOpen}
          aria-label="Account menu"
          className="press min-h-11 min-w-11 rounded-full bg-charcoal text-cream text-sm font-medium flex items-center justify-center hover:-translate-y-px hover:bg-charcoal/85"
        >
          {initial}
        </button>
        <AnimatePresence>
          {avatarMenuOpen && (
            <motion.div
              role="menu"
              initial={{ opacity: 0, scale: 0.94, x: 8, y: -8 }}
              animate={{
                opacity: 1,
                scale: [0.94, 1.03, 1],
                x: [8, -2, 0],
                y: [-8, 2, 0],
              }}
              exit={{ opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.14 } }}
              transition={{ duration: 0.45, ease: EASE, times: [0, 0.6, 1] }}
              style={{ transformOrigin: ORIGIN_TOP_END }}
              className="absolute end-0 top-full mt-2 w-48 rounded-2xl bg-admin-card shadow-admin p-2"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => signOut({ callbackUrl: "/admin/login" })}
                className="press w-full flex items-center gap-2 px-3 min-h-11 rounded-xl text-sm text-charcoal hover:bg-charcoal/5"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Sign Out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
