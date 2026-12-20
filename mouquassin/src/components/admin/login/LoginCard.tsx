"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale } from "@/i18n/context";
import { SignInForm } from "./SignInForm";
import { Sphere } from "./Sphere";

const SWEEP_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const PANEL_TEXT_START_DELAY = 0.7;
const PANEL_TEXT_STAGGER = 0.08;
const PANEL_TEXT_DURATION = 0.5;
const FORM_DELAY = 0.9;
const FOCUS_DELAY = FORM_DELAY + PANEL_TEXT_DURATION + 0.15;

const STATE_A_RADIUS = "0 48% 42% 0 / 0 60% 40% 0";
const STATE_A_RADIUS_RTL = "48% 0 0 42% / 60% 0 0 40%";
const PANEL_BACKGROUND = "linear-gradient(160deg, #1f1a15, #0d0c0a 65%)";

interface RiseProps {
  delay: number;
  reducedMotion: boolean;
  children: React.ReactNode;
  className?: string;
}

function Rise({ delay, reducedMotion, children, className }: RiseProps) {
  if (reducedMotion) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: PANEL_TEXT_DURATION, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface SphereRiseProps {
  size: number;
  className: string;
  delay: number;
  reducedMotion: boolean;
}

function SphereRise({ size, className, delay, reducedMotion }: SphereRiseProps) {
  if (reducedMotion) {
    return <Sphere size={size} className={className} />;
  }
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: PANEL_TEXT_DURATION, delay }}
    >
      <Sphere size={size} />
    </motion.div>
  );
}

export function LoginCard() {
  const reducedMotion = useReducedMotion() ?? false;
  const { dir } = useLocale();
  const isRtl = dir === "rtl";

  const radius = isRtl ? STATE_A_RADIUS_RTL : STATE_A_RADIUS;

  // Entrance: the panel starts covering the full card and shrinks to State A.
  const panelAnimate = isRtl
    ? { left: ["0%", "54%"], width: ["100%", "46%"], borderRadius: ["0", radius] }
    : { left: ["0%", "0%"], width: ["100%", "46%"], borderRadius: ["0", radius] };
  const panelTransition = { duration: 1, ease: SWEEP_EASE };

  // State A position (where the card settles in entrance mode).
  const panelStateAStyle = isRtl
    ? { left: "54%", width: "46%", borderRadius: STATE_A_RADIUS_RTL }
    : { left: "0%", width: "46%", borderRadius: STATE_A_RADIUS };

  const formColumnLeft = isRtl ? "calc(27% - 160px)" : "calc(73% - 160px)";

  useEffect(() => {
    if (reducedMotion) {
      document.getElementById("login-email")?.focus();
      return;
    }
    const timer = setTimeout(() => {
      document.getElementById("login-email")?.focus();
    }, FOCUS_DELAY);
    return () => clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <div className="admin-shell min-h-dvh flex items-center justify-center bg-background p-4">
      {/* Desktop card */}
      <div className="hidden md:block relative w-full max-w-[1040px] h-[600px] rounded-[28px] overflow-hidden bg-admin-card shadow-[0_30px_80px_rgba(13,12,10,0.18)]">
        {/* Sweeping panel */}
        <motion.div
          className="absolute top-0 bottom-0"
          style={{
            background: PANEL_BACKGROUND,
            ...(reducedMotion ? panelStateAStyle : undefined),
          }}
          animate={reducedMotion ? undefined : panelAnimate}
          transition={reducedMotion ? undefined : panelTransition}
        >
          {/* Panel content */}
          <div className="absolute top-0 left-0 w-[380px] p-8">
            <Rise delay={PANEL_TEXT_START_DELAY} reducedMotion={reducedMotion} className="mb-2">
              <p className="font-brand text-[15px] text-cream">Lyzane</p>
            </Rise>
            <Rise delay={PANEL_TEXT_START_DELAY + PANEL_TEXT_STAGGER} reducedMotion={reducedMotion}>
              <p className="text-[11px] tracking-[0.3em] uppercase text-brass">Manager portal</p>
            </Rise>
            <Rise
              delay={PANEL_TEXT_START_DELAY + PANEL_TEXT_STAGGER * 2}
              reducedMotion={reducedMotion}
            >
              <h1 className="font-heading text-4xl lg:text-5xl leading-[1.05] text-cream">
                Welcome back
              </h1>
            </Rise>
          </div>

          {/* Spheres */}
          <SphereRise
            size={210}
            className="absolute bottom-0 left-0"
            delay={PANEL_TEXT_START_DELAY + PANEL_TEXT_STAGGER * 4}
            reducedMotion={reducedMotion}
          />
          <SphereRise
            size={130}
            className="absolute bottom-[-40px] left-[216px]"
            delay={PANEL_TEXT_START_DELAY + PANEL_TEXT_STAGGER * 5}
            reducedMotion={reducedMotion}
          />
        </motion.div>

        {/* Form column */}
        <div className="absolute w-80" style={{ top: 130, left: formColumnLeft }}>
          <Rise delay={FORM_DELAY} reducedMotion={reducedMotion}>
            <SignInForm />
          </Rise>
        </div>
      </div>

      {/* Mobile card */}
      <div className="md:hidden relative w-full max-w-[480px] h-auto min-h-[640px] rounded-3xl overflow-hidden bg-admin-card shadow-[0_30px_80px_rgba(13,12,10,0.18)]">
        {/* Top band */}
        <div
          className="relative h-[220px]"
          style={{ background: "linear-gradient(160deg, #1f1a15, #0d0c0a 65%)" }}
        >
          <div className="absolute top-0 left-0 w-[380px] p-6">
            <p className="font-brand text-[15px] text-cream">Lyzane</p>
            <p className="text-[11px] tracking-[0.3em] uppercase text-brass">Manager portal</p>
            <h1 className="font-heading text-4xl leading-[1.05] text-cream">Welcome back</h1>
          </div>
          <Sphere size={130} className="absolute bottom-0 right-0" />
        </div>
        {/* Form below, full width, px-6 */}
        <div className="p-6">
          <SignInForm />
        </div>
      </div>
    </div>
  );
}
