"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Design } from "@/lib/craft";
import type { Stage, StageOptions } from "./engine/scene";

type Props = {
  /** Read once, when the stage mounts. Change the shoe through `design`. */
  options?: StageOptions;
  design?: Design;
  /** Still image, shown while 3D loads and kept if WebGL is unavailable. */
  fallbackSrc: string;
  /** Describes the shoe for screen readers. */
  label: string;
  className?: string;
  style?: CSSProperties;
  onReady?: (stage: Stage | null) => void;
};

/**
 * One live 3D shoe. Needs a parent-given height. three.js loads only when the
 * stage comes near the viewport, so it never weighs on first paint.
 */
export function ShoeStage({
  options,
  design,
  fallbackSrc,
  label,
  className,
  style,
  onReady,
}: Props) {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const latest = useRef({ options, design, onReady });
  const [live, setLive] = useState(false);

  useEffect(() => {
    latest.current = { options, design, onReady };
  });

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    let dead = false;
    let canvas: HTMLCanvasElement | null = null;

    const start = async () => {
      const engine = await import("./engine/scene");
      if (dead) return;
      canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
      host.appendChild(canvas);
      const now = latest.current;
      const wrap = now.options ?? {};
      stage.current = engine.create(canvas, {
        ...wrap,
        config: now.design ?? wrap.config,
        // Always call the newest handlers, so React state never goes stale.
        onPick: wrap.onPick && ((p) => latest.current.options?.onPick?.(p)),
        onHover: wrap.onHover && ((p) => latest.current.options?.onHover?.(p)),
        onFrame: wrap.onFrame && ((s) => latest.current.options?.onFrame?.(s)),
      });
      if (!stage.current) canvas.remove();
      setLive(!!stage.current);
      latest.current.onReady?.(stage.current);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        start().catch(() => !dead && latest.current.onReady?.(null));
      },
      { rootMargin: "300px" }
    );
    io.observe(host);

    return () => {
      dead = true;
      io.disconnect();
      stage.current?.dispose();
      stage.current = null;
      canvas?.remove();
    };
  }, []);

  useEffect(() => {
    if (design) stage.current?.set(design);
  }, [design]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      className={className}
      style={{ position: "relative", overflow: "hidden", ...style }}
    >
      {!live && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={fallbackSrc}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
        />
      )}
    </div>
  );
}
