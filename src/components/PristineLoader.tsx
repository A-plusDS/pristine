import React from 'react';

interface PristineLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

export function PristineInlineLoader({ className = '' }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-flex items-center gap-[3px] ${className}`}
    >
      {[0, 1, 2, 3].map((idx) => (
        <span
          key={idx}
          className="animate-pristine-wave inline-block h-3.5 w-[2.5px] rounded-full bg-current"
          style={{ animationDelay: `${idx * 120}ms` }}
        />
      ))}
    </span>
  );
}

export function PristineLoader({
  size = 'md',
  label = 'Loading...',
  className = '',
}: PristineLoaderProps) {
  const ringSize =
    size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';
  const diamondSize =
    size === 'lg' ? 'h-3.5 w-3.5' : size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-4 py-10 text-center ${className}`}
    >
      {/* Oscillating Arc + Scintillating Crest Core */}
      <div className={`relative flex items-center justify-center ${ringSize}`}>
        <span className="absolute inset-0 rounded-full border border-brand-terracotta/15" />
        <span
          className="animate-pristine-orbit-swing absolute inset-0 rounded-full border-2 border-transparent border-t-brand-terracotta border-b-brand-burnt-orange/70"
        />
        <span
          className={`animate-pristine-scintillate block rounded-[2px] bg-gradient-to-br from-brand-terracotta to-brand-burnt-orange ${diamondSize}`}
        />
      </div>

      {/* Oscillating Harmonic Bars */}
      <div className="flex h-4 items-center gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((idx) => (
          <span
            key={idx}
            className="animate-pristine-wave h-full w-[3px] rounded-full bg-brand-terracotta"
            style={{ animationDelay: `${idx * 110}ms` }}
          />
        ))}
      </div>

      {/* Oscillating Shimmer Ribbon + Label */}
      <div className="w-40 max-w-full">
        <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-border-subtle">
          <div className="animate-pristine-oscillate h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-brand-terracotta to-transparent" />
        </div>
        {label && (
          <p className="mt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            {label}
          </p>
        )}
      </div>
    </div>
  );
}
