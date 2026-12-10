import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Delivery Zones, Pickup & Store Policies',
  description:
    'View approved delivery charges across Lekki, Lagos Island, Mainland, and other Nigerian states, plus store pickup and exchange policies.',
  alternates: { canonical: '/policies' },
};

export default function PoliciesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
