"use client";

import { motion } from "framer-motion";
import { arcRise } from "@/components/admin/animation";

/**
 * A `template` remounts on every navigation inside the dashboard, so this
 * gives each route its own entrance instead of content snapping into place.
 *
 * The entrance travels along an **arc** and overshoots before settling (see
 * `arcRise`), so the page has weight rather than fading in place.
 *
 * The header (Lyzane / PillNav / TopActions) lives in the layout above this,
 * so it stays mounted and the nav pill can slide between items uninterrupted.
 */
export default function DashboardTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <motion.div {...arcRise(0, 0.5)}>{children}</motion.div>;
}
