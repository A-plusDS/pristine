import React from 'react';
import { PristineLoader } from '@/components/PristineLoader';

export default function AdminLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-porcelain px-4">
      <PristineLoader size="lg" label="Loading Admin Dashboard..." />
    </div>
  );
}
