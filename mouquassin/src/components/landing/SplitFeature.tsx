"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

interface SplitFeatureProps {
  id?: string;
  subtitle?: string;
  title: string;
  /** Optional: the statement variant carries no body copy. */
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  imageSrc?: string;
  imageSide?: "left" | "right";
  variant?: "light" | "dark" | "statement";
  flushEdge?: boolean;
  numeral?: string;
  /** statement variant only: the tracked occasions line under the heading. */
  occasions?: string;
}

export function SplitFeature({
  id,
  subtitle,
  title,
  body,
  ctaLabel = "Our Philosophy +",
  ctaHref = "/shop",
  imageSrc,
  imageSide = "left",
  variant = "light",
  flushEdge = false,
  numeral,
  occasions,
}: SplitFeatureProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const reduce = useReducedMotion();

  const isDark = variant === "dark";
  const imageOnLeft = imageSide === "left";
  const hasImage = !!imageSrc;

  /* ---------------------------------------------------------------------
   * statement — a centered dark section: hairline, heading, occasions,
   * one button. No image, no numeral, no eyebrow (the heading carries the
   * message on its own). Light/dark split behavior above is untouched.
   * ------------------------------------------------------------------- */
  if (variant === "statement") {
    return (
      <section
        id={id}
        ref={ref}
        className="relative flex min-h-[560px] flex-col items-center justify-center overflow-hidden bg-charcoal px-6 py-20 text-center md:py-24"
      >
        {/* Full-bleed photo + charcoal scrim. Decorative: aria-hidden, static
            (images stay static architecture). */}
        <div aria-hidden="true" className="absolute inset-0">
          <Image
            src="/images/builtformoment.jpeg"
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
            quality={85}
          />
          <div className="absolute inset-0 bg-charcoal/60" />
        </div>

        <motion.div
          initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: reduce ? 0 : 1, ease: [0.25, 0.1, 0.25, 1] }}
          className="relative z-10 flex w-full max-w-[760px] flex-col items-center"
        >
          <motion.span
            aria-hidden="true"
            initial={reduce ? { scaleX: 1 } : { scaleX: 0 }}
            animate={isInView ? { scaleX: 1 } : {}}
            transition={{ duration: reduce ? 0 : 1.2, ease: [0.76, 0, 0.24, 1] }}
            className="block h-px w-12 bg-brass"
          />

          <h2 className="mt-8 font-heading text-4xl leading-[1.05] text-cream md:text-6xl">
            {title}
          </h2>

          {occasions && (
            <p className="mt-8 text-xs uppercase tracking-[0.3em] text-cream/60">
              {occasions}
            </p>
          )}

          <a
            href={ctaHref}
            className="group mt-10 inline-flex items-center gap-2 border border-brass px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-brass hover:bg-brass hover:text-charcoal transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2"
          >
            {ctaLabel}
            <ArrowRight
              aria-hidden="true"
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
            />
          </a>
        </motion.div>
      </section>
    );
  }

  return (
    <section
      id={id}
      ref={ref}
      className={`relative min-h-[80vh] flex flex-col ${hasImage ? "md:flex-row" : ""} ${isDark ? "bg-charcoal" : "bg-cream"}`}
    >
      {/* Ghost numeral watermark */}
      {numeral && (
        <span
          className={`absolute top-4 font-heading text-[90px] md:text-[120px] leading-none pointer-events-none select-none z-0 ${
            isDark ? "" : ""
          } ${imageOnLeft ? "right-8 lg:right-16" : "left-8 lg:left-16"}`}
          style={{ color: isDark ? "rgba(242,237,230,0.05)" : "rgba(13,12,10,0.04)" }}
        >
          {numeral}
        </span>
      )}
      {/* Image column */}
      {hasImage && (
        <motion.div
          initial={{ opacity: 0, x: imageOnLeft ? -30 : 30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
          className={`relative flex items-center justify-center p-8 ${
            isDark ? "bg-charcoal" : "bg-cream"
          } ${imageOnLeft ? "order-1" : "order-2"} ${
            flushEdge && !imageOnLeft ? "md:w-[35%] lg:w-[40%]" : "md:w-1/2"
          }`}
        >
          <Image
            src={imageSrc}
            alt={title}
            width={700}
            height={600}
            className="w-[80%] max-w-[420px] h-auto object-contain mix-blend-multiply"
          />
        </motion.div>
      )}

      {/* Text column */}
      <div className={`flex items-center p-6 md:p-12 lg:p-16 ${
        hasImage ? (imageOnLeft ? "order-2" : "order-1") : ""
      } ${hasImage ? (flushEdge && !imageOnLeft ? "md:w-[65%] lg:w-[60%]" : "md:w-1/2") : "w-full"}`}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
          className="max-w-md"
        >
          {subtitle && (
            <p className={`text-[11px] tracking-[0.3em] uppercase mb-4 ${
              isDark ? "text-brass" : "text-brass"
            }`}>
              {subtitle}
            </p>
          )}

          <h2
            className={`text-3xl md:text-4xl lg:text-5xl font-heading leading-[1.1] mb-6 ${
              isDark ? "text-cream" : "text-charcoal"
            }`}
          >
            {title}
          </h2>

          {body && (
            <p
              className={`text-sm md:text-base leading-relaxed mb-8 ${
                isDark ? "" : "text-muted-foreground"
              }`}
              style={isDark ? { color: "rgba(242,237,230,0.55)" } : undefined}
            >
              {body}
            </p>
          )}

          <a
            href={ctaHref}
            className={`inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase transition-colors duration-300 group ${
              isDark
                ? "text-cream/70 hover:text-brass"
                : "text-charcoal/70 hover:text-brass"
            }`}
          >
            {ctaLabel}
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </a>
        </motion.div>
      </div>
    </section>
  );
}