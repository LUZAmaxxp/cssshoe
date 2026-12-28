"use client";

import Link from "next/link";
import { type ComponentProps, type MouseEvent } from "react";
import { usePageTransition } from "./PageTransition";

type Props = ComponentProps<typeof Link> & { href: string };

/**
 * A <Link> that plays the curtain. Drop-in replacement; every prop passes through.
 *
 * It leaves the real href on the anchor, so middle-click, cmd-click, "open in new
 * tab" and crawlers all behave exactly as before — the curtain only runs on a
 * plain left-click with no modifier key.
 */
export function TransitionLink({ href, onClick, ...rest }: Props) {
  const { navigate } = usePageTransition();

  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (rest.target === "_blank") return;
    if (!href.startsWith("/")) return;
    e.preventDefault();
    navigate(href);
  };

  return <Link href={href} onClick={handle} {...rest} />;
}
