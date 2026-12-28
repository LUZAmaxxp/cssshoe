"use client";

import Link from "next/link";
import { TransitionLink } from "@/components/motion/TransitionLink";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { Menu, X, ShoppingBag, User, Globe } from "lucide-react";
import { useCartStore } from "@/stores/cart";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { SearchModal } from "@/components/layout/SearchModal";
import { useLocale } from "@/i18n/context";
import { locales, localeMetadata } from "@/i18n/config";
import { assets } from "@/lib/assets";

function useCartHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useCartStore.persist.onFinishHydration(() => onChange()),
    () => useCartStore.persist.hasHydrated(),
    () => false
  );
}

export function Navbar({ alwaysSolid = false }: { alwaysSolid?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [heroWordOn, setHeroWordOn] = useState(false);
  const pathname = usePathname();
  const totalItemsCount = useCartStore((s) => s.totalItems());
  const cartHydrated = useCartHydrated();
  const { locale, setLocale, t } = useLocale();
  const navRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const [prevCount, setPrevCount] = useState(totalItemsCount);
  const [badgeBump, setBadgeBump] = useState(0);
  if (cartHydrated && prevCount !== totalItemsCount) {
    setPrevCount(totalItemsCount);
    setBadgeBump((b) => b + 1);
  }

  useEffect(() => {
    if (alwaysSolid) return;
    let solid = false;
    const handleScroll = () => {
      // Keep navbar transparent through hero; use hysteresis to avoid boundary flicker.
      const enter = Math.max(window.innerHeight - 72, 120);
      const exit = Math.max(window.innerHeight - 140, 80);
      const y = window.scrollY;
      const next = solid ? y > exit : y > enter;
      if (next !== solid) {
        solid = next;
        setScrolled(next);
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [alwaysSolid]);

  useEffect(() => {
    const handleClick = () => setLangOpen(false);
    if (langOpen) {
      document.addEventListener("click", handleClick);
      return () => document.removeEventListener("click", handleClick);
    }
  }, [langOpen]);

  useEffect(() => {
    if (pathname !== "/") return;
    let raf = 0;
    let obs: MutationObserver | null = null;
    const check = () => {
      raf = 0;
      const el = document.querySelector<HTMLElement>(".lzh-word");
      if (!el) {
        setHeroWordOn(false);
        return;
      }
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const on =
        cs.visibility !== "hidden" &&
        Number(cs.opacity) > 0.02 &&
        r.bottom > 0 &&
        r.top < window.innerHeight;
      setHeroWordOn(on);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    const attach = () => {
      obs?.disconnect();
      const el = document.querySelector<HTMLElement>(".lzh-word");
      if (el) {
        obs = new MutationObserver(schedule);
        obs.observe(el, { attributes: true, attributeFilter: ["style"] });
      }
    };
    attach();
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const retry = window.setTimeout(() => {
      attach();
      schedule();
    }, 600);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(retry);
      obs?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const isSolid = alwaysSolid || scrolled;
  const mobileGlass =
    isSolid || menuOpen
      ? "bg-charcoal/88 border-cream/12 shadow-[0_8px_32px_rgba(0,0,0,0.22)]"
      : "bg-charcoal/35 border-cream/14 shadow-[0_8px_24px_rgba(0,0,0,0.12)]";

  const navLinks = [
    { href: "/shop", label: t("nav.shop") },
    { href: "/#made", label: t("nav.ourStory") },
    { href: "/craft", label: t("nav.craft") },
    { href: "/shop", label: t("nav.journal") },
  ];

  return (
    <>
      <nav className="fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-0 md:pt-0">
        <div ref={navRef} className="mx-auto max-w-[1400px] md:max-w-none">
          {/* Desktop bar */}
          <div className="relative hidden md:block">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 border-b border-cream/10 bg-charcoal transition-opacity duration-500 ${isSolid ? "opacity-100" : "opacity-0"}`}
            />
            <div className="container relative mx-auto flex h-20 items-center justify-between px-8">
              <Link
                href="/"
                className={`flex items-center gap-1.5 ${heroWordOn && pathname === "/" ? "invisible pointer-events-none" : ""}`}
              >
                <Image
                  src={assets.logo}
                  alt="Lyzane"
                  width={120}
                  height={40}
                  className="h-8 w-auto"
                  priority
                />
                <Image
                  src={assets.wordmark}
                  alt="Lyzane"
                  width={250}
                  height={50}
                  className="h-6 w-auto"
                  priority
                />
              </Link>

              <div className="flex items-center gap-8 text-[11px] text-cream/70">
                {navLinks.map((link) => (
                  <TransitionLink
                    key={link.label + link.href}
                    href={link.href}
                    className="lz-sweep inline-flex min-h-11 items-center text-cream/70 transition-colors hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                  >
                    {link.label}
                  </TransitionLink>
                ))}
              </div>

              <div className="flex items-center gap-3 text-cream/70">
                <SearchModal />
                <button
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-cream/[0.08] hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                  aria-label={t("nav.account")}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setLangOpen(!langOpen);
                    }}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[11px] transition-colors hover:bg-cream/[0.08] hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    aria-label={t("nav.language")}
                    aria-haspopup="menu"
                    aria-expanded={langOpen}
                  >
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    {locale.toUpperCase()}
                  </button>
                  {langOpen && (
                    <div className="absolute right-0 top-full mt-2 min-w-[100px] border border-cream/10 bg-charcoal py-1">
                      {locales.map((loc) => (
                        <button
                          key={loc}
                          onClick={() => {
                            setLocale(loc);
                            setLangOpen(false);
                          }}
                          className={`flex min-h-11 w-full items-center px-3 text-left text-[11px] transition-colors ${locale === loc ? "text-brass" : "text-cream/70 hover:text-cream"}`}
                          role="menuitemradio"
                          aria-checked={locale === loc}
                        >
                          {localeMetadata[loc].name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setCartOpen(true)}
                  data-cart-target="desktop"
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-cream/[0.08] hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                  aria-label={t("nav.cart")}
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  {cartHydrated && totalItemsCount > 0 && (
                    <motion.span
                      key={`${totalItemsCount}-${badgeBump}`}
                      initial={reduceMotion || badgeBump === 0 ? false : { scale: 1.4 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
                      className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-burgundy text-[9px] text-white"
                    >
                      {totalItemsCount}
                    </motion.span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile pill */}
          <div
            className={`md:hidden rounded-full border transition-[background-color,border-color,box-shadow] duration-500 ${mobileGlass}`}
          >
            <div className="flex h-14 items-center justify-between px-4">
              <Link
                href="/"
                className={`flex min-w-0 items-center gap-1.5 ${heroWordOn && pathname === "/" ? "invisible pointer-events-none" : ""}`}
                onClick={() => setMenuOpen(false)}
              >
                <Image
                  src={assets.logo}
                  alt="Lyzane"
                  width={120}
                  height={40}
                  className="h-7 w-auto"
                  priority
                />
                <Image
                  src={assets.wordmark}
                  alt="Lyzane"
                  width={250}
                  height={50}
                  className="h-5 w-auto max-[360px]:hidden"
                  priority
                />
              </Link>

              <div className="flex items-center gap-1 text-cream/80">
                <button
                  onClick={() => setCartOpen(true)}
                  data-cart-target="mobile"
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-cream/[0.08] hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                  aria-label={t("nav.cart")}
                >
                  <ShoppingBag className="h-[18px] w-[18px]" aria-hidden="true" />
                  {cartHydrated && totalItemsCount > 0 && (
                    <motion.span
                      key={`${totalItemsCount}-${badgeBump}`}
                      initial={reduceMotion || badgeBump === 0 ? false : { scale: 1.4 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
                      className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[9px] leading-none text-white"
                    >
                      {totalItemsCount}
                    </motion.span>
                  )}
                </button>
                <button
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-cream/[0.08] hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label={menuOpen ? t("nav.closeMenu") : t("nav.openMenu")}
                  aria-expanded={menuOpen}
                >
                  {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile dropdown panel */}
          <div
            className={`md:hidden overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              menuOpen
                ? "mt-2 max-h-[520px] opacity-100"
                : "pointer-events-none mt-0 max-h-0 opacity-0"
            }`}
          >
            <div className="rounded-[24px] border border-cream/12 bg-charcoal/72 px-4 py-4 shadow-[0_16px_40px_rgba(0,0,0,0.24)] backdrop-blur-md">
              <div className="pb-4">
                <SearchModal />
              </div>
              <div className="space-y-1 border-t border-cream/10 pt-3">
                {navLinks.map((link) => (
                  <TransitionLink
                    key={link.label + link.href + "m"}
                    href={link.href}
                    className="flex min-h-11 items-center rounded-xl px-2 py-3 text-[11px] text-cream/75 transition-colors hover:bg-cream/5 hover:text-cream focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </TransitionLink>
                ))}
              </div>
              <div className="mt-3 border-t border-cream/10 pt-4">
                <p className="px-2 text-[10px] text-cream/40">{t("nav.language")}</p>
                <div className="mt-3 flex flex-wrap gap-2 px-2">
                  {locales.map((loc) => (
                    <button
                      key={loc}
                      onClick={() => {
                        setLocale(loc);
                        setMenuOpen(false);
                      }}
                      className={`min-h-11 rounded-full border px-3 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 ${
                        locale === loc
                          ? "border-brass/40 bg-brass/10 text-brass"
                          : "border-cream/12 text-cream/70 hover:border-cream/25 hover:text-cream"
                      }`}
                    >
                      {localeMetadata[loc].name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
