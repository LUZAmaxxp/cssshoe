"use client";

import Image from "next/image";
import { useState } from "react";

interface LandingImageProps {
  src?: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  monogramClassName?: string;
}

export function Monogram({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`font-heading text-muted-foreground ${className}`}>
      M
    </span>
  );
}

export function LandingImage({
  src,
  alt,
  sizes,
  priority = false,
  className = "",
  monogramClassName = "",
}: LandingImageProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div className="absolute inset-0 bg-secondary">
      {showImage ? (
        <Image
          src={src as string}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className={`object-cover ${className}`}
          onError={() => setFailed(true)}
        />
      ) : (
        <div role="img" aria-label={alt} className="flex h-full w-full items-center justify-center">
          <Monogram className={monogramClassName} />
        </div>
      )}
    </div>
  );
}
