'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Instagram,
  MapPin,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { useStore } from '@/store/useStore';
import { BrandLogo } from './BrandLogo';
import { WhatsAppIcon } from './WhatsAppIcon';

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

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setMegaOpen(false);
    setMobileOpen(false);
    window.location.assign('/');
  };

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!megaOpen && !mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [megaOpen, mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const mobileWhatsappUrl = `https://wa.me/${
    storeSettings.whatsappNumberRaw || PROTOTYPE_CONFIG.whatsappNumberRaw
  }?text=${encodeURIComponent(
    'Hello Pristine, please I need help with sizing or placing an order.'
  )}`;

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
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="group relative flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle/90 bg-[#FAF8F5]/90 text-brand-charcoal shadow-[0_2px_10px_-4px_rgba(30,30,30,0.16)] backdrop-blur-md transition-all duration-300 hover:border-brand-terracotta/60 hover:bg-white hover:shadow-[0_4px_14px_-4px_rgba(192,86,33,0.22)] active:scale-95"
            >
              <span aria-hidden="true" className="relative flex h-3.5 w-[18px] flex-col justify-between">
                <span
                  className={`block h-[1.75px] w-full origin-center rounded-full bg-brand-charcoal transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-brand-terracotta ${
                    mobileOpen ? 'translate-y-[6.1px] rotate-45' : ''
                  }`}
                />
                <span
                  className={`block h-[1.75px] rounded-full bg-brand-terracotta transition-all duration-200 ease-out ${
                    mobileOpen ? 'w-0 opacity-0' : 'w-[12px] opacity-100 group-hover:w-full'
                  }`}
                />
                <span
                  className={`block h-[1.75px] origin-center rounded-full bg-brand-charcoal transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:bg-brand-terracotta ${
                    mobileOpen ? 'w-full -translate-y-[6.1px] -rotate-45' : 'w-[15px] group-hover:w-full'
                  }`}
                />
              </span>
            </button>
          </div>

          <Link
            href="/"
            onClick={handleLogoClick}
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
          <Link
            href="/"
            onClick={handleLogoClick}
            aria-label="Pristine Fashion Closet Home"
            className="shrink-0"
          >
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

        {/* Desktop Architectural Mega-Menu with Slow Silky Slide-In / Slide-Out */}
        <div
          aria-hidden={!megaOpen}
          className={`absolute inset-x-0 top-full z-40 hidden border-t border-border-subtle bg-white shadow-md transition-[opacity,transform,visibility] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block ${
            megaOpen
              ? 'visible pointer-events-auto translate-y-0 opacity-100'
              : 'invisible pointer-events-none -translate-y-4 opacity-0'
          }`}
        >
          <div className="mx-auto grid max-w-container grid-cols-12 gap-10 px-10 py-9">
            <div
              className={`col-span-7 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                megaOpen ? 'translate-y-0 opacity-100 delay-100' : '-translate-y-3 opacity-0 delay-0'
              }`}
            >
              <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                Categories
              </p>
              <div className="grid grid-cols-4 gap-x-6 gap-y-6">
                {categories.map((cat, idx) => (
                  <div
                    key={cat.slug}
                    className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      megaOpen ? 'translate-y-0 opacity-100' : '-translate-y-2.5 opacity-0'
                    }`}
                    style={{ transitionDelay: megaOpen ? `${110 + idx * 55}ms` : '0ms' }}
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
              className={`col-span-5 grid grid-cols-2 gap-6 border-l border-border-subtle pl-8 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                megaOpen ? 'translate-y-0 opacity-100 delay-200' : '-translate-y-3 opacity-0 delay-0'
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

      {/* Modern Frosted-Glass Mobile Navigation Drawer (Slow Sweet Bottom-Left Unfold) */}
      <div
        className={`fixed inset-0 z-50 transition-[visibility] duration-1000 lg:hidden ${
          mobileOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
        aria-label="Mobile Navigation"
      >
        {/* Warm Smoked Glass Backdrop */}
        <div
          onClick={() => setMobileOpen(false)}
          className={`fixed inset-0 bg-[#140E0B]/50 backdrop-blur-[6px] transition-opacity duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Glassmorphic Unfolding Menu Panel Anchored at Bottom-Left */}
        <div
          className={`fixed inset-y-0 left-0 flex w-[88%] max-w-[360px] origin-bottom-left flex-col overflow-hidden border-r border-white/60 bg-[#FDFBF7]/85 backdrop-blur-2xl backdrop-saturate-150 will-change-[transform,opacity] transition-[transform,opacity] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] [box-shadow:inset_-1px_0_0_rgba(255,255,255,0.65),18px_0_52px_-12px_rgba(20,14,10,0.42)] ${
            mobileOpen
              ? 'opacity-100 [transform:perspective(1400px)_translate3d(0,0,0)_scale(1)_rotateX(0deg)_rotateY(0deg)_rotateZ(0deg)]'
              : 'opacity-0 [transform:perspective(1400px)_translate3d(-16%,20%,0)_scale(0.76)_rotateX(12deg)_rotateY(-18deg)_rotateZ(-4deg)]'
          }`}
        >
          {/* Ambient Warm Terracotta Depth Glow Behind Frost */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-brand-terracotta/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-12 -left-16 h-52 w-52 rounded-full bg-[#D9B99B]/20 blur-3xl"
          />

          {/* Top Bar */}
          <div
            style={{ transitionDelay: mobileOpen ? '120ms' : '0ms' }}
            className={`relative z-10 flex items-center justify-between border-b border-brand-charcoal/10 bg-white/45 px-5 py-4 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              mobileOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
            }`}
          >
            <div>
              <BrandLogo variant="compact" />
              <p className="mt-0.5 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-brand-terracotta">
                Lekki · Curated Menswear
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              tabIndex={mobileOpen ? 0 : -1}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-brand-charcoal/15 bg-white/75 text-brand-charcoal shadow-sm backdrop-blur-md transition-all duration-200 hover:border-brand-terracotta hover:bg-white hover:text-brand-terracotta active:scale-95"
            >
              <X className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>

          <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4">
            {/* Frosted Quick Search Trigger */}
            <div
              style={{ transitionDelay: mobileOpen ? '160ms' : '0ms' }}
              className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                mobileOpen ? 'translate-x-0 translate-y-0 opacity-100' : '-translate-x-2 translate-y-2 opacity-0'
              }`}
            >
              <button
                type="button"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
                className="flex h-10 w-full items-center gap-2.5 rounded-full border border-white/80 bg-white/70 px-3.5 text-left text-xs text-ink-secondary shadow-[0_2px_12px_-6px_rgba(30,30,30,0.18)] backdrop-blur-md transition-colors hover:border-brand-terracotta/50 hover:bg-white"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-brand-terracotta" strokeWidth={1.9} />
                <span className="truncate">Search pieces, brands, sizes...</span>
              </button>

              {/* Curated Collections Glass Pills */}
              <div className="mt-4">
                <p className="px-1 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                  Featured Edits
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    { label: 'New Arrivals', href: '/shop?collection=new-arrivals' },
                    { label: 'Best Sellers', href: '/shop?collection=best-sellers' },
                    { label: 'Featured', href: '/shop?collection=featured' },
                    { label: 'Sale', href: '/shop?collection=sale' },
                  ].map((chip) => (
                    <Link
                      key={chip.href}
                      href={chip.href}
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-full border border-white/80 bg-white/65 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand-charcoal shadow-sm backdrop-blur-md transition-all hover:border-brand-terracotta/50 hover:bg-white hover:text-brand-terracotta"
                    >
                      {chip.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Primary Navigation Glass Cards */}
            <nav aria-label="Mobile menu" className="mt-5 space-y-1.5">
              {[
                { num: '01', label: 'Home', href: '/' },
                { num: '02', label: 'Shop All', href: '/shop' },
                { num: '03', label: 'Categories', href: '/categories' },
                { num: '04', label: 'Brands', href: '/brands' },
                { num: '05', label: 'Contact & Visit', href: '/contact' },
              ].map((link, idx) => {
                const active =
                  link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => setMobileOpen(false)}
                    style={{ transitionDelay: mobileOpen ? `${220 + idx * 75}ms` : '0ms' }}
                    className={`group flex items-center justify-between rounded-lg border px-3.5 py-3 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      mobileOpen
                        ? 'translate-x-0 translate-y-0 scale-100 opacity-100'
                        : '-translate-x-3 translate-y-2.5 scale-[0.97] opacity-0'
                    } ${
                      active
                        ? 'border-brand-terracotta/45 bg-white/90 text-brand-terracotta shadow-[0_6px_18px_-8px_rgba(192,86,33,0.28)]'
                        : 'border-white/70 bg-white/55 text-brand-charcoal hover:border-white hover:bg-white/85 hover:text-brand-terracotta'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`font-mono text-[10px] font-semibold tabular-nums ${
                          active ? 'text-brand-terracotta' : 'text-ink-muted group-hover:text-brand-terracotta'
                        }`}
                      >
                        {link.num}
                      </span>
                      <span className="font-display text-[13px] font-semibold uppercase tracking-[0.14em]">
                        {link.label}
                      </span>
                    </div>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        active
                          ? 'text-brand-terracotta'
                          : 'text-ink-muted group-hover:translate-x-0.5 group-hover:text-brand-terracotta'
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>

            {/* Secondary Utility Glass Tiles */}
            <div
              style={{ transitionDelay: mobileOpen ? '520ms' : '0ms' }}
              className={`mt-4 grid grid-cols-2 gap-2 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                mobileOpen ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
              }`}
            >
              <Link
                href="/wishlist"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-lg border border-white/75 bg-white/60 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-charcoal backdrop-blur-md transition-colors hover:border-brand-terracotta/40 hover:bg-white/85"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-brand-terracotta" />
                  Wishlist
                </span>
                <span className="rounded-full bg-brand-charcoal/10 px-1.5 py-0.5 text-[10px] tabular-nums">
                  {wishlist.length}
                </span>
              </Link>

              <Link
                href="/account"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-1.5 rounded-lg border border-white/75 bg-white/60 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-charcoal backdrop-blur-md transition-colors hover:border-brand-terracotta/40 hover:bg-white/85"
              >
                <User className="h-3.5 w-3.5 text-brand-terracotta" />
                Orders
              </Link>
            </div>
          </div>

          {/* Frosted Footer Card */}
          <div
            style={{ transitionDelay: mobileOpen ? '580ms' : '0ms' }}
            className={`relative z-10 border-t border-brand-charcoal/10 bg-white/50 px-5 py-4 backdrop-blur-md transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              mobileOpen ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            }`}
          >
            <p className="text-[11px] italic text-ink-secondary">{PROTOTYPE_CONFIG.tagline}</p>
            <div className="mt-1.5 flex items-start gap-1.5 text-[11px] text-brand-charcoal">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-brand-terracotta" />
              <span className="line-clamp-2">{storeSettings.storeAddress}</span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <a
                href={mobileWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={mobileOpen ? 0 : -1}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-charcoal px-3 py-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white shadow-sm transition-colors hover:bg-brand-terracotta"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <a
                href={storeSettings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={mobileOpen ? 0 : -1}
                aria-label="Pristine Instagram"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-brand-charcoal/15 bg-white/75 text-brand-charcoal transition-colors hover:border-brand-terracotta hover:text-brand-terracotta"
              >
                <Instagram className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
