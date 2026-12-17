'use client';

import React from 'react';
import { StoreImage } from '@/components/StoreImage';
import { getStudioBoardSlot } from '@/lib/storefront-content';

export interface StudioLookBoardItem {
  id: string;
  number: string;
  label: string;
  imageUrl?: string;
  alt: string;
}

interface StudioLookBoardProps {
  items: StudioLookBoardItem[];
  activeId: string;
  onSelect: (id: string) => void;
  compact?: boolean;
}

/**
 * Editorial flat-lay board arranging each piece's real product photo on a warm
 * studio canvas with interactive numbered pins, preserving the luxury flat-lay aesthetic.
 */
export function StudioLookBoard({
  items,
  activeId,
  onSelect,
  compact = false,
}: StudioLookBoardProps) {
  const totalLabel = String(items.length).padStart(2, '0');

  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm border border-border-subtle/70 bg-[radial-gradient(ellipse_at_35%_22%,#FBF8F3_0%,#F1EAE0_58%,#E7DED1_100%)] shadow-[inset_0_0_42px_rgba(38,26,16,0.06)] select-none">
      <div className="pointer-events-none absolute top-3 right-3.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-brand-charcoal/40 tabular-nums">
        Curated Look · {totalLabel}
      </div>

      {items.map((item, idx) => {
        const isActive = item.id === activeId;
        const slot = getStudioBoardSlot(idx, items.length);

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-label={`Inspect ${item.label}`}
            aria-pressed={isActive}
            style={{
              top: `${slot.topPercent}%`,
              left: `${slot.leftPercent}%`,
              width: `${slot.widthPercent}%`,
              transform: isActive ? 'rotate(0deg) scale(1.04)' : `rotate(${slot.rotateDeg}deg)`,
            }}
            className={`group/slot absolute transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] focus:outline-none ${
              isActive
                ? 'z-30'
                : 'z-10 hover:z-20 hover:scale-[1.04]'
            }`}
          >
            <div
              style={{ aspectRatio: slot.aspectRatio }}
              className={`relative w-full overflow-hidden rounded-[3px] bg-[#FAF7F2] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isActive
                  ? 'shadow-[0_20px_38px_-10px_rgba(192,86,33,0.34)] ring-2 ring-brand-terracotta/85'
                  : 'shadow-[0_14px_28px_-10px_rgba(28,20,14,0.24)] ring-1 ring-black/[0.06] group-hover/slot:shadow-[0_18px_34px_-10px_rgba(28,20,14,0.32)]'
              }`}
            >
              <div
                className={`absolute overflow-hidden rounded-[2px] bg-[#EFE9DF] ${
                  compact ? 'inset-1' : 'inset-1 sm:inset-1.5'
                }`}
              >
                {item.imageUrl ? (
                  <StoreImage
                    src={item.imageUrl}
                    alt={item.alt}
                    sizes={compact ? '180px' : '(max-width: 1024px) 42vw, 22vw'}
                    className="object-cover object-top transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/slot:scale-[1.08]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                    {item.label}
                  </div>
                )}
              </div>
            </div>

            <span className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              {isActive && (
                <span className="absolute -inset-1.5 rounded-full border border-brand-terracotta/75 animate-ping [animation-duration:2.4s]" />
              )}
              <span
                className={`relative flex items-center justify-center rounded-full font-semibold tabular-nums shadow-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  compact
                    ? 'h-5 w-5 text-[9px]'
                    : 'h-6 w-6 text-[9.5px] sm:h-7 sm:w-7 sm:text-[10px]'
                } ${
                  isActive
                    ? 'scale-110 bg-brand-terracotta text-white ring-2 ring-white'
                    : 'bg-white/95 text-brand-charcoal ring-1 ring-black/15 group-hover/slot:scale-105 group-hover/slot:bg-brand-charcoal group-hover/slot:text-white'
                }`}
              >
                {item.number}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
