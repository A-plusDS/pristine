'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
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
  const { toasts, dismissToast, storeSettings, isCartOpen, isSearchOpen, quickBuyProductId } =
    useStore();
  const [quickBuyMounted, setQuickBuyMounted] = useState(false);
  const [conciergeReady, setConciergeReady] = useState(false);

  useEffect(() => {
    if (quickBuyProductId) setQuickBuyMounted(true);
  }, [quickBuyProductId]);

  useEffect(() => {
    const timer = window.setTimeout(() => setConciergeReady(true), 120);
    return () => window.clearTimeout(timer);
  }, []);

  const isAdmin = pathname.startsWith('/admin');
  const isCheckout = pathname.startsWith('/checkout');
  const isProductPage = pathname.startsWith('/product/');
  const hasOverlayOpen = isCartOpen || isSearchOpen || Boolean(quickBuyProductId);
  const showFloatingWhatsApp = conciergeReady && !hasOverlayOpen;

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
              aria-hidden={!showFloatingWhatsApp}
              tabIndex={showFloatingWhatsApp ? 0 : -1}
              className={`group fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-[#160F0B]/90 text-white shadow-[0_14px_34px_-8px_rgba(18,11,8,0.55)] backdrop-blur-xl transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-brand-terracotta/60 hover:bg-[#1D130E]/95 hover:shadow-[0_18px_40px_-8px_rgba(192,86,33,0.28)] sm:right-5 sm:bottom-5 sm:h-auto sm:w-auto sm:gap-2.5 sm:py-2 sm:pr-4 sm:pl-2 ${
                isProductPage ? 'hidden lg:inline-flex' : 'inline-flex'
              } ${
                showFloatingWhatsApp
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none translate-y-3 opacity-0'
              }`}
            >
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#25D366]/40 bg-[#25D366]/15 text-[#25D366] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:bg-[#25D366]/20">
                <WhatsAppIcon className="h-4 w-4" />
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full border border-[#160F0B] bg-[#25D366]" />
                </span>
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#D6CEC6]">
                  Style Desk
                </span>
                <span className="block text-xs font-medium tracking-[0.02em] text-white">
                  Chat on WhatsApp
                </span>
              </span>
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
