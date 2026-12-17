export interface FashionColorSwatch {
  name: string;
  hex: string;
  keywords?: string[];
}

export const FASHION_COLORS: FashionColorSwatch[] = [
  { name: 'Black', hex: '#181818', keywords: ['jet', 'onyx', 'noir'] },
  { name: 'Charcoal', hex: '#2F3134', keywords: ['graphite', 'anthracite'] },
  { name: 'White', hex: '#FAFAFA', keywords: ['pure white'] },
  { name: 'Off-White', hex: '#F4F1EA', keywords: ['off white', 'ecru'] },
  { name: 'Porcelain', hex: '#F3EFE8', keywords: ['alabaster'] },
  { name: 'Cream', hex: '#EFE5D5', keywords: ['ivory', 'vanilla', 'bone'] },
  { name: 'Beige', hex: '#D6C4AA', keywords: ['oat', 'oatmeal', 'fawn'] },
  { name: 'Sandstone', hex: '#C8B8A2', keywords: ['sand', 'warm sand'] },
  { name: 'Warm Stone', hex: '#D8CFC2', keywords: ['stone'] },
  { name: 'Khaki', hex: '#B2A17E' },
  { name: 'Camel', hex: '#B88958', keywords: ['cognac'] },
  { name: 'Espresso', hex: '#3B2820', keywords: ['dark brown', 'coffee'] },
  { name: 'Chocolate', hex: '#5A3825', keywords: ['cocoa'] },
  { name: 'Brown', hex: '#7B4B2A', keywords: ['chestnut', 'mocha', 'tan'] },
  { name: 'Terracotta', hex: '#C05621', keywords: ['rust'] },
  { name: 'Burnt Terracotta', hex: '#B7410E', keywords: ['burnt orange'] },
  { name: 'Navy', hex: '#1E2B48', keywords: ['navy blue', 'midnight', 'midnight blue'] },
  { name: 'Royal Blue', hex: '#254EDB', keywords: ['cobalt'] },
  { name: 'Blue', hex: '#2B5EA8', keywords: ['denim', 'ocean'] },
  { name: 'Sky Blue', hex: '#78A9D8', keywords: ['light blue', 'powder blue', 'baby blue'] },
  { name: 'Olive', hex: '#556B2F', keywords: ['army', 'army green', 'moss'] },
  { name: 'Forest Green', hex: '#1F4E37', keywords: ['hunter green', 'dark green'] },
  { name: 'Green', hex: '#2D6A4F', keywords: ['emerald'] },
  { name: 'Sage', hex: '#8EA48B', keywords: ['mint', 'pistachio'] },
  { name: 'Grey', hex: '#8A8F98', keywords: ['gray', 'heather grey', 'ash', 'silver'] },
  { name: 'Slate Grey', hex: '#5C6470', keywords: ['slate'] },
  { name: 'Wine', hex: '#5C1726', keywords: ['burgundy', 'maroon', 'oxblood'] },
  { name: 'Red', hex: '#B91C1C', keywords: ['crimson', 'scarlet'] },
  { name: 'Orange', hex: '#D96B27' },
  { name: 'Mustard', hex: '#C89228', keywords: ['ochre'] },
  { name: 'Yellow', hex: '#E3B634', keywords: ['lemon'] },
  { name: 'Gold', hex: '#C59B38', keywords: ['champagne'] },
  { name: 'Pink', hex: '#DF8AA3', keywords: ['rose', 'blush', 'dusty pink'] },
  { name: 'Purple', hex: '#5E3A7A', keywords: ['plum', 'lilac', 'lavender', 'violet'] },
  { name: 'Assorted', hex: '#7A6A5E', keywords: ['multi', 'multicolor', 'pattern', 'mixed'] },
];

/**
 * Matches a colour name (e.g. "Navy Blue", "Dark Olive", "Wine") to an accurate swatch hex.
 */
export function resolveColorHex(colorName: string, fallbackHex = '#1E1E1E'): string {
  const clean = colorName.trim().toLowerCase();
  if (!clean) return fallbackHex;

  const exact = FASHION_COLORS.find(
    (c) =>
      c.name.toLowerCase() === clean ||
      c.keywords?.some((kw) => kw.toLowerCase() === clean)
  );
  if (exact) return exact.hex;

  const partial = FASHION_COLORS.find(
    (c) =>
      clean.includes(c.name.toLowerCase()) ||
      c.keywords?.some((kw) => clean.includes(kw.toLowerCase()))
  );
  return partial ? partial.hex : fallbackHex;
}

/**
 * Generates a unique, readable SKU from title, colour, and size while avoiding existing SKUs.
 */
export function buildUniqueVariantSku(
  productTitle: string,
  colorName: string,
  size: string,
  existingSkus: Set<string>
): string {
  const cleanToken = (raw: string, maxLen: number, fallback: string) => {
    const cleaned = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return (cleaned.slice(0, maxLen) || fallback).toUpperCase();
  };

  const words = productTitle.trim().split(/\s+/).filter(Boolean);
  const titleCode =
    words.length >= 2
      ? words
          .slice(0, 3)
          .map((w) => w.replace(/[^a-zA-Z0-9]/g, '')[0] ?? '')
          .join('')
          .toUpperCase() || 'ITM'
      : cleanToken(productTitle, 3, 'ITM');

  const colorCode = cleanToken(colorName, 3, 'CLR');
  const sizeCode = cleanToken(size, 4, 'STD');
  const base = `PRF-${titleCode}-${colorCode}-${sizeCode}`;

  if (!existingSkus.has(base)) {
    return base;
  }

  let counter = 2;
  while (existingSkus.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}
