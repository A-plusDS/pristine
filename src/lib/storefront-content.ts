import { z } from 'zod';
import { isSafeMediaUrl } from '@/lib/upload-validation';
import { StorefrontContentConfig } from '@/types/commerce';

const safeRouteOrUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .refine(
    (u) => (u.startsWith('/') && !u.startsWith('//')) || isSafeMediaUrl(u),
    'Link must start with / or use a valid HTTPS URL.'
  );

const safeMediaUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine(isSafeMediaUrl, 'Image URL must use HTTPS or /images/.');

export const storefrontContentSchema = z.object({
  hero: z.object({
    headline: z.string().trim().min(1).max(160),
    subtext: z.string().trim().min(1).max(500),
    ctaLabel: z.string().trim().min(1).max(80),
    ctaHref: safeRouteOrUrlSchema,
    panels: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          imageUrl: safeMediaUrlSchema,
          alt: z.string().trim().min(1).max(300),
          framing: z.enum(['auto', 'cover', 'contain']).optional(),
        })
      )
      .min(1)
      .max(8),
  }),
  shopTheLook: z.object({
    isActive: z.boolean(),
    layoutMode: z.enum(['collage', 'flatlay']).default('collage'),
    eyebrow: z.string().trim().min(1).max(120),
    heading: z.string().trim().min(1).max(160),
    imageUrl: safeMediaUrlSchema,
    imageAlt: z.string().trim().min(1).max(350),
    ctaLabel: z.string().trim().min(1).max(120),
    ctaHref: safeRouteOrUrlSchema,
    items: z
      .array(
        z.object({
          id: z.string().trim().min(1).max(80),
          number: z.string().trim().min(1).max(8),
          productSlug: z.string().trim().min(1).max(180),
          slotLabel: z.string().trim().min(1).max(80),
          styleNote: z.string().trim().min(1).max(400),
          topPercent: z.number().min(2).max(98),
          leftPercent: z.number().min(2).max(98),
        })
      )
      .max(12),
  }),
  boutique: z.object({
    eyebrow: z.string().trim().min(1).max(120),
    headline: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(600),
    imageUrl: safeMediaUrlSchema,
    imageAlt: z.string().trim().min(1).max(350),
  }),
});

