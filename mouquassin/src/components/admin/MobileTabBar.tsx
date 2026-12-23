"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Ellipsis, House, MessageSquare, Package, ShoppingBag } from "lucide-react";
import { BADGE_BOUNCE, EASE, pillSpring } from "@/components/admin/animation";
import { MoreSheet } from "@/components/admin/MoreSheet";

const tabs = [
  { href: "/admin", label: "Overview", icon: House },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/chat", label: "Messages", icon: MessageSquare },
  { href: "/admin/products", label: "Products", icon: Package },
] as const;

function isItemActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export function MobileTabBar() {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/conversations", { credentials: "include" });
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !Array.isArray(data)) return;
        setUnread(
          data.reduce((sum: number, c: { unreadCount?: number }) => sum + (c.unreadCount || 0), 0)
        );
      } catch {
        /* ignore */
      }
    };
    load();
    const interval = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const moreActive =
    pathname.startsWith("/admin/analytics") ||
    pathname.startsWith("/admin/reviews") ||
    pathname.startsWith("/admin/landing-images");

  const badge =
    unread > 0 ? (
      <motion.span
        key={unread}
        aria-label={`${unread} unread conversations`}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [...BADGE_BOUNCE], opacity: 1 }}
        transition={{ duration: 0.55, ease: EASE, times: [0, 0.45, 0.75, 1] }}
        style={{ transformOrigin: "center" }}
        className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[9px] font-medium text-cream"
      >
        {unread > 9 ? "9+" : unread}
      </motion.span>
    ) : null;

  return (
    <>
      <nav
        aria-label="Mobile admin navigation"
        className="glass fixed inset-x-4 z-40 flex h-[72px] items-center justify-between gap-1 rounded-full p-1.5 lg:hidden"
        style={{ bottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
      >
        {tabs.map((tab) => {
          const active = isItemActive(pathname, tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className="relative flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded-full px-2 text-charcoal"
            >
              {active && (
                <motion.span
                  layoutId="admin-tab-pill"
                  aria-hidden="true"
                  className="glass-active absolute inset-0 rounded-full"
                  transition={pillSpring}
                />
              )}
              <span className="relative z-10 flex flex-col items-center gap-1">
                <span className="relative">
                  <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                  {tab.href === "/admin/chat" && badge}
                </span>
                <span className="text-[11px] leading-none">{tab.label}</span>
              </span>
            </Link>
          );
        })}

        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          aria-label="More"
          onClick={() => setMoreOpen(true)}
          className="relative flex min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-1 rounded-full px-2 text-charcoal"
        >
          {moreActive && (
            <motion.span
              layoutId="admin-tab-pill"
              aria-hidden="true"
              className="glass-active absolute inset-0 rounded-full"
              transition={pillSpring}
            />
          )}
          <span className="relative z-10 flex flex-col items-center gap-1">
            <Ellipsis className="h-[22px] w-[22px]" aria-hidden="true" />
            <span className="text-[11px] leading-none">More</span>
          </span>
        </button>
      </nav>
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </>
  );
}
