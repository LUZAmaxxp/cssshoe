"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import {
  BADGE_BOUNCE,
  EASE,
  EASE_IN,
  ORIGIN_TOP,
  drawerSpring,
  pillSpring,
} from "@/components/admin/animation";

const navItems = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/chat", label: "Messages" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/landing-images", label: "Images" },
];

function isItemActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

interface PillNavProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function PillNav({ mobileOpen, onCloseMobile }: PillNavProps) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);
  const reducedMotion = useReducedMotion() ?? false;

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/conversations", {
          credentials: "include",
        });
        if (!res.ok) {
          // 401 = not authenticated, skip unread count (will show 0)
          if (res.status === 401) return;
          throw new Error(`Request failed: ${res.status}`);
        }
        if (!active) return;
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("Invalid conversations response");
        if (!active) return;
        setUnread(
          data.reduce((sum: number, c: { unreadCount?: number }) => sum + (c.unreadCount || 0), 0)
        );
      } catch (error) {
        console.error("Failed to load unread message count:", error);
      }
    };
    load();
    const interval = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobile();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  const badge =
    unread > 0 ? (
      <motion.span
        key={unread}
        aria-label={`${unread} unread messages`}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [...BADGE_BOUNCE], opacity: 1 }}
        transition={{ duration: 0.55, ease: EASE, times: [0, 0.45, 0.75, 1] }}
        style={{ transformOrigin: "center" }}
        className="min-w-4 h-4 px-1 ms-1 rounded-full bg-burgundy text-cream text-[9px] font-medium flex items-center justify-center"
      >
        {unread > 9 ? "9+" : unread}
      </motion.span>
    ) : null;

  return (
    <>
      <nav
        aria-label="Admin navigation"
        className="hidden md:flex items-center gap-1 rounded-admin-pill bg-admin-card shadow-admin p-1.5 justify-self-center"
      >
        {navItems.map((item) => {
          const active = isItemActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`press relative flex min-h-11 items-center px-2 lg:px-3 xl:px-4 py-2 rounded-admin-pill text-xs lg:text-sm ${
                active
                  ? "text-charcoal"
                  : "text-charcoal/70 hover:bg-charcoal/5 hover:text-charcoal"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-pill"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-admin-pill bg-brass"
                  transition={pillSpring}
                />
              )}
              <span className="relative z-10 flex items-center transition-transform duration-200 ease-out hover:-translate-y-px">
                {item.label}
                {item.label === "Messages" && badge}
              </span>
            </Link>
          );
        })}
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <div className="md:hidden fixed inset-0 z-50">
            <motion.button
              type="button"
              aria-label="Close navigation menu"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
              onClick={onCloseMobile}
              className="absolute inset-0 w-full bg-charcoal/40 cursor-default"
            />
            <motion.nav
              aria-label="Admin navigation"
              style={{ transformOrigin: ORIGIN_TOP }}
              initial={reducedMotion ? false : { opacity: 0, y: -20, x: -6 }}
              animate={{ opacity: 1, y: 0, x: 0 }}
              exit={
                reducedMotion
                  ? { opacity: 1, y: 0, x: 0 }
                  : {
                      opacity: 0,
                      y: -12,
                      x: 0,
                      transition: { duration: 0.18, ease: EASE_IN },
                    }
              }
              transition={reducedMotion ? { duration: 0 } : drawerSpring}
              className="absolute inset-x-0 top-0 bg-admin-card rounded-b-3xl shadow-admin p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-brand text-sm text-charcoal">Lyzane</span>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation menu"
                  className="min-h-11 min-w-11 rounded-full text-charcoal/70 hover:bg-charcoal/5 transition-colors duration-300"
                >
                  <X className="mx-auto w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <ul className="flex flex-col gap-1">
                {navItems.map((item) => {
                  const active = isItemActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        aria-current={active ? "page" : undefined}
                        className={`press relative flex min-h-11 items-center px-4 rounded-2xl text-sm ${
                          active
                            ? "text-charcoal"
                            : "text-charcoal/70 hover:bg-charcoal/5 hover:text-charcoal"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="admin-pill-mobile"
                            aria-hidden="true"
                            className="absolute inset-0 rounded-2xl bg-brass"
                            transition={pillSpring}
                          />
                        )}
                        <span className="relative z-10 flex items-center">
                          {item.label}
                          {item.label === "Messages" && badge}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
