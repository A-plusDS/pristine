'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import { PristineLoader } from '@/components/PristineLoader';

function ShopInner() {
  const params = useSearchParams();
  return (
    <CatalogBrowser
      initialCategory={params.get('category')}
      initialCollection={params.get('collection')}
      initialSubCategory={params.get('sub')}
      initialBrand={params.get('brand')}
      initialQuery={params.get('q')}
    />
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-container px-6 py-16">
          <PristineLoader size="lg" label="Curating the Pristine edit..." />
        </div>
      }
    >
      <ShopInner />
    </Suspense>
  );
}
