'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { useStore } from '@/store/useStore';
import { Footer } from './Footer';
import { Header } from './Header';
import { WhatsAppIcon } from './WhatsAppIcon';

const CartDrawer = dynamic(() => import('./CartDrawer').then((m) => m.CartDrawer), { ssr: false });
const QuickBuyDrawer = dynamic(() => import('./QuickBuyDrawer').then((m) => m.QuickBuyDrawer), {
  ssr: false,
});
const SearchModal = dynamic(() => import('./SearchModal').then((m) => m.SearchModal), {
  ssr: false,
});

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { toasts, dismissToast, storeSettings, isCartOpen, isSearchOpen, quickBuyProductId } =
    useStore();
  const [quickBuyMounted, setQuickBuyMounted] = useState(false);

  useEffect(() => {
    if (quickBuyProductId) setQuickBuyMounted(true);
  }, [quickBuyProductId]);

  const isAdmin = pathname.startsWith('/admin');
  const isCheckout = pathname.startsWith('/checkout');

  const waNum = storeSettings.whatsappNumberRaw || PROTOTYPE_CONFIG.whatsappNumberRaw;
  const whatsappUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(
    'Hello Pristine, please I need help with an item on your website.'
  )}`;

  return (
    <>
      {!isAdmin && <Header />}
      <main className={!isAdmin ? 'min-h-[70vh]' : 'min-h-screen'}>{children}</main>
      {!isAdmin && <Footer />}

      {!isAdmin && (
        <>
          {isCartOpen && <CartDrawer />}
          {quickBuyMounted && <QuickBuyDrawer />}
          {isSearchOpen && <SearchModal />}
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

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className={`pointer-events-none fixed z-[80] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 ${
            isAdmin
              ? 'top-20 right-4 sm:right-6'
              : 'bottom-6 left-1/2 -translate-x-1/2 sm:left-6 sm:translate-x-0'
          }`}
        >
          {toasts.map((item) => {
            const isSuccess = item.tone === 'success';
            const isWarning = item.tone === 'warning';
            return (
              <div
                key={item.id}
                role="status"
                className={`animate-toast-enter pointer-events-auto relative overflow-hidden rounded-md shadow-xl ${
                  isAdmin
                    ? 'border border-border-default bg-white text-brand-charcoal'
                    : isWarning
                    ? 'bg-status-warning text-white'
                    : isSuccess
                    ? 'border-l-4 border-brand-terracotta bg-brand-charcoal text-white'
                    : 'bg-brand-charcoal text-white'
                }`}
              >
                <div className="flex items-start gap-3 px-4 py-3.5 pr-9">
                  {isSuccess ? (
                    <CheckCircle2
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isAdmin ? 'text-status-success' : 'text-[#4ADE80]'
                      }`}
                    />
                  ) : isWarning ? (
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isAdmin ? 'text-status-error' : 'text-white'
                      }`}
                    />
                  ) : (
                    <Info
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isAdmin ? 'text-brand-terracotta' : 'text-white/80'
                      }`}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    {isAdmin && (
                      <p
                        className={`text-[10px] font-bold uppercase tracking-[0.14em] ${
                          isSuccess
                            ? 'text-status-success'
                            : isWarning
                            ? 'text-status-error'
                            : 'text-brand-terracotta'
                        }`}
                      >
                        {isSuccess ? 'Saved' : isWarning ? 'Attention' : 'Updated'}
                      </p>
                    )}
                    <p className="text-xs font-medium leading-snug">{item.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissToast(item.id)}
                    aria-label="Dismiss notification"
                    className={`absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-sm transition-colors ${
                      isAdmin
                        ? 'text-ink-muted hover:bg-surface-warm hover:text-brand-charcoal'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div
                  className={`animate-toast-progress h-0.5 w-full ${
                    isSuccess
                      ? 'bg-status-success'
                      : isWarning
                      ? isAdmin
                        ? 'bg-status-error'
                        : 'bg-white/70'
                      : 'bg-brand-terracotta'
                  }`}
                />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
