"use client";

import { SessionProvider } from "next-auth/react";
import { I18nProvider } from "@/i18n/context";
import { LanguageSelector } from "@/components/layout/LanguageSelector";
import { VideoAutoplay } from "@/components/layout/VideoAutoplay";
import { MetaPixel } from "@/components/analytics/MetaPixel";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { CustomerChat } from "@/components/chat/CustomerChat";
import { PageTransition } from "@/components/motion/PageTransition";
import { Cursor } from "@/components/motion/Cursor";
import { ThemeController } from "@/components/theme/theme";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { usePathname } from "next/navigation";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  return (
    <SessionProvider>
      <I18nProvider>
        <LazyMotion features={domAnimation}>
          <MotionConfig reducedMotion="user">
            <ThemeController />
            <LanguageSelector />
            <VideoAutoplay />
            <MetaPixel />
            <GoogleAnalytics />
            <PageTransition wordmark="LYZANE">
              {children}
              {!isAdmin && <Cursor />}
            </PageTransition>
            <CustomerChat />
          </MotionConfig>
        </LazyMotion>
      </I18nProvider>
    </SessionProvider>
  );
}
