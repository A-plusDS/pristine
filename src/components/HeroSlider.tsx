'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { StoreImage } from '@/components/StoreImage';
import { resolveStorefrontContent } from '@/lib/storefront-content';
import { useStore } from '@/store/useStore';
import { HeroPanelConfig } from '@/types/commerce';

const SEAM_OVERLAP_PX = 36;

export function HeroSlider() {
  const { storeSettings } = useStore();
  const { hero } = resolveStorefrontContent(storeSettings.storefrontContent);
  const panels = hero.panels;

  const sectionRef = useRef<HTMLElement | null>(null);
  const [heroHeightPx, setHeroHeightPx] = useState<number>(0);
  const [imageRatios, setImageRatios] = useState<Record<string, number>>({});

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const measure = () => {
      if (node.clientHeight > 0) setHeroHeightPx(node.clientHeight);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure, { passive: true });
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const recordNaturalRatio = (url: string, width: number, height: number) => {
    if (!width || !height) return;
    const ratio = width / height;
    setImageRatios((prev) => {
      const current = prev[url];
      if (current !== undefined && Math.abs(current - ratio) < 0.02) return prev;
      return { ...prev, [url]: ratio };
    });
  };

  // Guarantee each half of the seamless marquee covers ultra-wide screens cleanly
  const baseSequence: HeroPanelConfig[] = useMemo(() => {
    const repeatCount = panels.length === 1 ? 4 : panels.length <= 3 ? 2 : 1;
    const expanded: HeroPanelConfig[] = [];
    for (let r = 0; r < repeatCount; r += 1) {
      for (const panel of panels) {
        expanded.push({ ...panel, id: `${panel.id}-r${r}` });
      }
    }
    return expanded;
  }, [panels]);

  const getPanelSizing = (panel: HeroPanelConfig) => {
    const framing = panel.framing ?? 'auto';
    const ratio = imageRatios[panel.imageUrl];

    if (framing === 'contain') {
      const effectiveRatio = ratio ? Math.min(Math.max(ratio, 0.72), 1.35) : 0.85;
      return {
        mode: 'contain' as const,
        widthPx: heroHeightPx > 0 ? Math.round(heroHeightPx * effectiveRatio) + SEAM_OVERLAP_PX : undefined,
        widthClass: 'w-[80vw] sm:w-[54vw] md:w-[42vw] lg:w-[34vw]',
        objectPosClass: 'object-center',
      };
    }

    if (framing === 'cover') {
      const effectiveRatio = ratio ? Math.min(Math.max(ratio, 0.65), 1.78) : 1.35;
      const isPortrait = ratio !== undefined && ratio < 0.92;
      return {
        mode: 'cover' as const,
        widthPx: heroHeightPx > 0 ? Math.round(heroHeightPx * effectiveRatio) + SEAM_OVERLAP_PX : undefined,
        widthClass: isPortrait
          ? 'w-[74vw] sm:w-[48vw] md:w-[36vw] lg:w-[32vw]'
          : 'w-[130vw] sm:w-[100vw] md:w-[82vw] lg:w-[70vw]',
        objectPosClass: isPortrait ? 'object-[50%_18%]' : 'object-center',
      };
    }

    // Auto Smart-Fit: uses the image's natural aspect ratio so product photos sit cleanly without forced side borders
    const effectiveRatio = ratio ? Math.min(Math.max(ratio, 0.62), 1.78) : 0.82;
    const isPortrait = ratio === undefined || ratio < 0.92;
    const isSquare = ratio !== undefined && ratio >= 0.92 && ratio < 1.15;

    return {
      mode: 'cover' as const,
      widthPx: heroHeightPx > 0 ? Math.round(heroHeightPx * effectiveRatio) + SEAM_OVERLAP_PX : undefined,
      widthClass: isPortrait
        ? 'w-[72vw] sm:w-[46vw] md:w-[35vw] lg:w-[31vw]'
        : isSquare
        ? 'w-[82vw] sm:w-[56vw] md:w-[42vw] lg:w-[37vw]'
        : 'w-[130vw] sm:w-[100vw] md:w-[82vw] lg:w-[70vw]',
      objectPosClass: isPortrait ? 'object-[50%_18%]' : 'object-center',
    };
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Pristine Fashion Closet Featured Campaign"
      className="relative h-[74svh] min-h-[480px] max-h-[640px] w-full overflow-hidden bg-[#1D110B] md:h-[560px] md:max-h-none lg:h-[630px]"
    >
      {/* Continuous Horizontal Moving Fashion Campaign Background (Seamless Edge-Dissolve Loop) */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#1D110B]">
        <div className="animate-hero-pan h-full">
          {[0, 1].map((dupIdx) => (
            <div key={dupIdx} className="flex h-full shrink-0">
              {baseSequence.map((panel, idx) => {
                const layout = getPanelSizing(panel);
                const dissolveLeft = !(dupIdx === 0 && idx === 0);
                const panelStyle: React.CSSProperties = {
                  ...(layout.widthPx ? { width: `${layout.widthPx}px` } : {}),
                  marginRight: `-${SEAM_OVERLAP_PX}px`,
                  ...(dissolveLeft
                    ? {
                        maskImage: `linear-gradient(to right, transparent 0px, black ${SEAM_OVERLAP_PX}px, black 100%)`,
                        WebkitMaskImage: `linear-gradient(to right, transparent 0px, black ${SEAM_OVERLAP_PX}px, black 100%)`,
                      }
                    : {}),
                };

                return (
                  <div
                    key={`${dupIdx}-${panel.id}`}
                    style={panelStyle}
                    className={`relative h-full shrink-0 overflow-hidden transition-[width] duration-500 ${
                      layout.widthPx ? '' : layout.widthClass
                    }`}
                  >
                    {layout.mode === 'contain' ? (
                      <>
                        <StoreImage
                          src={panel.imageUrl}
                          alt=""
                          priority={false}
                          loading={dupIdx === 0 ? 'eager' : 'lazy'}
                          sizes="(max-width: 768px) 80vw, 38vw"
                          className="scale-110 object-cover opacity-45 blur-2xl"
                        />
                        <StoreImage
                          src={panel.imageUrl}
                          alt={panel.alt}
                          priority={dupIdx === 0 && idx === 0}
                          loading={dupIdx === 0 ? 'eager' : 'lazy'}
                          sizes="(max-width: 640px) 80vw, (max-width: 768px) 54vw, 36vw"
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            recordNaturalRatio(panel.imageUrl, img.naturalWidth, img.naturalHeight);
                          }}
                          className="object-contain object-center p-4 drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)] sm:p-6"
                        />
                      </>
                    ) : (
                      <StoreImage
                        src={panel.imageUrl}
                        alt={panel.alt}
                        priority={dupIdx === 0 && idx === 0}
                        loading={dupIdx === 0 ? 'eager' : 'lazy'}
                        sizes="(max-width: 640px) 100vw, (max-width: 768px) 75vw, 55vw"
                        onLoad={(e) => {
                          const img = e.currentTarget;
                          recordNaturalRatio(panel.imageUrl, img.naturalWidth, img.naturalHeight);
                        }}
                        className={`object-cover ${layout.objectPosClass}`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Subtle Left-Anchored Readability Scrim (Zero Inter-Photo Demarcations) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#180D08]/80 via-[#23140D]/28 to-transparent md:bg-gradient-to-r md:from-[#180D08]/78 md:via-[#23140D]/26 md:to-transparent"
      />
      {/* Subtle Controlled Terracotta Warm Rim Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_30%,rgba(192,86,33,0.12),transparent_62%)]"
      />
      {/* Subtle Architectural Gloss Sheen Line Along Top Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FDFBF7]/25 to-transparent"
      />

      {/* Approved Hero Copy + Prominent SHOP NOW CTA */}
      <div className="relative z-10 mx-auto flex h-full max-w-container flex-col justify-end px-5 pb-11 sm:px-8 md:justify-center md:pb-0 lg:px-10">
        <div className="max-w-lg text-[#FDFBF7]">
          <h1
            className="animate-fade-up font-display text-[34px] font-bold leading-[1.08] tracking-[-0.01em] text-[#FDFBF7] [text-shadow:0_2px_18px_rgba(0,0,0,0.45)] sm:text-[44px] lg:text-[52px]"
            style={{ animationDuration: '980ms', animationDelay: '100ms' }}
          >
            {hero.headline}
          </h1>

          <p
            className="animate-fade-up mt-3 max-w-md text-sm leading-relaxed text-[#FDFBF7]/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.4)] sm:mt-4 sm:text-base"
            style={{ animationDuration: '1050ms', animationDelay: '280ms' }}
          >
            {hero.subtext}
          </p>

          <div
            className="animate-fade-up mt-6 sm:mt-8"
            style={{ animationDuration: '1100ms', animationDelay: '460ms' }}
          >
            <Link
              href={hero.ctaHref}
              className="group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md bg-brand-terracotta px-9 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-lg transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-brand-burnt-orange active:bg-brand-burnt-orange sm:h-[52px] sm:w-auto sm:min-w-[230px] sm:text-[13px]"
            >
              {hero.ctaLabel}
              <ArrowRight className="h-4 w-4 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
