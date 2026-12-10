'use client';

import React from 'react';
import Image, { ImageProps } from 'next/image';

const CLOUDINARY_UPLOAD_SEGMENT = '/image/upload/';

/** Injects Cloudinary automatic format/quality delivery transformations when safe. */
export function optimizeCloudinaryUrl(src: string): string {
  if (!src.startsWith('https://res.cloudinary.com/')) return src;
  const idx = src.indexOf(CLOUDINARY_UPLOAD_SEGMENT);
  if (idx === -1) return src;
  const after = src.slice(idx + CLOUDINARY_UPLOAD_SEGMENT.length);
  // Avoid duplicating transforms if caller already supplied f_auto / q_auto
  if (/^(f_|q_|w_|c_|v\d+\/)/.test(after) && !after.startsWith('v')) {
    return src;
  }
  return `${src.slice(0, idx + CLOUDINARY_UPLOAD_SEGMENT.length)}f_auto,q_auto/${after}`;
}

function isConfiguredOptimizedHost(src: string): boolean {
  if (src.startsWith('/')) {
    return !src.toLowerCase().endsWith('.svg');
  }
  try {
    const parsed = new URL(src);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'res.cloudinary.com' || parsed.hostname.endsWith('.supabase.co'))
    );
  } catch {
    return false;
  }
}

type StoreImageProps = Omit<ImageProps, 'src'> & {
  src: string;
};

/**
 * Optimized Next.js image wrapper for storefront visuals.
 * Serves AVIF/WebP + responsive srcsets for local and Cloudinary/Supabase URLs,
 * and falls back safely for any external pasted image domain.
 */
export function StoreImage({ src, alt, fill = true, sizes, ...rest }: StoreImageProps) {
  const safeSrc = optimizeCloudinaryUrl(src || '/images/prod-shirt-cuban.jpg');
  const canOptimize = isConfiguredOptimizedHost(safeSrc);

  return (
    <Image
      src={safeSrc}
      alt={alt}
      fill={fill}
      sizes={sizes ?? (fill ? '(max-width: 768px) 50vw, 25vw' : undefined)}
      unoptimized={!canOptimize}
      {...rest}
    />
  );
}
