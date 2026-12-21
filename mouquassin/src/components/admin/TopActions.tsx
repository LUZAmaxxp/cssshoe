"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Plus } from "lucide-react";
import { EASE, ORIGIN_TOP_END } from "@/components/admin/animation";

export function TopActions() {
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

  const initial = (session?.user?.name || session?.user?.email || "A")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="glass flex items-center gap-2 justify-self-end rounded-full p-[5px]">
      <Link
        href="/admin/products/new"
        aria-label="Add product"
        className="press group inline-flex min-h-11 items-center gap-2 rounded-full bg-burgundy px-4 text-sm text-cream hover:bg-charcoal"
      >
        <Plus
          className="h-4 w-4 transition-transform duration-300 ease-out group-hover:rotate-90"
          aria-hidden="true"
        />
        <span className="hidden sm:inline">Add product</span>
      </Link>

      <div ref={wrapRef} className="relative">
        <button
          type="button"
          onClick={() => setAvatarMenuOpen((open) => !open)}
          aria-haspopup="menu"
          aria-expanded={avatarMenuOpen}
          aria-label="Account menu"
          className="press flex h-9 w-9 min-h-11 min-w-11 items-center justify-center rounded-full bg-charcoal text-sm font-medium text-cream hover:bg-charcoal/85"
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
              className="glass absolute end-0 top-full mt-2 w-48 rounded-2xl p-2"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => signOut({ callbackUrl: "/admin/login" })}
                className="press flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm text-charcoal hover:bg-white/50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
