'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CatalogBrowser } from '@/components/CatalogBrowser';

function ShopInner() {
  const params = useSearchParams();
  return (
    <CatalogBrowser
      initialCategory={params.get('category')}
      initialCollection={params.get('collection')}
      initialSubCategory={params.get('sub')}
      initialBrand={params.get('brand')}
    />
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-container px-6 py-16 text-sm text-ink-secondary">
          Loading Pristine Shop...
        </div>
      }
    >
      <ShopInner />
    </Suspense>
  );
}
