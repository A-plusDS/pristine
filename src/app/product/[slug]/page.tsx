import type { Metadata } from 'next';
import React from 'react';
import { ProductDetailClient } from '@/components/ProductDetailClient';
import { getStorefrontBootstrap } from '@/lib/catalog-service';
import { toSocialPreviewImageUrl } from '@/lib/upload-validation';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ||
  'https://pristinefashioncloset.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await getStorefrontBootstrap();
  const product = storefront.publicProducts.find((p) => p.slug === slug);

  if (!product) {
    return {
      title: 'Product Not Found',
      robots: { index: false, follow: true },
    };
  }

  const rawPrimaryImg = product.images[0]?.url;
  const ogImg = rawPrimaryImg ? toSocialPreviewImageUrl(rawPrimaryImg) : undefined;
  const priceLabel =
    product.priceState.mode === 'VISIBLE'
      ? `₦${product.priceState.effectivePrice.toLocaleString('en-NG')}`
      : 'Price on Request';

  const title = `${product.title} — ${product.brandName}`;
  const description = `${product.description} (${priceLabel}). Shop online or collect at Pristine Fashion Closet, Lekki, Lagos.`;

  return {
    title,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: 'website',
      title: `${title} | Pristine Fashion Closet`,
      description,
      url: `/product/${product.slug}`,
      images: ogImg ? [{ url: ogImg, width: 1000, height: 1200, alt: product.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Pristine Fashion Closet`,
      description,
      images: ogImg ? [ogImg] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const storefront = await getStorefrontBootstrap();
  const product = storefront.publicProducts.find((p) => p.slug === slug);
  const category = product
    ? storefront.categories.find((c) => c.slug === product.categorySlug)
    : undefined;

  const totalStock = product
    ? product.variants.reduce((sum, v) => sum + v.stockQuantity, 0)
    : 0;

  const productJsonLd = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.title,
        description: product.description,
        image: product.images.map((img) =>
          img.url.startsWith('/') ? `${siteUrl}${img.url}` : img.url
        ),
        brand: {
          '@type': 'Brand',
          name: product.brandName,
        },
        sku: product.variants[0]?.sku,
        offers:
          product.priceState.mode === 'VISIBLE'
            ? {
                '@type': 'Offer',
                url: `${siteUrl}/product/${product.slug}`,
                priceCurrency: 'NGN',
                price: product.priceState.effectivePrice,
                availability:
                  totalStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
              }
            : {
                '@type': 'Offer',
                url: `${siteUrl}/product/${product.slug}`,
                priceCurrency: 'NGN',
                availability:
                  totalStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
              },
      }
    : null;

  const breadcrumbJsonLd = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          ...(category
            ? [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: category.name,
                  item: `${siteUrl}/categories/${category.slug}`,
                },
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: product.title,
                  item: `${siteUrl}/product/${product.slug}`,
                },
              ]
            : [
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: product.title,
                  item: `${siteUrl}/product/${product.slug}`,
                },
              ]),
        ],
      }
    : null;

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <ProductDetailClient slug={slug} />
    </>
  );
}
