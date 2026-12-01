"use client";

import Image from "next/image";
import { useState } from "react";
import { canOptimizeImage } from "@/lib/sources";

type Props = {
  src: string | null;
  sizes: string;
  /** Source name, shown on the placeholder when there is no usable image. */
  label: string;
  className?: string;
  alt?: string;
  priority?: boolean;
};

/**
 * Publisher image, resized and converted to WebP by the Next.js optimiser
 * when it comes from a known host. Falls back to a patterned placeholder when
 * the story has no image or the publisher's server refuses it.
 */
export function ArticleImage({ src, sizes, label, className, alt = "", priority = false }: Props) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) return <ImageFallback label={label} />;

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      quality={70}
      unoptimized={!canOptimizeImage(src)}
      className={className}
      onError={() => setFailed(true)}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}

function ImageFallback({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-surface" aria-hidden>
      <span className="hidden text-[0.8125rem] text-muted sm:inline">{label}</span>
    </div>
  );
}
