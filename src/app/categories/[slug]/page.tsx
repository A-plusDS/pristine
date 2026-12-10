import type { Metadata } from 'next';
import React from 'react';
import { CategoryViewClient } from '@/components/CategoryViewClient';
import { getStorefrontBootstrap } from '@/lib/catalog-service';
import { toSocialPreviewImageUrl } from '@/lib/upload-validation';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await getStorefrontBootstrap();
  const category = storefront.categories.find((c) => c.slug === slug);

  if (!category) {
    return {
      title: 'Category Not Found',
      robots: { index: false, follow: true },
    };
  }

  const ogImg = category.imageUrl ? toSocialPreviewImageUrl(category.imageUrl) : undefined;

  return {
    title: `${category.name} — Men’s Collection`,
    description:
      category.description ||
      `Explore curated ${category.name} menswear at Pristine Fashion Closet in Lekki, Lagos.`,
    alternates: { canonical: `/categories/${category.slug}` },
    openGraph: {
      title: `${category.name} | Pristine Fashion Closet`,
      description:
        category.description ||
        `Explore curated ${category.name} menswear at Pristine Fashion Closet.`,
      images: ogImg ? [{ url: ogImg, width: 1000, height: 1200, alt: category.name }] : undefined,
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CategoryViewClient slug={slug} />;
}
