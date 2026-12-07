'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { useStore } from '@/store/useStore';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { Header } from './Header';
import { QuickBuyDrawer } from './QuickBuyDrawer';
import { SearchModal } from './SearchModal';
import { WhatsAppIcon } from './WhatsAppIcon';

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { toast } = useStore();
  const isAdmin = pathname.startsWith('/admin');
  const isCheckout = pathname.startsWith('/checkout');

  const whatsappUrl = `https://wa.me/${PROTOTYPE_CONFIG.whatsappNumberRaw}?text=${encodeURIComponent(
    'Hello Pristine Fashion Closet, I would like assistance with an order.'
  )}`;

  return (
    <>
      {!isAdmin && <Header />}
      <main className={!isAdmin ? 'min-h-[70vh]' : 'min-h-screen'}>{children}</main>
      {!isAdmin && <Footer />}

      {!isAdmin && (
        <>
          <CartDrawer />
          <QuickBuyDrawer />
          <SearchModal />
          {!isCheckout && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Pristine Fashion Closet on WhatsApp"
              className="fixed right-4 bottom-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform duration-200 hover:scale-105 hover:bg-[#1EBE5D] sm:right-5 sm:bottom-5 sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs sm:font-semibold"
            >
              <WhatsAppIcon className="h-6 w-6 sm:h-5 sm:w-5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          )}
        </>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-md px-5 py-3 text-xs font-medium shadow-lg sm:left-6 sm:translate-x-0 ${
            toast.tone === 'warning'
              ? 'bg-status-warning text-white'
              : toast.tone === 'success'
              ? 'border-l-4 border-brand-terracotta bg-brand-charcoal text-white'
              : 'bg-brand-charcoal text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </>
  );
}
