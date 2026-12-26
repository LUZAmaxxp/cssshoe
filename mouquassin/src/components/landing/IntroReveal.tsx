"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import Image from "next/image";

interface IntroRevealProps {
  children: React.ReactNode;
}

const SEEN_KEY = "lyzane_seen_intro";
const INTRO_DURATION_MS = 700;

export function IntroReveal({ children }: IntroRevealProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    if (reduceMotion) return;

    let seen = false;
    try {
      seen = window.sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) return;

    try {
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Ignore storage failures; showing the intro once is still acceptable.
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShowIntro(true);
    const timer = window.setTimeout(() => {
      setShowIntro(false);
    }, INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <>
      <AnimatePresence>
        {showIntro && !reduceMotion && (
          <motion.div
            key="intro"
            initial={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{
              duration: 0.7,
              ease: [0.76, 0, 0.24, 1],
            }}
            className="fixed inset-0 z-[100] bg-charcoal"
          >
            {/* Mobile: logo centered on dark background */}
            <div className="flex h-full w-full flex-col items-center justify-center md:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, ease: [0.25, 0.1, 0.25, 1] }}
                className="flex flex-col items-center"
              >
                <Image
                  src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804013/lyzane/logo1v1.png"
                  alt="Lyzane"
                  width={80}
                  height={80}
                  className="mb-4 h-16 w-16"
                  priority
                />
                <Image
                  src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804014/lyzane/title-nobg.png"
                  alt="Lyzane"
                  width={400}
                  height={80}
                  className="h-auto w-48"
                  priority
                />
              </motion.div>
            </div>

            {/* Desktop: image background */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, ease: [0.25, 0.1, 0.25, 1] }}
              className="relative hidden h-full w-full md:block"
            >
              <Image
                src="/images/intro.PNG"
                alt="Lyzane"
                fill
                className="object-cover"
                priority
                quality={72}
                sizes="100vw"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(to bottom, rgba(13,12,10,0.18) 0%, rgba(13,12,10,0.35) 100%)",
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </>
  );
}
