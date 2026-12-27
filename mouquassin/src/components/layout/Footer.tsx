"use client";

import Link from "next/link";
import Image from "next/image";
import { useLocale } from "@/i18n/context";
import { assets } from "@/lib/assets";

export function Footer() {
  const { t } = useLocale();

  return (
    <footer className="border-t border-border bg-charcoal md:bg-cream">
      <div className="mx-auto max-w-[1400px] px-6 py-16 md:px-12 md:py-24">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 md:gap-12">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-1">
            <Image
              src={assets.logo}
              alt="Lyzane"
              width={100}
              height={35}
              className="h-8 w-auto mb-3"
            />
            <p className="text-[10px] tracking-[0.3em] uppercase text-cream/50 md:text-muted-foreground mb-3">
              {t("footer.tagline")}
            </p>
            <p className="text-sm text-cream/60 md:text-muted-foreground leading-relaxed">
              {t("footer.description")}
            </p>
          </div>

          {/* Shop column */}
          <div>
            <h2 className="text-[10px] tracking-[0.15em] uppercase font-sans font-normal text-cream md:text-charcoal mb-3">
              {t("footer.shop.title")}
            </h2>
            <div className="flex flex-col items-start gap-1">
              <Link
                href="/shop"
                className="flex min-h-11 items-center text-xs text-cream/60 transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal no-underline"
              >
                {t("footer.shop.allProducts")}
              </Link>
              <Link
                href="/shop?category=loafers"
                className="flex min-h-11 items-center text-xs text-cream/60 transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal no-underline"
              >
                {t("footer.shop.loafers")}
              </Link>
              <Link
                href="/shop?category=oxfords"
                className="flex min-h-11 items-center text-xs text-cream/60 transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal no-underline"
              >
                {t("footer.shop.oxfords")}
              </Link>
            </div>
          </div>

          {/* Help column */}
          <div>
            <h2 className="text-[10px] tracking-[0.15em] uppercase font-sans font-normal text-cream md:text-charcoal mb-3">
              {t("footer.help.title")}
            </h2>
            <div className="flex flex-col items-start gap-1">
              <Link
                href="/#philosophy"
                className="flex min-h-11 items-center text-xs text-cream/60 transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal no-underline"
              >
                {t("footer.help.ourStory")}
              </Link>
              <Link
                href="/checkout"
                className="flex min-h-11 items-center text-xs text-cream/60 transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal no-underline"
              >
                {t("footer.help.placeOrder")}
              </Link>
              <p className="flex min-h-11 items-center text-xs text-cream/60 md:text-muted-foreground">
                {t("footer.help.shipping")}
              </p>
            </div>
          </div>

          {/* Stay Connected column */}
          <div className="col-span-2 md:col-span-1">
            <h2 className="text-[10px] tracking-[0.15em] uppercase font-sans font-normal text-cream md:text-charcoal mb-3">
              {t("footer.connected.title")}
            </h2>
            <p className="text-xs text-cream/60 md:text-muted-foreground mb-4">
              {t("footer.connected.subscribe")}
            </p>
            <div className="flex gap-2 mb-6">
              <input
                type="email"
                placeholder={t("footer.connected.emailPlaceholder")}
                className="min-h-11 flex-1 border border-cream/20 bg-transparent px-3 py-2 text-base text-cream placeholder:text-cream/40 transition-colors focus:border-focus focus:outline-none md:border-border md:text-xs md:text-charcoal md:placeholder:text-muted-foreground"
              />
              <button
                className="min-h-11 bg-cream px-4 py-2 text-[10px] uppercase tracking-[0.15em] text-charcoal transition-colors hover:bg-brass hover:text-charcoal focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 md:bg-charcoal md:text-cream"
                aria-label={t("footer.connected.subscribeButton")}
              >
                {t("footer.connected.subscribeButton")}
              </button>
            </div>
            <div className="flex gap-4">
              <a
                href="https://www.instagram.com/lyzane.ma?igsh=Y3l1dHFweXY0MGJz&utm_source=qr"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-xs text-cream/60 no-underline transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal"
              >
                Instagram
              </a>
              <a
                href="https://www.facebook.com/share/1BvUC9CRxt/?mibextid=wwXIfr"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center text-xs text-cream/60 no-underline transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-cream/10 md:border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] tracking-[0.15em] uppercase text-cream/40 md:text-muted-foreground">
            &copy; {new Date().getFullYear()} Lyzane. {t("footer.copyright")}
          </p>
          <div className="flex gap-6">
            <a
              href="#"
              className="inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.15em] text-cream/40 no-underline transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal"
            >
              {t("footer.privacy")}
            </a>
            <a
              href="#"
              className="inline-flex min-h-11 items-center text-[10px] uppercase tracking-[0.15em] text-cream/40 no-underline transition-colors hover:text-cream md:text-muted-foreground md:hover:text-charcoal"
            >
              {t("footer.terms")}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
