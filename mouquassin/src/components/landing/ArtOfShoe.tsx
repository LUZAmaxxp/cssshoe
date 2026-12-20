"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useLocale } from "@/i18n/context";

interface ArtOfShoeProps {
  id?: string;
}

/**
 * Section photo. Local asset in /public/images — swap the file (or this
 * constant) and nothing else changes. Falls back to the brand's M monogram
 * if it fails to load.
 */
const ART_OF_SHOE_IMAGE = "/images/artoftheshoe.jpeg";

const ART_OF_SHOE_ALT =
  "Close-up of a handcrafted Lyzane black cap-toe shoe resting on stone";

export function ArtOfShoe({ id }: ArtOfShoeProps) {
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const reduce = useReducedMotion();
  const { t } = useLocale();
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section id={id} ref={ref} className="bg-cream">
      <div className="mx-auto max-w-7xl px-6 py-16 md:px-16 md:py-24 lg:px-24">
        {/* Two columns, vertically centered; stacks text-first until lg.
            flex mirrors automatically under dir=rtl. */}
        <div className="flex flex-col items-center gap-10 lg:flex-row lg:gap-24">
          {/* Text — one idea, one sentence, one button */}
          <motion.div
            initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: reduce ? 0 : 1, ease: [0.25, 0.1, 0.25, 1] }}
            className="w-full lg:flex-none lg:max-w-[420px]"
          >
            <p className="text-[11px] uppercase tracking-[0.3em] text-brass-dark">
              {t("artOfShoe.subtitle")}
            </p>
            <h2 className="mt-6 font-heading text-4xl leading-[1.05] text-charcoal md:text-6xl">
              {t("artOfShoe.title")}
            </h2>
            <p className="mt-6 text-base leading-relaxed text-charcoal/70">
              {t("artOfShoe.body")}
            </p>
            <Link
              href="/shop"
              className="group mt-9 inline-flex items-center gap-2 border border-charcoal px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-charcoal transition-colors duration-300 hover:bg-charcoal hover:text-cream focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
            >
              {t("artOfShoe.cta")}
              <ArrowRight
                aria-hidden="true"
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
              />
            </Link>
          </motion.div>

          {/* Image — single layer, static architecture (no animation) */}
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#e3dbcd] lg:aspect-[16/11] lg:flex-1">
            {imageFailed ? (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center"
              >
                <span className="font-heading text-4xl text-muted-foreground">
                  M
                </span>
              </div>
            ) : (
              <Image
                src={ART_OF_SHOE_IMAGE}
                alt={ART_OF_SHOE_ALT}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                quality={75}
                onError={() => setImageFailed(true)}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
