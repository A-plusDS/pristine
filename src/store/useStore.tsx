'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CATEGORIES,
  COLLECTIONS,
  DELIVERY_ZONES,
  INITIAL_PROMO_BANNER,
  PROTOTYPE_CONFIG,
  STORE_PICKUP_LOCATIONS,
} from '@/data/catalog';
import { StorefrontBootstrapData } from '@/lib/catalog-service';
import { DEFAULT_STOREFRONT_CONTENT } from '@/lib/storefront-content';
import {
  buildWhatsAppEnquiryUrl as buildEnquiryUrl,
  buildWhatsAppOrderMessage as buildOrderMsg,
  buildWhatsAppOrderUrl as buildOrderUrl,
  formatNaira as formatNairaCurrency,
} from '@/lib/pricing';
import {
  Brand,
  CartItem,
  Category,
  Collection,
  DeliveryZone,
  DeliveryZoneId,
  FulfillmentType,
  Order,
  PaymentMethod,
  PromoBannerConfig,
  PublicProduct,
  StorePickupLocation,
  StoreSettings,
} from '@/types/commerce';

export const formatNaira = formatNairaCurrency;
export const buildWhatsAppEnquiryUrl = buildEnquiryUrl;
export const buildWhatsAppOrderMessage = buildOrderMsg;
export const buildWhatsAppOrderUrl = buildOrderUrl;

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'success' | 'warning';
}

interface AppliedPromoState {
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
  discountAmount: number;
  freeShipping: boolean;
  message: string;
}

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  fulfillmentType: FulfillmentType;
  deliveryZone?: DeliveryZoneId;
  pickupLocationId?: string;
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    country: string;
  };
  paymentMethod: PaymentMethod;
  customerNotes?: string;
}

export interface PlaceOrderResult {
  ok: boolean;
  order?: Order;
  authorizationUrl?: string;
  whatsappUrl?: string;
  error?: string;
}

interface StoreContextValue {
  mode: 'database' | 'seed-fallback';
  brands: Brand[];
  activeStorefrontBrands: Brand[];
  categories: Category[];
  collections: Collection[];
  promoBanner: PromoBannerConfig;
  pickupLocations: StorePickupLocation[];
  deliveryZones: DeliveryZone[];
  storeSettings: StoreSettings;

  publicProducts: PublicProduct[];
  getPublicProductBySlug: (slug: string) => PublicProduct | undefined;
  refreshCatalog: () => Promise<void>;

  cart: CartItem[];
  wishlist: string[];
  appliedPromoCode: string | null;
  appliedPromo: AppliedPromoState | null;
  cartSubtotal: number;
  cartDiscount: number;
  cartCount: number;
  addToCart: (productId: string, variantId: string, quantity?: number) => { ok: boolean; error?: string };
  updateCartQty: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  clearCartSilently: () => void;
  toggleWishlist: (productId: string) => void;
  applyPromoCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removePromoCode: () => void;

  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickBuyProductId: string | null;
  openQuickBuy: (productId: string) => void;
  closeQuickBuy: () => void;

  recentOrders: Order[];
  placeOrder: (input: PlaceOrderInput) => Promise<PlaceOrderResult>;
  recordRecentOrder: (order: Order) => void;

  toast: ToastMessage | null;
  toasts: ToastMessage[];
  showToast: (text: string, tone?: 'default' | 'success' | 'warning') => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'pristine_store_client_v1';

export function StoreProvider({
  children,
  initialStorefront,
}: {
  children: React.ReactNode;
  initialStorefront: StorefrontBootstrapData;
}) {
  const [storefront, setStorefront] = useState<StorefrontBootstrapData>(initialStorefront);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromoState | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);

