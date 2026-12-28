"use client";

import { useState } from "react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { craftHref, toDesign } from "@/lib/craft";

const OPTIONS = [
  {
    id: "essential",
    name: "Black calf derby",
    hex: "#1b1a19",
    src: "/shoe3d/night/essential.webp",
    design: toDesign({
      model: "derby",
      toe: "cap",
      vamp: ["#100f0f", "calf"],
      cap: ["#100f0f", "calf"],
      quarter: ["#100f0f", "calf"],
      apron: ["#100f0f", "calf"],
      strap: ["#100f0f", "calf"],
      thread: "#1d1a16",
      lace: "#12100e",
      lining: "#b98d5e",
      edge: "#15110d",
    }),
  },
  {
    id: "cognac",
    name: "Cognac calf derby, dark toe cap",
    hex: "#8a4d25",
    src: "/shoe3d/night/cognac.webp",
    design: toDesign({
      model: "derby",
      toe: "cap",
      vamp: ["#7a4420", "calf"],
      cap: ["#4f2912", "calf"],
      quarter: ["#7a4420", "calf"],
      apron: ["#7a4420", "calf"],
      strap: ["#7a4420", "calf"],
      thread: "#e2cfa8",
      lace: "#3a2114",
      lining: "#b98d5e",
      edge: "#a87848",
    }),
  },
  {
    id: "oxblood",
    name: "Oxblood calf moccasin",
    hex: "#5a1f27",
    src: "/shoe3d/night/oxblood.webp",
    design: toDesign({
      model: "moccasin",
      toe: "cap",
      vamp: ["#5a1f27", "calf"],
      cap: ["#5a1f27", "calf"],
      quarter: ["#5a1f27", "calf"],
      apron: ["#5a1f27", "calf"],
      strap: ["#5a1f27", "calf"],
      thread: "#1d1a16",
      lace: "#12100e",
      lining: "#b98d5e",
      edge: "#2a1710",
    }),
  },
  {
    id: "tobacco",
    name: "Tobacco suede moccasin, calf strap",
    hex: "#9a7150",
    src: "/shoe3d/night/tobacco.webp",
    design: toDesign({
      model: "moccasin",
      toe: "cap",
      vamp: ["#8a6240", "suede"],
      cap: ["#8a6240", "suede"],
      quarter: ["#8a6240", "suede"],
      apron: ["#8a6240", "suede"],
      strap: ["#4f2912", "calf"],
      thread: "#e2cfa8",
      lace: "#3a2114",
      lining: "#cdb792",
      edge: "#a87848",
    }),
  },
  {
    id: "midnight",
    name: "Midnight patent derby, plain toe",
    hex: "#1f2c4a",
    src: "/shoe3d/night/midnight.webp",
    design: toDesign({
      model: "derby",
      toe: "plain",
      vamp: ["#1a2233", "patent"],
      cap: ["#1a2233", "patent"],
      quarter: ["#1a2233", "patent"],
      apron: ["#1a2233", "patent"],
      strap: ["#1a2233", "patent"],
      thread: "#1a2233",
      lace: "#1a2233",
      lining: "#b98d5e",
      edge: "#15110d",
    }),
  },
] as const;

export function MakeItYours() {
  const [active, setActive] = useState<(typeof OPTIONS)[number]["id"]>("cognac");
  const current = OPTIONS.find((o) => o.id === active) ?? OPTIONS[1];

  return (
    <section
      aria-labelledby="own-h"
      className="relative min-h-[680px] overflow-hidden bg-[#0f0e0c] text-cream"
      style={{ height: "min(100vh, 860px)" }}
    >
      <div
        className="absolute inset-[14%_-6%_26%_-6%] md:inset-[4%_2%_4%_26%]"
        role="img"
        aria-label={current.name}
      >
        {OPTIONS.map((o) => (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={o.id}
            src={o.src}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
            style={{ opacity: o.id === active ? 1 : 0 }}
          />
        ))}
      </div>
      <div className="film-grain" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex h-full max-w-[1400px] flex-col justify-between px-6 py-14 md:px-12 md:py-16 lg:px-16">
        <h2
          id="own-h"
          className="max-w-[11ch] font-heading text-[clamp(40px,6vw,88px)] font-normal leading-[1.02] tracking-[-0.02em] text-cream"
        >
          Now make it yours
        </h2>

        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <p aria-live="polite" className="mb-4 text-[17px] leading-7 text-cream/90">
              {current.name}
            </p>
            <div className="flex gap-3">
              {OPTIONS.map((o) => {
                const on = o.id === active;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setActive(o.id)}
                    aria-pressed={on}
                    aria-label={o.name}
                    className="h-14 w-14 min-h-[44px] min-w-[44px] border-0 p-0 transition-transform duration-200 hover:-translate-y-[3px] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-4"
                    style={{
                      background: o.hex,
                      boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14)",
                      outline: on ? "2px dashed #c9a876" : "none",
                      outlineOffset: on ? "4px" : undefined,
                    }}
                  />
                );
              })}
            </div>
          </div>

          <TransitionLink
            href={craftHref(current.design)}
            className="inline-flex min-h-[52px] items-center justify-center bg-cream px-7 text-[15px] font-medium text-charcoal transition-colors duration-200 hover:bg-[#d9cebb] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
          >
            Continue with this pair
          </TransitionLink>
        </div>
      </div>
    </section>
  );
}
