"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { ArrowRight } from "lucide-react";
import { useLocale } from "@/i18n/context";
import { Parallax } from "@/components/motion/Parallax";
import { MagneticButton } from "@/components/motion/MagneticButton";

export function HeroCarousel() {
  const { t } = useLocale();
  const reduce = useReducedMotion() ?? false;

  return (
    <section className="relative h-[100dvh] overflow-hidden bg-charcoal">
      <Parallax layer="media" className="absolute inset-0 z-0 bg-charcoal">
        <video
          autoPlay
          loop
          muted
          playsInline
          controls={false}
          disablePictureInPicture
          preload="auto"
          poster="https://res.cloudinary.com/dzrsbjdma/video/upload/so_0,q_auto,f_jpg/v1784844238/lyzane/hero-video.jpg"
          className="h-full w-full object-cover object-[center_70%]"
        >
          <source
            src="https://res.cloudinary.com/dzrsbjdma/video/upload/q_auto:eco,f_auto,vc_auto/v1784844238/lyzane/hero-video.mp4"
            type="video/mp4"
          />
        </video>
      </Parallax>

      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(13,12,10,0.75) 0%, rgba(13,12,10,0.2) 50%, transparent 80%)",
        }}
      />

      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 md:px-8">
        <div className="text-center">
          <h1 className="sr-only">Lyzane - Handcrafted Luxury Shoes</h1>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: [0.25, 0.1, 0.25, 1] }}
            className="flex justify-center"
          >
            <Image
              src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804014/lyzane/title-nobg.png"
              alt="Lyzane"
              width={400}
              height={80}
              className="h-10 md:h-20 lg:h-[120px] w-auto"
              priority
              fetchPriority="high"
            />
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1 }}
            className="mt-6"
          >
            <MagneticButton>
              <TransitionLink
                href="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 border border-brass text-brass text-[11px] tracking-[0.2em] uppercase hover:bg-brass hover:text-charcoal transition-colors duration-300 group focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
              >
                {t("hero.exploreCollection")}
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </TransitionLink>
            </MagneticButton>
          </motion.div>
        </div>
      </div>
      <span className="lz-cue absolute bottom-8 left-1/2 z-[3] hidden h-[88px] w-px -translate-x-1/2 bg-brass/80 md:block" aria-hidden="true" />
    </section>
  );
}