  const [isCartOpen, setCartOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [quickBuyProductId, setQuickBuyProductId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Sync if SSR initial props update across navigations
  useEffect(() => {
    setStorefront(initialStorefront);
  }, [initialStorefront]);

  // Hydrate guest cart, wishlist, and recent session orders from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.cart)) {
          // Evict any items that have become Price on Request, unpublished, or have stale variant IDs
          const validVariantIds = new Set(
            initialStorefront.publicProducts
              .filter((p) => p.priceState.mode === 'VISIBLE')
              .flatMap((p) => p.variants.map((v) => v.id))
          );
          setCart(parsed.cart.filter((item: CartItem) => validVariantIds.has(item.variantId)));
        }
        if (Array.isArray(parsed.wishlist)) setWishlist(parsed.wishlist);
        if (Array.isArray(parsed.recentOrders)) setRecentOrders(parsed.recentOrders);
      }
    } catch {
      // ignore corrupted localStorage
    }
    setHydrated(true);
  }, [initialStorefront.publicProducts]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({ cart, wishlist, recentOrders: recentOrders.slice(0, 15) })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [hydrated, cart, wishlist, recentOrders]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((text: string, tone: 'default' | 'success' | 'warning' = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront/bootstrap', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as StorefrontBootstrapData;
      setStorefront(data);
    } catch {
      // keep existing catalog snapshot
    }
  }, []);

  const publicProducts = storefront.publicProducts;
  const getPublicProductBySlug = (slug: string) => publicProducts.find((p) => p.slug === slug);

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartDiscount = appliedPromo?.discountAmount ?? 0;

  const addToCart = (productId: string, variantId: string, quantity = 1) => {
    const product = publicProducts.find((p) => p.id === productId);
    if (!product) {
      return { ok: false, error: 'Product is currently unavailable.' };
    }
    if (product.priceState.mode !== 'VISIBLE') {
      showToast('This item is Price on Request — please enquire via WhatsApp.', 'warning');
      return { ok: false, error: 'Hidden-price items cannot be added to cart.' };
    }

    const variant = product.variants.find((v) => v.id === variantId);
    if (!variant || variant.stockQuantity <= 0) {
      showToast('Selected size is currently out of stock.', 'warning');
      return { ok: false, error: 'Selected variant is out of stock.' };
    }

    const effectivePrice = variant.priceOverride ?? product.priceState.effectivePrice;
    const primaryImage =
      product.images.find((i) => i.isPrimary)?.url ?? product.images[0]?.url ?? '';

    setCart((prev) => {
      const existing = prev.find((item) => item.variantId === variantId);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, variant.stockQuantity);
        return prev.map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: nextQty, maxStock: variant.stockQuantity, unitPrice: effectivePrice }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productSlug: product.slug,
          productTitle: product.title,
          brandName: product.brandName,
          variantId: variant.id,
          sku: variant.sku,
          size: variant.size,
          colorName: variant.colorName,
          colorHex: variant.colorHex,
          unitPrice: effectivePrice,
          imageUrl: primaryImage,
          quantity: Math.min(quantity, variant.stockQuantity),
          maxStock: variant.stockQuantity,
        },
      ];
    });

    showToast(`Added ${product.title} (${variant.size}) to bag`, 'success');
    return { ok: true };
  };

  const updateCartQty = (variantId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(variantId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: Math.min(quantity, item.maxStock) }
          : item
      )
    );
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
    showToast('Removed item from shopping bag');
  };

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
    showToast('Shopping bag cleared');
  }, [showToast]);

  const clearCartSilently = useCallback(() => {
    setCart([]);
    setAppliedPromo(null);
  }, []);

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', exists ? 'default' : 'success');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const applyPromoCode = async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return { ok: false, message: 'Enter a promo code.' };

    try {
      const res = await fetch('/api/promos/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: clean, subtotal: cartSubtotal }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        code?: string;
        discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
        discountAmount?: number;
        freeShipping?: boolean;
        message?: string;
      };

      if (!res.ok || !data.ok || !data.code) {
        return { ok: false, message: data.message || 'Invalid or inactive discount code.' };
      }

      setAppliedPromo({
        code: data.code,
        discountType: data.discountType!,
        discountAmount: data.discountAmount ?? 0,
        freeShipping: Boolean(data.freeShipping),
        message: data.message ?? `${data.code} applied`,
      });
      showToast(`Promo code ${data.code} applied`, 'success');
      return { ok: true, message: data.message ?? `${data.code} applied` };
    } catch {
      return { ok: false, message: 'Could not verify discount code right now.' };
    }
  };

  const removePromoCode = () => {
    setAppliedPromo(null);
    showToast('Promo code removed');
  };

  const openQuickBuy = (productId: string) => {
    const prod = publicProducts.find((p) => p.id === productId);
    if (!prod || prod.priceState.mode !== 'VISIBLE') {
      showToast('Price on Request items must be enquired via WhatsApp.', 'warning');
      return;
    }
    setQuickBuyProductId(productId);
  };

  const closeQuickBuy = () => setQuickBuyProductId(null);

  const recordRecentOrder = useCallback((order: Order) => {
    setRecentOrders((prev) => {
      const filtered = prev.filter((o) => o.orderNumber !== order.orderNumber);
      return [order, ...filtered];
    });
  }, []);

  const placeOrder = async (input: PlaceOrderInput): Promise<PlaceOrderResult> => {
    if (cart.length === 0) {
      return { ok: false, error: 'Your shopping bag is empty.' };
    }

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: input.customerEmail,
          fulfillmentType: input.fulfillmentType,
          deliveryZone: input.deliveryZone,
          pickupLocationId: input.pickupLocationId,
          shippingAddress: input.shippingAddress,
          promoCode: appliedPromo?.code ?? null,
          paymentMethod: input.paymentMethod,
          customerNotes: input.customerNotes,
          items: cart.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await res.json()) as {
        ok: boolean;
        order?: Order;
        authorizationUrl?: string;
        whatsappUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.order) {
        return { ok: false, error: data.error ?? 'Could not complete checkout.' };
      }

      if (data.authorizationUrl) {
        return {
          ok: true,
          order: data.order,
          authorizationUrl: data.authorizationUrl,
        };
      }

      recordRecentOrder(data.order);
      setCart([]);
      setAppliedPromo(null);
      await refreshCatalog();

      return {
        ok: true,
        order: data.order,
        whatsappUrl: data.whatsappUrl,
      };
    } catch {
      return { ok: false, error: 'Network error while placing order. Please try again.' };
    }
  };

  return (
    <StoreContext.Provider
      value={{
        mode: storefront.mode,
        brands: storefront.brands,
        activeStorefrontBrands: storefront.activeStorefrontBrands,
        categories: storefront.categories.length > 0 ? storefront.categories : CATEGORIES,
        collections: storefront.collections.length > 0 ? storefront.collections : COLLECTIONS,
        promoBanner: storefront.promoBanner ?? INITIAL_PROMO_BANNER,
        pickupLocations:
          storefront.pickupLocations.length > 0
            ? storefront.pickupLocations
            : STORE_PICKUP_LOCATIONS,
        deliveryZones:
          storefront.deliveryZones && storefront.deliveryZones.length > 0
            ? storefront.deliveryZones
            : DELIVERY_ZONES,
        storeSettings: storefront.storeSettings ?? {
          whatsappNumberRaw: PROTOTYPE_CONFIG.whatsappNumberRaw,
          whatsappDisplay: PROTOTYPE_CONFIG.whatsappDisplay,
          supportEmail: PROTOTYPE_CONFIG.supportEmail,
          instagramHandle: PROTOTYPE_CONFIG.instagramHandle,
          instagramUrl: PROTOTYPE_CONFIG.instagramUrl,
          storeAddress: PROTOTYPE_CONFIG.storeAddress,
          deliveryEstimateLagos: PROTOTYPE_CONFIG.deliveryEstimateLagos,
          deliveryEstimateNationwide: PROTOTYPE_CONFIG.deliveryEstimateNationwide,
          deliverySummaryShort: PROTOTYPE_CONFIG.deliverySummaryShort,
          deliveryConditionsNote: PROTOTYPE_CONFIG.deliveryConditionsNote,
          tickerText: PROTOTYPE_CONFIG.tickerText,
          storefrontContent: DEFAULT_STOREFRONT_CONTENT,
        },
        publicProducts,
        getPublicProductBySlug,
        refreshCatalog,
        cart,
        wishlist,
        appliedPromoCode: appliedPromo?.code ?? null,
        appliedPromo,
        cartSubtotal,
        cartDiscount,
        cartCount,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        clearCartSilently,
        toggleWishlist,
        applyPromoCode,
        removePromoCode,
        isCartOpen,
        setCartOpen,
        isSearchOpen,
        setSearchOpen,
        quickBuyProductId,
        openQuickBuy,
        closeQuickBuy,
        recentOrders,
        placeOrder,
        recordRecentOrder,
        toast: toasts[toasts.length - 1] ?? null,
        toasts,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