export const DEFAULT_STOREFRONT_CONTENT: StorefrontContentConfig = {
  hero: {
    headline: 'Want to see more?',
    subtext: 'Explore more styles, products and collections.',
    ctaLabel: 'SHOP NOW',
    ctaHref: '/shop',
    panels: [
      {
        id: 'hero-pfc-img-151',
        imageUrl: 'https://res.cloudinary.com/opfm2nfl/image/upload/v1797427108/pristine/products/pfc-img-151.avif',
        alt: "Men's T-Shirt / Top — PFC-IMG-151",
        framing: 'auto',
      },
      {
        id: 'hero-pfc-img-149',
        imageUrl: 'https://res.cloudinary.com/opfm2nfl/image/upload/v1797427108/pristine/products/pfc-img-149.avif',
        alt: 'Navy Loafers — view 4 (PFC-IMG-149)',
        framing: 'auto',
      },
      {
        id: 'hero-pfc-img-165',
        imageUrl: 'https://res.cloudinary.com/opfm2nfl/image/upload/v1797427112/pristine/products/pfc-img-165.avif',
        alt: "Men's T-Shirt / Top — PFC-IMG-165",
        framing: 'auto',
      },
      {
        id: 'hero-pfc-img-167',
        imageUrl: 'https://res.cloudinary.com/opfm2nfl/image/upload/v1797427113/pristine/products/pfc-img-167.avif',
        alt: 'H-Strap Slide Sandals — view 3 (PFC-IMG-167)',
        framing: 'auto',
      },
      {
        id: 'hero-pfc-img-146',
        imageUrl: 'https://res.cloudinary.com/opfm2nfl/image/upload/v1797427107/pristine/products/pfc-img-146.avif',
        alt: "Men's Slide Sandals / Footwear — view 4 (PFC-IMG-146)",
        framing: 'auto',
      },
    ],
  },
  shopTheLook: {
    isActive: true,
    layoutMode: 'collage',
    eyebrow: 'A Closer Look',
    heading: 'Shop the Complete Look',
    imageUrl: '/images/prod-flatlay-outfit.jpg',
    imageAlt:
      'Complete Pristine menswear outfit flat-lay — burnt-terracotta overshirt, crisp white shirt, charcoal trousers, cap, leather crossbody bag, belt, and off-white leather sneakers',
    ctaLabel: 'Shop All Featured Pieces',
    ctaHref: '/shop?collection=featured',
    items: [
      {
        id: 'hs-1',
        number: '01',
        productSlug: 'burnt-terracotta-twill-overshirt',
        slotLabel: 'Overshirt',
        styleNote: '340 GSM heavy cotton twill — worn open for clean vertical structure.',
        topPercent: 28,
        leftPercent: 19,
      },
      {
        id: 'hs-2',
        number: '02',
        productSlug: 'porcelain-cuban-collar-shirt',
        slotLabel: 'Shirt',
        styleNote: 'Crisp porcelain shirting underneath balances the warm terracotta outer layer.',
        topPercent: 35,
        leftPercent: 34,
      },
      {
        id: 'hs-3',
        number: '03',
        productSlug: 'tailored-charcoal-pleated-trousers',
        slotLabel: 'Trousers',
        styleNote: 'Matte charcoal pleated taper anchors the outfit cleanly.',
        topPercent: 75,
        leftPercent: 31,
      },
      {
        id: 'hs-4',
        number: '04',
        productSlug: 'sandstone-structured-twill-cap',
        slotLabel: 'Cap',
        styleNote: 'Six-panel sandstone twill cap adds a subtle tonal crown to the look.',
        topPercent: 19,
        leftPercent: 74,
      },
      {
        id: 'hs-5',
        number: '05',
        productSlug: 'espresso-leather-crossbody-kit',
        slotLabel: 'Crossbody Bag',
        styleNote: 'Structured espresso pebbled leather crossbody with brushed gunmetal hardware.',
        topPercent: 48,
        leftPercent: 68,
      },
      {
        id: 'hs-6',
        number: '06',
        productSlug: 'matte-espresso-leather-belt',
        slotLabel: 'Belt',
        styleNote: '30mm full-grain matte leather dress belt ties the trousers and bag together.',
        topPercent: 50,
        leftPercent: 87.5,
      },
      {
        id: 'hs-7',
        number: '07',
        productSlug: 'porcelain-low-top-leather-sneakers',
        slotLabel: 'Sneakers',
        styleNote: 'Full-grain porcelain leather low-tops with tonal gum cupsoles.',
        topPercent: 77,
        leftPercent: 76,
      },
    ],
  },
  boutique: {
    eyebrow: 'Visit Pristine',
    headline: 'Step into our Lekki store.',
    description:
      'Explore pieces in person, confirm your fit, or collect your online order directly through in-store pickup.',
    imageUrl: '/images/visit-pristine-boutique.jpg',
    imageAlt:
      'Pristine Fashion Closet architectural boutique exterior with travertine facade, warm interior lighting, and curated menswear racks',
  },
};

/**
 * Safely merges persisted database storefront JSON over defaults so older rows
 * or partial payloads always yield a complete StorefrontContentConfig.
 */
export function resolveStorefrontContent(raw: unknown): StorefrontContentConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_STOREFRONT_CONTENT;
  }
  const obj = raw as Record<string, unknown>;
  const merged = {
    hero: {
      ...DEFAULT_STOREFRONT_CONTENT.hero,
      ...(typeof obj.hero === 'object' && obj.hero ? (obj.hero as Record<string, unknown>) : {}),
    },
    shopTheLook: {
      ...DEFAULT_STOREFRONT_CONTENT.shopTheLook,
      ...(typeof obj.shopTheLook === 'object' && obj.shopTheLook
        ? (obj.shopTheLook as Record<string, unknown>)
        : {}),
    },
    boutique: {
      ...DEFAULT_STOREFRONT_CONTENT.boutique,
      ...(typeof obj.boutique === 'object' && obj.boutique
        ? (obj.boutique as Record<string, unknown>)
        : {}),
    },
  };

  const parsed = storefrontContentSchema.safeParse(merged);
  return parsed.success ? parsed.data : DEFAULT_STOREFRONT_CONTENT;
}

const DEFAULT_HERO_PANEL_IDS = new Set(['chocolate-apparel', 'chocolate-accessories']);

interface HeroCandidateProduct {
  id: string;
  title: string;
  categorySlug: string;
  isFeatured?: boolean;
  collections?: string[];
  images: Array<{ url: string }>;
}

/**
 * Picks up to `limit` visually diverse live product photos suitable for the adaptive Hero ribbon.
 * Picks across distinct categories and excludes placeholder/SVG assets.
 */
