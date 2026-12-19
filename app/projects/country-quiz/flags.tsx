"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function flagUrl(iso2: string, _width?: 80 | 320 | 640) {
  return `/projects/country-quiz/flags/${iso2.toLowerCase()}.png`;
}

export function FlagImage({
  iso2,
  width,
  className,
  alt,
  fit = "cover",
}: {
  iso2: string;
  width: 80 | 320 | 640;
  className?: string;
  alt: string;
  fit?: "cover" | "contain";
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return <span className={cn("block bg-muted", className)} aria-hidden />;
  }

  if (fit === "contain") {
    return (
      <Image
        src={flagUrl(iso2, width)}
        alt={alt}
        width={width}
        height={Math.round((width * 2) / 3)}
        unoptimized
        draggable={false}
        className={cn(
          "h-auto w-auto max-h-full max-w-full object-contain",
          className,
        )}
        style={{ width: "auto", height: "auto" }}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span className={cn("relative block shrink-0 overflow-hidden", className)}>
      <Image
        src={flagUrl(iso2, width)}
        alt={alt}
        fill
        unoptimized
        sizes={width <= 80 ? "40px" : "112px"}
        draggable={false}
        className="object-cover"
        onError={() => setFailed(true)}
      />
    </span>
  );
}
