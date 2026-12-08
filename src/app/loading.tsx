import React from 'react';
import { PristineLoader } from '@/components/PristineLoader';

export default function RootLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <PristineLoader size="lg" label="Curating your Pristine view..." />
    </div>
  );
}