export function selectHeroProductPanels(
  products: HeroCandidateProduct[],
  limit = 5
): StorefrontContentConfig['hero']['panels'] {
  const candidates = products.filter((p) => {
    const primaryUrl = p.images?.[0]?.url?.trim();
    if (!primaryUrl) return false;
    if (primaryUrl === '/images/prod-shirt-cuban.jpg') return false;
    if (primaryUrl.toLowerCase().endsWith('.svg')) return false;
    return true;
  });

  if (candidates.length === 0) return [];

  // Rank featured/editorial categories and curated collections first while staying deterministic
  const scored = [...candidates].sort((a, b) => {
    const score = (item: HeroCandidateProduct) =>
      (item.isFeatured ? 4 : 0) +
      (item.collections?.includes('featured') ? 3 : 0) +
      (item.collections?.includes('new-arrivals') ? 2 : 0) +
      (item.images.length > 1 ? 1 : 0);
    return score(b) - score(a);
  });

  const chosen: StorefrontContentConfig['hero']['panels'] = [];
  const usedUrls = new Set<string>();
  const usedCategories = new Set<string>();

  // Pass 1: one standout photo per distinct category
  for (const item of scored) {
    if (chosen.length >= limit) break;
    const url = item.images[0].url.trim();
    if (usedUrls.has(url) || usedCategories.has(item.categorySlug)) continue;
    usedUrls.add(url);
    usedCategories.add(item.categorySlug);
    chosen.push({
      id: `live-hero-${item.id}`,
      imageUrl: url,
      alt: `${item.title} — Pristine Fashion Closet`,
      framing: 'auto',
    });
  }

  // Pass 2: stride evenly across remaining scored products to fill up to `limit`
  if (chosen.length < limit) {
    const remaining = scored.filter((item) => !usedUrls.has(item.images[0].url.trim()));
    const step = Math.max(1, Math.floor(remaining.length / Math.max(1, limit - chosen.length)));
    for (let i = 0; i < remaining.length && chosen.length < limit; i += step) {
      const item = remaining[i];
      const url = item.images[0].url.trim();
      if (usedUrls.has(url)) continue;
      usedUrls.add(url);
      chosen.push({
        id: `live-hero-${item.id}`,
        imageUrl: url,
        alt: `${item.title} — Pristine Fashion Closet`,
        framing: 'auto',
      });
    }
  }

  return chosen;
}

/**
 * When the store has not manually customized Hero slides yet, populates the Hero ribbon
 * exclusively with curated live product slides from the catalog.
 */
export function enrichDefaultHeroWithLiveProducts(
  content: StorefrontContentConfig,
  products: HeroCandidateProduct[]
): StorefrontContentConfig {
  const isUntouchedDefault =
    content.hero.panels.length > 0 &&
    content.hero.panels.every((panel) => DEFAULT_HERO_PANEL_IDS.has(panel.id));

  if (!isUntouchedDefault) {
    return content;
  }

  const curatedLive = selectHeroProductPanels(products, 3);
  if (curatedLive.length === 0) {
    return content;
  }

  return {
    ...content,
    hero: {
      ...content.hero,
      panels: curatedLive.slice(0, 8),
    },
  };
}

/**
 * Builds an accurate Google Maps pinpoint link for the physical Lekki store address
 * (falling back dynamically when the owner updates the address to another street).
 */
