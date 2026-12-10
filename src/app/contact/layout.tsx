import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Contact & Visit Us — Lekki, Lagos',
  description:
    'Message Pristine Fashion Closet on WhatsApp, email, or visit our Lekki boutique for styling help, orders, and store pickup.',
  alternates: { canonical: '/contact' },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
