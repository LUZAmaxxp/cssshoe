"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BADGE_BOUNCE, EASE, pillSpring } from "@/components/admin/animation";

const navItems = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/chat", label: "Messages" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/landing-images", label: "Landing images" },
];

function isItemActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export function PillNav() {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/conversations", {
          credentials: "include",
        });
        if (!res.ok) {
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

  const badge =
    unread > 0 ? (
      <motion.span
        key={unread}
        aria-label={`${unread} unread conversations`}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [...BADGE_BOUNCE], opacity: 1 }}
        transition={{ duration: 0.55, ease: EASE, times: [0, 0.45, 0.75, 1] }}
        style={{ transformOrigin: "center" }}
        className="ms-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[9px] font-medium text-cream"
      >
        {unread > 9 ? "9+" : unread}
      </motion.span>
    ) : null;

  return (
    <nav
      aria-label="Main"
      className="glass hidden items-center gap-0.5 justify-self-center rounded-full p-[5px] lg:flex"
    >
      {navItems.map((item) => {
        const active = isItemActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`press relative flex h-10 min-h-11 items-center rounded-full px-4 text-sm ${
              active ? "text-charcoal" : "text-charcoal/75 hover:bg-white/50 hover:text-charcoal"
            }`}
          >
            {active && (
              <motion.span
                layoutId="admin-pill"
                aria-hidden="true"
                className="glass-active absolute inset-0 rounded-full"
                transition={pillSpring}
              />
            )}
            <span className="relative z-10 flex items-center">
              {item.label}
              {item.label === "Messages" && badge}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
