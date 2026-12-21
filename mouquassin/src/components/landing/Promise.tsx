"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useLocale } from "@/i18n/context";
import { LandingImage } from "@/components/landing/LandingImage";
import { LANDING_PROMISE_CONTENT } from "@/lib/landing-content";

const EASE = [0.25, 0.1, 0.25, 1] as const;
const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "212631604905";

const BENEFITS = [
  { key: "delivery", href: null },
  { key: "returns", href: null },
  { key: "handStitched", href: null },
  { key: "whatsapp", href: `https://wa.me/${WHATSAPP_NUMBER}` },
] as const;

export function Promise() {
  const { t } = useLocale();
  const reduce = useReducedMotion() ?? false;

  return (
    <section id="promise" className="bg-cream py-24 md:py-32">
      <div className="mx-auto max-w-[1400px] px-6 md:px-12">
        <h2 className="font-heading text-4xl text-charcoal" style={{ textAlign: "center" }}>
          {t("promise.title")}
        </h2>

        <div className="mt-14 grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_520px] xl:items-center xl:gap-10">
          <motion.div
            className="order-first xl:order-last"
            initial={reduce ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: reduce ? 0 : 1, ease: EASE }}
          >
            <div className="relative aspect-[3/2] w-full overflow-hidden bg-secondary xl:h-[340px] xl:w-[520px]">
              <LandingImage
                src={LANDING_PROMISE_CONTENT.image}
                alt={t(LANDING_PROMISE_CONTENT.altKey)}
                sizes="(max-width: 1280px) 100vw, 520px"
                priority
                monogramClassName="text-5xl"
              />
            </div>
          </motion.div>

          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:order-first">
            {BENEFITS.map((benefit, index) => {
              const title = t(`promise.benefits.${benefit.key}.title`);
              const body = t(`promise.benefits.${benefit.key}.body`);

              return (
                <motion.li
                  key={benefit.key}
                  initial={reduce ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{
                    duration: reduce ? 0 : 1,
                    delay: reduce ? 0 : index * 0.1,
                    ease: EASE,
                  }}
                >
                  {benefit.href ? (
                    <a
                      href={benefit.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block h-full border border-border bg-admin-card p-8 transition-colors duration-300 hover:border-charcoal focus-visible:outline-2 focus-visible:outline-brass focus-visible:outline-offset-2 motion-reduce:transition-none"
                    >
                      <h3 className="font-heading text-[22px] leading-snug text-charcoal">
                        {title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
                    </a>
                  ) : (
                    <div className="h-full border border-border bg-admin-card p-8 transition-colors duration-300 hover:border-charcoal motion-reduce:transition-none">
                      <h3 className="font-heading text-[22px] leading-snug text-charcoal">
                        {title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
                    </div>
                  )}
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
