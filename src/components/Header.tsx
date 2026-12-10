'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { useStore } from '@/store/useStore';
import { BrandLogo } from './BrandLogo';

const TICKER_TEXT = 'EST. DELIVERY: 24–48 HRS IN LAGOS · 48–72 HRS NATIONWIDE';

export function Header() {
  const pathname = usePathname();
  const {
    cartCount,
    wishlist,
    setCartOpen,
    setSearchOpen,
    activeStorefrontBrands,
    categories,
    storeSettings,
  } = useStore();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!megaOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMegaOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [megaOpen]);

  const navLinkClass = (active: boolean) =>
    `relative py-1 text-[12px] font-medium uppercase tracking-[0.12em] transition-colors duration-200 ${
      active
        ? 'text-brand-terracotta after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:bg-brand-terracotta'
        : 'text-brand-charcoal hover:text-brand-terracotta'
    }`;

  return (
    <>
      {/* Continuous Seamless Right-to-Left Delivery Ticker */}
      <div className="overflow-hidden bg-brand-charcoal text-white">
        <div className="flex h-8 items-center">
          <div className="animate-ticker flex items-center text-[10px] font-medium uppercase tracking-[0.16em] sm:text-[11px]">
            {[0, 1].map((dup) => (
              <div key={dup} aria-hidden={dup === 1} className="flex shrink-0 items-center">
                {Array.from({ length: 4 }).map((_, i) => (
                  <span key={`${dup}-${i}`} className="inline-flex shrink-0 items-center whitespace-nowrap">
                    <span className="px-6">{storeSettings.tickerText || TICKER_TEXT}</span>
                    <span className="text-brand-terracotta">•</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pure White Architectural Header */}
      <header
        className="sticky top-0 z-40 border-b border-border-subtle bg-white"
        onMouseLeave={() => setMegaOpen(false)}
      >
        {/* Mobile Header (< lg): True 3-column grid so Pristine logo is mathematically centered */}
        <div className="mx-auto grid h-[64px] max-w-container grid-cols-[1fr_auto_1fr] items-center px-3 sm:h-[72px] sm:px-6 lg:hidden">
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-md text-brand-charcoal hover:text-brand-terracotta"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>

          <Link
            href="/"
            aria-label="Pristine Fashion Closet Home"
            className="flex items-center justify-center"
          >
            <BrandLogo variant="navbar" />
          </Link>

          <div className="flex items-center justify-end gap-0.5">
            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlist.length} items)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-md text-brand-charcoal transition-colors hover:text-brand-terracotta"
            >
              <Heart className="h-[19px] w-[19px]" strokeWidth={1.75} />
              {wishlist.length > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-charcoal px-1 text-[9px] font-semibold leading-none text-white tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-md text-brand-charcoal transition-colors hover:text-brand-terracotta"
            >
              <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.75} />
              <span
                className={`absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold leading-none text-white tabular-nums ${
                  cartCount > 0 ? 'bg-brand-terracotta' : 'bg-brand-charcoal'
                }`}
              >
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Header (lg+): Preserved Luxury Retail Navigation */}
        <div className="mx-auto hidden h-[82px] max-w-container items-center justify-between gap-4 px-10 lg:flex">
          <Link href="/" aria-label="Pristine Fashion Closet Home" className="shrink-0">
            <BrandLogo variant="navbar" />
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-8">
            <Link href="/" className={navLinkClass(pathname === '/')}>
              Home
            </Link>
            <Link href="/shop" className={navLinkClass(pathname === '/shop')}>
              Shop
            </Link>

            <div className="relative" onMouseEnter={() => setMegaOpen(true)}>
              <button
                type="button"
                onClick={() => setMegaOpen((v) => !v)}
                aria-expanded={megaOpen}
                className={`inline-flex items-center gap-1 py-2 ${navLinkClass(
                  pathname.startsWith('/categories')
                )}`}
              >
                Categories
                <ChevronDown
                  className={`h-3 w-3 transition-transform duration-200 ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            <Link href="/brands" className={navLinkClass(pathname === '/brands')}>
              Brands
            </Link>
            <Link href="/contact" className={navLinkClass(pathname === '/contact')}>
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products, brands and styles"
              className="flex h-9 w-9 items-center justify-center rounded-md text-brand-charcoal transition-colors hover:text-brand-terracotta"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>

            <Link
              href="/account"
              aria-label="Order Lookup"
              className="flex h-9 w-9 items-center justify-center rounded-md text-brand-charcoal transition-colors hover:text-brand-terracotta"
            >
              <User className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </Link>

            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlist.length} items)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-md text-brand-charcoal transition-colors hover:text-brand-terracotta"
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.75} />
              {wishlist.length > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-charcoal px-1 text-[9px] font-semibold leading-none text-white tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative flex h-9 w-9 items-center justify-center rounded-md text-brand-charcoal transition-colors hover:text-brand-terracotta"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span
                className={`absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold leading-none text-white tabular-nums ${
                  cartCount > 0 ? 'bg-brand-terracotta' : 'bg-brand-charcoal'
                }`}
              >
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Single Global Mobile Search Bar Below Header */}
        <div className="border-t border-border-subtle/70 bg-white px-4 py-2 lg:hidden">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search products, brands and styles"
            className="flex h-10 w-full items-center gap-2.5 rounded-md border border-border-subtle bg-surface-warm/70 px-3.5 text-left text-[13px] text-ink-muted transition-colors active:border-brand-terracotta"
          >
            <Search className="h-4 w-4 shrink-0 text-ink-secondary" strokeWidth={1.75} />
            <span className="truncate">Search products, brands or styles...</span>
          </button>
        </div>

        {/* Desktop Architectural Mega-Menu with Smooth Slide-In / Slide-Out */}
        <div
          aria-hidden={!megaOpen}
          className={`absolute inset-x-0 top-full z-40 hidden border-t border-border-subtle bg-white shadow-md transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block ${
            megaOpen
              ? 'visible pointer-events-auto translate-y-0 opacity-100'
              : 'invisible pointer-events-none -translate-y-2.5 opacity-0'
          }`}
        >
          <div className="mx-auto grid max-w-container grid-cols-12 gap-10 px-10 py-9">
            <div
              className={`col-span-7 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                megaOpen ? 'translate-y-0 opacity-100 delay-75' : '-translate-y-2 opacity-0 delay-0'
              }`}
            >
              <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                Categories
              </p>
              <div className="grid grid-cols-4 gap-x-6 gap-y-6">
                {categories.map((cat, idx) => (
                  <div
                    key={cat.slug}
                    className={`transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      megaOpen ? 'translate-y-0 opacity-100' : '-translate-y-1.5 opacity-0'
                    }`}
                    style={{ transitionDelay: megaOpen ? `${60 + idx * 25}ms` : '0ms' }}
                  >
                    <Link
                      href={`/categories/${cat.slug}`}
                      onClick={() => setMegaOpen(false)}
                      tabIndex={megaOpen ? 0 : -1}
                      className="text-xs font-semibold uppercase tracking-[0.1em] text-brand-charcoal transition-colors hover:text-brand-terracotta"
                    >
                      {cat.name}
                    </Link>
                    <ul className="mt-2 space-y-1.5">
                      {cat.subCategories.map((sub) => (
                        <li key={sub}>
                          <Link
                            href={`/shop?category=${cat.slug}&sub=${encodeURIComponent(sub)}`}
                            onClick={() => setMegaOpen(false)}
                            tabIndex={megaOpen ? 0 : -1}
                            className="text-xs text-ink-secondary transition-colors hover:text-brand-burnt-orange"
                          >
                            {sub}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div
              className={`col-span-5 grid grid-cols-2 gap-6 border-l border-border-subtle pl-8 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                megaOpen ? 'translate-y-0 opacity-100 delay-150' : '-translate-y-2 opacity-0 delay-0'
              }`}
            >
              <div>
                <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                  Shop by Brand
                </p>
                <div className="flex flex-col gap-2">
                  {activeStorefrontBrands.slice(0, 8).map((brand) => (
                    <Link
                      key={brand.id}
                      href={`/shop?brand=${brand.slug}`}
                      onClick={() => setMegaOpen(false)}
                      tabIndex={megaOpen ? 0 : -1}
                      className="text-xs font-medium text-brand-charcoal transition-colors hover:text-brand-terracotta"
                    >
                      {brand.name}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                  Edits &amp; Collections
                </p>
                <div className="flex flex-col gap-2.5">
                  {[
                    { label: 'New Arrivals', href: '/shop?collection=new-arrivals' },
                    { label: 'Best Sellers', href: '/shop?collection=best-sellers' },
                    { label: 'Featured Collection', href: '/shop?collection=featured' },
                    { label: 'Sale', href: '/shop?collection=sale' },
                  ].map((col) => (
                    <Link
                      key={col.href}
                      href={col.href}
                      onClick={() => setMegaOpen(false)}
                      tabIndex={megaOpen ? 0 : -1}
                      className="text-xs font-medium text-brand-charcoal transition-colors hover:text-brand-terracotta"
                    >
                      {col.label}
                    </Link>
                  ))}
                </div>
                <div className="mt-6 border-t border-border-subtle pt-4">
                  <p className="text-[11px] leading-relaxed text-ink-secondary">
                    Visit {storeSettings.storeAddress} or message{' '}
                    <span className="font-medium text-brand-charcoal">
                      {storeSettings.whatsappDisplay}
                    </span>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Clean, Simplified Mobile Hamburger Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="animate-slide-in-left fixed inset-y-0 left-0 flex w-[82%] max-w-xs flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <BrandLogo variant="compact" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="flex h-9 w-9 items-center justify-center rounded-md text-brand-charcoal hover:bg-surface-warm"
              >
                <X className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <nav aria-label="Mobile menu" className="divide-y divide-border-subtle/70">
                {[
                  { label: 'Home', href: '/' },
                  { label: 'Shop', href: '/shop' },
                  { label: 'Categories', href: '/categories' },
                  { label: 'Brands', href: '/brands' },
                  { label: 'Contact', href: '/contact' },
                  { label: 'Wishlist', href: '/wishlist' },
                  { label: 'Order Lookup', href: '/account' },
                ].map((link) => {
                  const active =
                    link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className={`block py-3.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                        active
                          ? 'text-brand-terracotta'
                          : 'text-brand-charcoal hover:text-brand-terracotta'
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-border-subtle px-5 py-4 text-[11px] text-ink-muted">
              <p className="italic">{PROTOTYPE_CONFIG.tagline}</p>
              <p className="mt-1">{storeSettings.storeAddress}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
