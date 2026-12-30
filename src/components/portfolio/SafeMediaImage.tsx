"use client";

import { useState } from "react";
import { SketchPlaceholder } from "./SketchPlaceholder";

interface SafeMediaImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackLabel: string;
  fallbackTitle?: string;
  fallbackFooter?: string;
}

/**
 * Renders a monochrome editorial image inside an explicit aspect-ratio container.
 * Gracefully falls back to `<SketchPlaceholder />` when `src` is empty or fails to load,
 * preventing broken image icons and layout shift.
 */
export function SafeMediaImage({
  src,
  alt,
  className = "h-full w-full object-cover object-center grayscale contrast-110 transition-all duration-500",
  fallbackLabel,
  fallbackTitle,
  fallbackFooter,
}: SafeMediaImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = src?.trim() || "";

  if (!trimmed || failedSrc === trimmed) {
    return (
      <SketchPlaceholder
        label={fallbackLabel}
        title={fallbackTitle}
        footer={fallbackFooter}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={trimmed}
      alt={alt}
      onError={() => setFailedSrc(trimmed)}
      className={className}
    />
  );
}
