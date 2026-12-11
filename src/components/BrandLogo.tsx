'use client';

import React from 'react';

interface BrandLogoProps {
  variant?: 'navbar' | 'primary' | 'inverted' | 'compact';
  className?: string;
}

/**
 * Renders the complete locked-in Pristine Fashion Closet SVG brand logo assets.
 */
export function BrandLogo({ variant = 'navbar', className = '' }: BrandLogoProps) {
  if (variant === 'inverted') {
    return (
      <img
        src="/brand/pristine-logo-light-transparent.svg"
        alt="Pristine Fashion Closet — Since 2017"
        width={176}
        height={64}
        className={`h-16 w-auto select-none object-contain ${className}`}
      />
    );
  }

  if (variant === 'primary') {
    return (
      <img
        src="/brand/pristine-logo-navbar.svg"
        alt="Pristine Fashion Closet — Since 2017"
        width={176}
        height={64}
        className={`h-16 w-auto select-none object-contain ${className}`}
      />
    );
  }

  return (
    <img
      src="/brand/pristine-logo-navbar.svg"
      alt="Pristine Fashion Closet — Since 2017"
      width={165}
      height={60}
      className={`${
        variant === 'compact' ? 'h-11' : 'h-[52px] sm:h-[60px]'
      } w-auto select-none object-contain transition-opacity duration-200 hover:opacity-90 ${className}`}
    />
  );
}
