'use client';

import React, { useEffect, useRef, useState } from 'react';

type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'none';

interface ScrollRevealProps {
  children: React.ReactNode;
  direction?: RevealDirection;
  delayMs?: number;
  durationMs?: number;
  threshold?: number;
  bidirectional?: boolean;
  className?: string;
  revealClassName?: string;
}

const HIDDEN_TRANSFORMS: Record<RevealDirection, string> = {
  up: 'translate3d(0, 34px, 0) scale(0.965)',
  down: 'translate3d(0, -30px, 0) scale(0.965)',
  left: 'translate3d(-38px, 0, 0) scale(0.97)',
  right: 'translate3d(38px, 0, 0) scale(0.97)',
  none: 'translate3d(0, 0, 0) scale(0.975)',
};

export function ScrollReveal({
  children,
  direction = 'up',
  delayMs = 0,
  durationMs = 1150,
  threshold = 0.08,
  bidirectional = true,
  className = '',
  revealClassName,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setVisible(true);
          if (!bidirectional) {
            observer.unobserve(node);
          }
        } else if (bidirectional) {
          setVisible(false);
        }
      },
      {
        threshold,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [bidirectional, threshold]);

  if (revealClassName) {
    return (
      <div
        ref={ref}
        className={`scroll-reveal ${className} ${visible ? revealClassName : ''}`}
        style={
          visible
            ? {
                animationDelay: `${delayMs}ms`,
                willChange: 'opacity, transform',
              }
            : {
                opacity: 0,
                willChange: 'opacity, transform',
              }
        }
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={`scroll-reveal ${className}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale(1)' : HIDDEN_TRANSFORMS[direction],
        transitionProperty: 'opacity, transform',
        transitionDuration: `${visible ? durationMs : Math.min(720, Math.round(durationMs * 0.65))}ms`,
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        transitionDelay: `${visible ? delayMs : 0}ms`,
        willChange: 'opacity, transform',
      }}
    >
      {children}
    </div>
  );
}
