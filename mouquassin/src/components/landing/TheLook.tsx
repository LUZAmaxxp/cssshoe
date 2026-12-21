"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@/i18n/context";
import { LandingImage } from "@/components/landing/LandingImage";
import { LANDING_LOOK_CONTENT } from "@/lib/landing-content";

const EASE = [0.25, 0.1, 0.25, 1] as const;

export function TheLook() {
  const { t, dir } = useLocale();
  const reduce = useReducedMotion() ?? false;
  const startX = dir === "rtl" ? 40 : -40;
  const content = LANDING_LOOK_CONTENT;

  return (
    <section id="the-look" className="relative overflow-hidden bg-cream py-24 md:py-32">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -end-6 -translate-y-1/2 select-none font-heading text-[300px] leading-none text-charcoal/5 md:text-[520px] lg:-end-14"
      >
        L
      </span>

      <div className="relative mx-auto flex max-w-[1400px] flex-col items-center gap-10 px-6 md:px-12 lg:flex-row lg:justify-center lg:gap-16 xl:gap-30">
        <motion.div
          className="relative aspect-[4/5] w-full max-w-[420px] overflow-hidden bg-secondary lg:h-[520px] lg:w-[420px] lg:max-w-none lg:shrink-0"
          initial={reduce ? false : { x: startX }}
          whileInView={{ x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: reduce ? 0 : 1, ease: EASE }}
        >
          <LandingImage
            src={content.image}
            alt={t(content.altKey)}
            sizes="(max-width: 1024px) 100vw, 420px"
            priority
            monogramClassName="text-5xl"
          />
        </motion.div>

        <motion.div
          className="w-full max-w-[360px] lg:shrink-0"
          initial={reduce ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: reduce ? 0 : 1, delay: reduce ? 0 : 0.15, ease: EASE }}
        >
          <p className="text-[11px] uppercase tracking-[0.3em] text-brass-dark">
            {t("theLook.eyebrow")}
          </p>
          <h2 className="mt-6 font-heading text-5xl leading-[1.05] text-charcoal">
            {t("theLook.title")}
          </h2>
          {content.handle ? (
            <p className="mt-5 text-sm text-muted-foreground" dir="ltr">
              {content.handle}
            </p>
          ) : null}
          <Link
            href={content.href}
            className="group mt-9 inline-flex items-center gap-2 bg-charcoal px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-cream transition-colors duration-300 hover:bg-charcoal/85 focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 motion-reduce:transition-none"
          >
            {t("theLook.cta")}
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1 motion-reduce:transition-none"
            />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