export function buildGoogleMapsLocationUrl(address: string): string {
  const trimmed = address.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes('kuboye') && lower.includes('117')) {
    return 'https://www.google.com/maps/search/?api=1&query=6.4287%2C3.4598';
  }
  const query = lower.includes('nigeria') ? trimmed : `${trimmed}, Lagos, Nigeria`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildGoogleMapsDirectionsUrl(address: string): string {
  const trimmed = address.trim();
  const lower = trimmed.toLowerCase();
  if (lower.includes('kuboye') && lower.includes('117')) {
    return 'https://www.google.com/maps/dir/?api=1&destination=6.4287%2C3.4598';
  }
  const query = lower.includes('nigeria') ? trimmed : `${trimmed}, Lagos, Nigeria`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

export interface StudioBoardSlot {
  topPercent: number;
  leftPercent: number;
  widthPercent: number;
  aspectRatio: string;
  rotateDeg: number;
}

const STUDIO_BOARD_SLOTS: StudioBoardSlot[] = [
  // 01: Hero upper-left (e.g. Overshirt / Jacket)
  { topPercent: 6, leftPercent: 5, widthPercent: 35, aspectRatio: '3 / 4', rotateDeg: -1.4 },
  // 02: Upper-center inner layer (e.g. Shirt)
  { topPercent: 10, leftPercent: 42, widthPercent: 26, aspectRatio: '3 / 4', rotateDeg: 1.4 },
  // 03: Lower-left trousers / anchor
  { topPercent: 47, leftPercent: 7, widthPercent: 33, aspectRatio: '3 / 4', rotateDeg: 1.1 },
  // 04: Upper-right headwear (e.g. Cap)
  { topPercent: 7, leftPercent: 72, widthPercent: 22, aspectRatio: '1 / 1', rotateDeg: -2.4 },
  // 05: Mid-center accessory (e.g. Crossbody Bag)
  { topPercent: 40, leftPercent: 45, widthPercent: 25, aspectRatio: '4 / 5', rotateDeg: -1.8 },
  // 06: Mid-right accent (e.g. Belt)
  { topPercent: 34, leftPercent: 74, widthPercent: 20, aspectRatio: '1 / 1', rotateDeg: 2.4 },
  // 07: Lower-right footwear (e.g. Sneakers)
  { topPercent: 69, leftPercent: 53, widthPercent: 38, aspectRatio: '4 / 3', rotateDeg: -1.3 },
  // 08–12: Overflow slots for extended looks
  { topPercent: 81, leftPercent: 9, widthPercent: 20, aspectRatio: '1 / 1', rotateDeg: -1.5 },
  { topPercent: 81, leftPercent: 31, widthPercent: 20, aspectRatio: '1 / 1', rotateDeg: 1.5 },
  { topPercent: 54, leftPercent: 74, widthPercent: 20, aspectRatio: '1 / 1', rotateDeg: -2 },
  { topPercent: 5, leftPercent: 44, widthPercent: 18, aspectRatio: '1 / 1', rotateDeg: 1.2 },
  { topPercent: 26, leftPercent: 74, widthPercent: 18, aspectRatio: '1 / 1', rotateDeg: -1.2 },
];

const COMPACT_THREE_SLOTS: StudioBoardSlot[] = [
  { topPercent: 10, leftPercent: 6, widthPercent: 42, aspectRatio: '3 / 4', rotateDeg: -1.5 },
  { topPercent: 14, leftPercent: 54, widthPercent: 38, aspectRatio: '3 / 4', rotateDeg: 1.8 },
  { topPercent: 58, leftPercent: 28, widthPercent: 44, aspectRatio: '4 / 3', rotateDeg: -1 },
];

const COMPACT_FOUR_SLOTS: StudioBoardSlot[] = [
  { topPercent: 7, leftPercent: 7, widthPercent: 39, aspectRatio: '3 / 4', rotateDeg: -1.4 },
  { topPercent: 10, leftPercent: 53, widthPercent: 37, aspectRatio: '3 / 4', rotateDeg: 1.6 },
  { topPercent: 52, leftPercent: 9, widthPercent: 37, aspectRatio: '3 / 4', rotateDeg: 1.2 },
  { topPercent: 55, leftPercent: 52, widthPercent: 39, aspectRatio: '4 / 5', rotateDeg: -1.5 },
];

/** Returns curated editorial flat-lay coordinates for each numbered piece on the Studio Outfit Board. */
export function getStudioBoardSlot(index: number, total: number): StudioBoardSlot {
  if (total === 1) {
    return { topPercent: 10, leftPercent: 15, widthPercent: 70, aspectRatio: '3 / 4', rotateDeg: 0 };
  }
  if (total === 2) {
    return index === 0
      ? { topPercent: 10, leftPercent: 7, widthPercent: 41, aspectRatio: '3 / 4', rotateDeg: -1.5 }
      : { topPercent: 24, leftPercent: 52, widthPercent: 41, aspectRatio: '3 / 4', rotateDeg: 1.5 };
  }
  if (total === 3) {
    return COMPACT_THREE_SLOTS[index] ?? STUDIO_BOARD_SLOTS[index % STUDIO_BOARD_SLOTS.length];
  }
  if (total === 4) {
    return COMPACT_FOUR_SLOTS[index] ?? STUDIO_BOARD_SLOTS[index % STUDIO_BOARD_SLOTS.length];
  }
  return STUDIO_BOARD_SLOTS[index % STUDIO_BOARD_SLOTS.length];
}
