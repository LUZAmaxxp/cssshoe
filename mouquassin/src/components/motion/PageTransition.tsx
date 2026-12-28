"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

type Phase = "idle" | "covering" | "revealing" | "reset";

const Ctx = createContext<{ navigate: (href: string) => void; busy: boolean }>({
  navigate: () => {},
  busy: false,
});

export const usePageTransition = () => useContext(Ctx);

const COVER_MS = 900;
const REVEAL_MS = 900;
const HOLD_MS = 120;

export function PageTransition({ children }: { children: ReactNode; wordmark?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduced = usePrefersReducedMotion();

  const [phase, setPhase] = useState<Phase>("idle");
  const pending = useRef<string | null>(null);
  const guard = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigate = useCallback(
    (href: string) => {
      if (!href) return;
      const targetPath = href.split(/[?#]/)[0] || "/";
      // Same path (only query/hash differs): navigate without a curtain, otherwise
      // pathname never changes and the curtain gets stuck until its safety timer.
      if (targetPath === pathname) {
        router.push(href);
        return;
      }
      if (reduced || phase !== "idle") {
        router.push(href);
        return;
      }
      pending.current = href;
      setPhase("covering");
      setTimeout(() => router.push(href), COVER_MS);
      guard.current = setTimeout(() => {
        pending.current = null;
        setPhase("revealing");
      }, COVER_MS * 5);
    },
    [pathname, phase, reduced, router]
  );

  useEffect(() => {
    if (phase !== "covering" || !pending.current) return;
    const targetPath = pending.current.split(/[?#]/)[0] || "/";
    if (pathname !== targetPath) return;
    pending.current = null;
    if (guard.current) clearTimeout(guard.current);
    const t = setTimeout(() => setPhase("revealing"), HOLD_MS);
    return () => clearTimeout(t);
  }, [pathname, phase]);

  useEffect(() => {
    if (phase !== "revealing") return;
    const t = setTimeout(() => {
      setPhase("reset");
      requestAnimationFrame(() => setPhase("idle"));
    }, REVEAL_MS);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(
    () => () => {
      if (guard.current) clearTimeout(guard.current);
    },
    []
  );

  return (
    <Ctx.Provider value={{ navigate, busy: phase !== "idle" }}>
      {children}
      {!reduced && (
        <div
          className="lz-curtain"
          data-phase={phase}
          aria-hidden="true"
          style={
            phase === "reset"
              ? { transitionDuration: "0ms" }
              : { transitionDuration: `${phase === "revealing" ? REVEAL_MS : COVER_MS}ms` }
          }
        >
          <div className="flex flex-col items-center justify-center">
            <Image
              src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804013/lyzane/logo1v1.png"
              alt=""
              width={80}
              height={80}
              className="mb-4 h-16 w-16"
            />
            <Image
              src="https://res.cloudinary.com/dzrsbjdma/image/upload/v1784804014/lyzane/title-nobg.png"
              alt=""
              width={400}
              height={80}
              className="h-auto w-48"
            />
          </div>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {phase === "revealing" ? "Page loaded" : ""}
      </span>
    </Ctx.Provider>
  );
}
