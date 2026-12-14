'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Pencil,
  Phone,
  Plus,
  Printer,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Upload,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { CategoriesManagerPanel } from '@/components/admin/CategoriesManagerPanel';
import { ProductEditorModal } from '@/components/admin/ProductEditorModal';
import { StoreSettingsPanel } from '@/components/admin/StoreSettingsPanel';
import { StorefrontEditorPanel } from '@/components/admin/StorefrontEditorPanel';
import {
  playOrderChime,
  primeOrderAlertAudio,
  requestOrderNotificationPermission,
  sendDesktopOrderNotification,
  triggerOrderHaptics,
} from '@/lib/admin-alerts';
import { AdminSession } from '@/lib/auth';
import { AdminBootstrapData } from '@/lib/catalog-service';
import {
  ALL_ORDER_STATUSES,
  formatOrderStatusLabel,
  getAllowedOrderStatuses,
  isUnpaidOnlineCheckout,
} from '@/lib/order-statuses';
import { buildBuyerPackingSlipWhatsAppUrl } from '@/lib/pricing';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { validateVideoUploadFile } from '@/lib/upload-validation';
import { formatNaira, useStore } from '@/store/useStore';
import { AdminProduct, Brand, Order, OrderStatus, PromoCode } from '@/types/commerce';

type AdminTab =
  | 'overview'
  | 'products'
  | 'brands'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'storefront'
  | 'promotions'
  | 'settings';

export function AdminDashboardClient({
  initialData,
  session,
}: {
  initialData: AdminBootstrapData;
  session: AdminSession;
}) {
  const router = useRouter();
  const { refreshCatalog, showToast } = useStore();

  const [brands, setBrands] = useState<Brand[]>(initialData.brands);
  const [categories, setCategories] = useState(initialData.categories);
  const [collections, setCollections] = useState(initialData.collections);
  const [adminProducts, setAdminProducts] = useState<AdminProduct[]>(initialData.adminProducts);
  const [orders, setOrders] = useState<Order[]>(initialData.orders);
  const [customers, setCustomers] = useState(initialData.customers);
  const [promoBanner, setPromoBanner] = useState(initialData.promoBanner);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(initialData.promoCodes);
  const [deliveryZones, setDeliveryZones] = useState(initialData.deliveryZones);
  const [pickupLocations, setPickupLocations] = useState(initialData.pickupLocations);
  const [storeSettings, setStoreSettings] = useState(initialData.storeSettings);

  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [notifPermission, setNotifPermission] = useState<string>('default');
  const [newOrderIds, setNewOrderIds] = useState<string[]>([]);
  const knownOrderIdsRef = useRef<Set<string>>(
    new Set(
      initialData.orders.filter((o) => !isUnpaidOnlineCheckout(o)).map((o) => o.id)
    )
  );
  const alertsEnabledRef = useRef(true);
  const baseTitleRef = useRef<string>('Admin Dashboard — Pristine Fashion Closet');

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [productSearch, setProductSearch] = useState('');
  const [productBrandFilter, setProductBrandFilter] = useState<string>('all');
  const [priceVisibilityFilter, setPriceVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>(
    'all'
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);

  const [brandSearch, setBrandSearch] = useState('');
  const [brandStatusFilter, setBrandStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [brandPage, setBrandPage] = useState(1);
  const BRANDS_PER_PAGE = 20;
  const [newBrandName, setNewBrandName] = useState('');
  const [brandFormError, setBrandFormError] = useState<string | null>(null);
  const [renamingBrandId, setRenamingBrandId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [deletingBrand, setDeletingBrand] = useState<Brand | null>(null);
  const [reassignBrandId, setReassignBrandId] = useState<string>('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [showUnpaidOnlineCheckouts, setShowUnpaidOnlineCheckouts] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [packingSlipOrder, setPackingSlipOrder] = useState<Order | null>(null);

  const [bannerDraft, setBannerDraft] = useState(promoBanner);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoType, setNewPromoType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING'>(
    'PERCENTAGE'
  );
  const [newPromoVal, setNewPromoVal] = useState(15);
  const [newPromoMin, setNewPromoMin] = useState(25000);

  const reloadAdmin = useCallback(async (options?: { notifyNew?: boolean }) => {
    try {
      const res = await fetch('/api/admin/bootstrap', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as AdminBootstrapData;

      const activeIncoming = data.orders.filter((o) => !isUnpaidOnlineCheckout(o));
      const freshOrders = activeIncoming.filter((o) => !knownOrderIdsRef.current.has(o.id));
      activeIncoming.forEach((o) => knownOrderIdsRef.current.add(o.id));

      setBrands(data.brands);
      setCategories(data.categories);
      setCollections(data.collections);
      setAdminProducts(data.adminProducts);
      setOrders(data.orders);
      setCustomers(data.customers);
      setPromoBanner(data.promoBanner);
      setPromoCodes(data.promoCodes);
      setDeliveryZones(data.deliveryZones);
      setPickupLocations(data.pickupLocations);
      setStoreSettings(data.storeSettings);

      if (options?.notifyNew && freshOrders.length > 0) {
        const newest = freshOrders[0];
        setNewOrderIds((prev) => Array.from(new Set([...freshOrders.map((o) => o.id), ...prev])));
        showToast(
          `New Order #${newest.orderNumber} (${formatNaira(newest.totalAmount)}) from ${newest.customerName}`,
          'success'
        );

        if (alertsEnabledRef.current) {
          void playOrderChime();
          triggerOrderHaptics();
          sendDesktopOrderNotification(newest, () => {
            setActiveTab('orders');
            setSelectedOrder(newest);
            setNewOrderIds((prev) => prev.filter((id) => id !== newest.id));
          });
        }
      }

      if (!options?.notifyNew) {
        await refreshCatalog();
      }
    } catch {
      // keep current state
    }
  }, [refreshCatalog, showToast]);

  useEffect(() => {
    alertsEnabledRef.current = alertsEnabled;
  }, [alertsEnabled]);

  useEffect(() => {
    baseTitleRef.current = document.title;
    try {
      const saved = localStorage.getItem('pristine_admin_alerts_v1');
      if (saved === 'false') setAlertsEnabled(false);
    } catch {
      // ignore storage access issues
    }
    if ('Notification' in window) {
      setNotifPermission(Notification.permission);
    }

    const unlock = () => {
      void primeOrderAlertAudio();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      void reloadAdmin({ notifyNew: true });
    }, 12_000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void reloadAdmin({ notifyNew: true });
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [reloadAdmin]);

  useEffect(() => {
    if (newOrderIds.length > 0) {
      document.title = `(${newOrderIds.length} New Order) Pristine Admin`;
    } else {
      document.title = baseTitleRef.current;
    }
  }, [newOrderIds.length]);

  const handleToggleAlerts = async () => {
    const next = !alertsEnabled;
    setAlertsEnabled(next);
    try {
      localStorage.setItem('pristine_admin_alerts_v1', String(next));
    } catch {
      // ignore
    }
    if (next) {
      await primeOrderAlertAudio();
      const perm = await requestOrderNotificationPermission();
      setNotifPermission(perm);
      await playOrderChime();
      triggerOrderHaptics();
      showToast('Live order chime, haptics & alerts enabled', 'success');
    } else {
      showToast('Live order sound & haptics muted');
    }
  };

  const handleTestAlert = async () => {
    await primeOrderAlertAudio();
    const perm = await requestOrderNotificationPermission();
    setNotifPermission(perm);
    await playOrderChime();
    triggerOrderHaptics();
    showToast('Order alert chime & haptics triggered', 'success');
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    router.push('/admin/login');
    router.refresh();
  };

  const uploadAdminImage = async (
    file: File,
    folder: 'products' | 'brands' = 'products'
  ): Promise<{ ok: boolean; url?: string; error?: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);
    const res = await fetch('/api/admin/uploads', { method: 'POST', body: formData });
    const data = (await res.json()) as { ok: boolean; url?: string; error?: string };
    return data;
  };

  /** Uploads short product video clips directly from browser to Cloudinary to bypass API body caps. */
  const uploadAdminVideo = async (
    file: File
  ): Promise<{ ok: boolean; url?: string; error?: string }> => {
    const validation = validateVideoUploadFile(file);
    if (!validation.ok) {
      return { ok: false, error: validation.error };
    }

    const signRes = await fetch('/api/admin/uploads/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: 'videos', resourceType: 'video' }),
    });
    const signData = (await signRes.json()) as {
      ok?: boolean;
      error?: string;
      apiKey?: string;
      timestamp?: number;
      folder?: string;
      signature?: string;
      uploadUrl?: string;
    };

    if (
      !signRes.ok ||
      !signData.ok ||
      !signData.uploadUrl ||
      !signData.apiKey ||
      !signData.signature ||
      !signData.timestamp ||
      !signData.folder
    ) {
      return { ok: false, error: signData.error ?? 'Could not initialize video upload.' };
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signData.apiKey);
    formData.append('timestamp', String(signData.timestamp));
    formData.append('folder', signData.folder);
    formData.append('signature', signData.signature);

    const cloudRes = await fetch(signData.uploadUrl, {
      method: 'POST',
      body: formData,
    });
    const cloudData = (await cloudRes.json()) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!cloudRes.ok || !cloudData.secure_url) {
      return { ok: false, error: cloudData.error?.message ?? 'Cloudinary video upload failed.' };
    }

    return { ok: true, url: cloudData.secure_url };
  };

  const brandNameById = useMemo(() => {
    const map = new Map<string, Brand>();
    brands.forEach((b) => map.set(b.id, b));
    return map;
  }, [brands]);

  const productCountByBrandId = useMemo(() => {
    const counts = new Map<string, number>();
    adminProducts.forEach((p) => {
      counts.set(p.brandId, (counts.get(p.brandId) ?? 0) + 1);
    });
    return counts;
  }, [adminProducts]);

  const activeOrders = useMemo(
    () => orders.filter((o) => !isUnpaidOnlineCheckout(o)),
    [orders]
  );
  const unpaidOnlineCount = orders.length - activeOrders.length;

  const metrics = useMemo(() => {
    const paidOrders = activeOrders.filter((o) => o.paymentStatus === 'COMPLETED');
    const revenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const openOrdersCount = activeOrders.filter(
      (o) => !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.orderStatus)
    ).length;
    const lowStockVariants = adminProducts.flatMap((p) =>
      p.variants
        .filter((v) => v.stockQuantity <= v.lowStockThreshold)
        .map((v) => ({ productId: p.id, productTitle: p.title, ...v }))
    );
    const hiddenPriceCount = adminProducts.filter((p) => !p.isPriceVisible).length;
    const publishedCount = adminProducts.filter((p) => p.isPublished).length;
    const activePromoCount = promoCodes.filter((c) => c.isActive).length;
    return {
      revenue,
      paidOrdersCount: paidOrders.length,
      totalOrders: activeOrders.length,
      avgOrderValue: paidOrders.length ? Math.round(revenue / paidOrders.length) : 0,
      openOrdersCount,
      lowStockVariants,
      hiddenPriceCount,
      publishedCount,
      draftCount: adminProducts.length - publishedCount,
      activePromoCount,
    };
  }, [activeOrders, adminProducts, promoCodes]);

  const filteredProducts = useMemo(() => {
    return adminProducts.filter((p) => {
      if (priceVisibilityFilter === 'visible' && !p.isPriceVisible) return false;
      if (priceVisibilityFilter === 'hidden' && p.isPriceVisible) return false;
      if (productBrandFilter !== 'all' && p.brandId !== productBrandFilter) return false;
      if (productSearch.trim()) {
        const q = productSearch.toLowerCase();
        const brandName = brandNameById.get(p.brandId)?.name.toLowerCase() ?? '';
        const tags = (p.tags ?? []).join(' ').toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          brandName.includes(q) ||
          tags.includes(q) ||
          p.categorySlug.toLowerCase().includes(q) ||
          p.variants.some((v) => v.sku.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [adminProducts, priceVisibilityFilter, productBrandFilter, productSearch, brandNameById]);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    return [...brands]
      .filter((b) => {
        if (brandStatusFilter === 'active' && !b.isActive) return false;
        if (brandStatusFilter === 'inactive' && b.isActive) return false;
        if (q && !b.name.toLowerCase().includes(q) && !b.slug.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [brands, brandSearch, brandStatusFilter]);

  const baseVisibleOrders = showUnpaidOnlineCheckouts ? orders : activeOrders;

  const filteredOrders = useMemo(() => {
    return baseVisibleOrders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.orderStatus !== orderStatusFilter) return false;
      if (orderSearch.trim()) {
        const q = orderSearch.toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          (o.customerEmail ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [baseVisibleOrders, orderStatusFilter, orderSearch]);

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ElementType;
    badge?: number;
    hasNew?: boolean;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Prices', icon: Package, badge: adminProducts.length },
    { id: 'brands', label: 'Brands', icon: Award, badge: brands.length },
    { id: 'categories', label: 'Categories', icon: FolderTree, badge: categories.length },
    {
      id: 'orders',
      label: 'Orders',
      icon: ShoppingBag,
      badge: metrics.openOrdersCount,
      hasNew: newOrderIds.length > 0,
    },
    { id: 'customers', label: 'Customers', icon: Users, badge: customers.length },
    {
      id: 'storefront',
      label: 'Storefront Look & Hero',
      icon: Sparkles,
    },
    {
      id: 'promotions',
      label: 'Banners & Promos',
      icon: Megaphone,
      badge: metrics.activePromoCount,
    },
    {
      id: 'settings',
      label: 'Store & Delivery',
      icon: Truck,
      badge: deliveryZones.length,
    },
  ];

  const createBrandApi = async (
    name: string
  ): Promise<{ ok: boolean; brand?: Brand; error?: string }> => {
    const res = await fetch('/api/admin/brands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    const data = (await res.json()) as { ok: boolean; brand?: Brand; error?: string };
    if (res.ok && data.ok && data.brand) {
      await reloadAdmin();
      showToast(`Brand "${data.brand.name}" added`, 'success');
    }
    return data;
  };

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setBrandFormError(null);
    const res = await createBrandApi(newBrandName);
    if (!res.ok) {
      setBrandFormError(res.error ?? 'Could not add brand.');
      return;
    }
    setNewBrandName('');
  };

  const handleSaveRename = async (brandId: string) => {
    setRenameError(null);
    const res = await fetch('/api/admin/brands', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: brandId, name: renameDraft }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setRenameError(data.error ?? 'Could not rename brand.');
      return;
    }
    setRenamingBrandId(null);
    setRenameDraft('');
    await reloadAdmin();
    showToast('Brand renamed', 'success');
  };

  const toggleBrandActiveApi = async (brand: Brand) => {
    const res = await fetch('/api/admin/brands', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: brand.id, isActive: !brand.isActive }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast(
        !brand.isActive ? `"${brand.name}" activated` : `"${brand.name}" deactivated`,
        !brand.isActive ? 'success' : 'warning'
      );
    }
  };

  const handleBrandLogoFile = async (brandId: string, file?: File | null) => {
    if (!file) return;
    const uploaded = await uploadAdminImage(file, 'brands');
    if (!uploaded.ok || !uploaded.url) {
      showToast(uploaded.error ?? 'Could not upload brand logo.', 'warning');
      return;
    }
    await fetch('/api/admin/brands', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: brandId, logoUrl: uploaded.url }),
    });
    await reloadAdmin();
    showToast('Updated brand logo', 'success');
  };

  const handleRemoveBrandLogo = async (brandId: string) => {
    await fetch('/api/admin/brands', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: brandId, logoUrl: null }),
    });
    await reloadAdmin();
    showToast('Removed brand logo');
  };

  const handleStartDeleteBrand = async (brand: Brand) => {
    setDeleteError(null);
    const count = productCountByBrandId.get(brand.id) ?? 0;
    if (count === 0) {
      const res = await fetch('/api/admin/brands', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: brand.id }),
      });
      if (res.ok) {
        await reloadAdmin();
        showToast(`Deleted brand "${brand.name}"`);
      }
      return;
    }
    const fallback = brands.find((b) => b.id !== brand.id)?.id ?? '';
    setReassignBrandId(fallback);
    setDeletingBrand(brand);
  };

  const handleConfirmReassignDelete = async () => {
    if (!deletingBrand) return;
    setDeleteError(null);
    const res = await fetch('/api/admin/brands', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: deletingBrand.id, reassignToBrandId: reassignBrandId }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setDeleteError(data.error ?? 'Could not delete brand.');
      return;
    }
    setDeletingBrand(null);
    setReassignBrandId('');
    await reloadAdmin();
    showToast('Brand deleted and products reassigned', 'success');
  };

  const handleSaveProduct = async (product: AdminProduct): Promise<boolean> => {
    const isExisting = adminProducts.some((p) => p.id === product.id);
    const res = await fetch('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...product,
        id: isExisting ? product.id : undefined,
      }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error ?? 'Could not save product.', 'warning');
      return false;
    }
    await reloadAdmin();
    showToast(`Saved "${product.title}"`, 'success');
    return true;
  };

  const toggleProductPriceVisibilityApi = async (productId: string) => {
    const res = await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: productId, action: 'togglePriceVisibility' }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Updated product price visibility', 'success');
    } else {
      showToast('Could not update price visibility.', 'warning');
    }
  };

  const toggleProductPublishedApi = async (productId: string) => {
    const res = await fetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: productId, action: 'togglePublished' }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Updated publish status', 'success');
    } else {
      showToast('Could not update publish status.', 'warning');
    }
  };

  const deleteAdminProductApi = async (productId: string) => {
    const res = await fetch('/api/admin/products', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: productId }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Product removed or archived', 'success');
    } else {
      showToast('Could not delete or archive product.', 'warning');
    }
  };

  const confirmWhatsAppOrderPaidApi = async (orderId: string) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: orderId, action: 'confirmWhatsAppPaid' }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Order marked Paid & Confirmed — stock deducted', 'success');
    } else {
      showToast('Could not confirm payment for this order.', 'warning');
    }
  };

  const updateOrderStatusApi = async (orderId: string, orderStatus: OrderStatus) => {
    const res = await fetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: orderId, action: 'updateStatus', orderStatus }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok) {
      const targetOrder = orders.find((o) => o.id === orderId);
      await reloadAdmin();
      showToast(
        `Order updated to ${formatOrderStatusLabel(orderStatus, targetOrder?.fulfillmentType)}`,
        'success'
      );
    } else {
      showToast(data.error ?? 'Could not update order status.', 'warning');
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/promotions', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bannerDraft),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Promotional banner updated', 'success');
    } else {
      showToast('Could not update promotional banner.', 'warning');
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim()) return;
    const description =
      newPromoType === 'PERCENTAGE'
        ? `${newPromoVal}% off orders above ${formatNaira(newPromoMin)}`
        : newPromoType === 'FIXED_AMOUNT'
        ? `${formatNaira(newPromoVal)} off orders above ${formatNaira(newPromoMin)}`
        : `Free delivery on orders above ${formatNaira(newPromoMin)}`;

    const res = await fetch('/api/admin/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newPromoCode.trim().toUpperCase(),
        discountType: newPromoType,
        value: newPromoType === 'FREE_SHIPPING' ? 0 : Number(newPromoVal),
        minOrderValue: Number(newPromoMin) || 0,
        maxUses: 100,
        description,
      }),
    });
    if (res.ok) {
      setNewPromoCode('');
      await reloadAdmin();
      showToast('Discount code created', 'success');
    } else {
      showToast('Could not create discount code.', 'warning');
    }
  };

  const togglePromoCodeActiveApi = async (promoId: string) => {
    const res = await fetch('/api/admin/promotions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: promoId }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Discount code status updated', 'success');
    } else {
      showToast('Could not update discount code.', 'warning');
    }
  };

  const totalBrandPages = Math.max(1, Math.ceil(filteredBrands.length / BRANDS_PER_PAGE));
  const safeBrandPage = Math.min(brandPage, totalBrandPages);
  const paginatedBrands = filteredBrands.slice(
    (safeBrandPage - 1) * BRANDS_PER_PAGE,
    safeBrandPage * BRANDS_PER_PAGE
  );

  const statusPillClass = (status: OrderStatus) => {
    if (status === 'CONFIRMED' || status === 'DELIVERED')
      return 'bg-status-success-bg text-status-success';
    if (status === 'CANCELLED' || status === 'REFUNDED')
      return 'bg-status-error-bg text-status-error';
    if (status === 'SHIPPED') return 'bg-status-info-bg text-status-info';
    return 'bg-status-warning-bg text-status-warning';
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-brand-charcoal text-brand-porcelain">
      <div className="border-b border-brand-porcelain/10 px-5 py-5">
        <BrandLogo variant="inverted" />
        <p className="mt-2 inline-block rounded-xs bg-brand-terracotta/25 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-porcelain">
          Admin Dashboard
        </p>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-sm px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-brand-terracotta text-brand-porcelain'
                  : 'text-brand-porcelain/75 hover:bg-brand-porcelain/10 hover:text-brand-porcelain'
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <Icon className="h-4 w-4" />
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-porcelain/20 px-2 py-0.5 text-[10px] font-bold tabular-nums">
                  {item.hasNew && (
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#25D366]" />
                  )}
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-brand-porcelain/10 p-4">
        <div className="rounded-sm bg-brand-porcelain/5 px-3 py-2 text-[11px]">
          <p className="truncate font-semibold text-white">{session.name}</p>
          <p className="truncate text-[10px] text-white/60">{session.role}</p>
        </div>

        <Link
          href="/"
          className="flex w-full items-center justify-center gap-1.5 rounded-sm border border-brand-porcelain/25 py-2 text-xs font-medium text-brand-porcelain hover:border-brand-terracotta hover:bg-brand-terracotta"
        >
          View Live Storefront <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-1.5 rounded-sm border border-brand-porcelain/15 py-2 text-xs font-medium text-brand-porcelain/75 hover:bg-brand-porcelain/10 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  const liveSelectedOrder = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) ?? null
    : null;

  return (
    <div className="flex min-h-screen bg-brand-porcelain">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-brand-charcoal/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-64" onClick={(e) => e.stopPropagation()}>
            <SidebarContent />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-border-subtle bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="flex h-9 w-9 items-center justify-center rounded-sm border border-border-default lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-brand-charcoal sm:text-xl">
                {navItems.find((i) => i.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-ink-muted">
                Changes sync live to the Storefront ({session.role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center rounded-sm border border-border-default bg-white sm:inline-flex">
              <button
                type="button"
                onClick={handleToggleAlerts}
                title={
                  alertsEnabled
                    ? `Order alerts active (${notifPermission === 'granted' ? 'Desktop + Sound' : 'Sound + Haptics'})`
                    : 'Order alerts muted'
                }
                className={`inline-flex h-9 items-center gap-1.5 px-2.5 text-xs font-medium transition-colors ${
                  alertsEnabled
                    ? 'text-brand-charcoal hover:text-brand-terracotta'
                    : 'text-ink-muted hover:text-brand-charcoal'
                }`}
              >
                {alertsEnabled ? (
                  <Bell className="h-3.5 w-3.5 text-brand-terracotta" />
                ) : (
                  <BellOff className="h-3.5 w-3.5" />
                )}
                <span>{alertsEnabled ? 'Alerts On' : 'Muted'}</span>
              </button>
              <button
                type="button"
                onClick={handleTestAlert}
                title="Test order chime, haptics & browser notification"
                className="inline-flex h-9 items-center gap-1 border-l border-border-subtle px-2.5 text-[11px] font-medium text-ink-secondary hover:bg-surface-warm hover:text-brand-charcoal"
              >
                <Volume2 className="h-3 w-3" /> Test
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleAlerts}
              aria-label={alertsEnabled ? 'Mute order alerts' : 'Enable order alerts'}
              className="flex h-9 w-9 items-center justify-center rounded-sm border border-border-default bg-white text-brand-charcoal sm:hidden"
            >
              {alertsEnabled ? (
                <Bell className="h-4 w-4 text-brand-terracotta" />
              ) : (
                <BellOff className="h-4 w-4 text-ink-muted" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setEditorOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand-terracotta px-3.5 text-xs font-semibold text-white hover:bg-brand-burnt-orange"
            >
              <Plus className="h-3.5 w-3.5" /> Add Product
            </button>
            <Link
              href="/shop"
              className="hidden h-9 items-center gap-1 rounded-sm border border-border-default px-3 text-xs font-medium text-brand-charcoal hover:border-brand-charcoal sm:inline-flex"
            >
              Storefront <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <div className="flex-1 space-y-6 p-4 sm:p-8">
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Confirmed Revenue',
                    value: formatNaira(metrics.revenue),
                    sub: `${metrics.paidOrdersCount} paid · Avg ${formatNaira(metrics.avgOrderValue)}`,
                    onClick: () => setActiveTab('orders'),
                  },
                  {
                    label: 'Orders to Fulfil',
                    value: String(metrics.openOrdersCount),
                    sub: `${metrics.totalOrders} total confirmed orders`,
                    onClick: () => setActiveTab('orders'),
                  },
                  {
                    label: 'Catalog & Brands',
                    value: `${adminProducts.length} Products`,
                    sub: `${metrics.publishedCount} live${
                      metrics.draftCount > 0 ? ` · ${metrics.draftCount} unpublished` : ''
                    } · ${metrics.hiddenPriceCount} Price on Request`,
                    onClick: () => setActiveTab('products'),
                  },
                  {
                    label: 'Low-Stock Alerts',
                    value: `${metrics.lowStockVariants.length} Variants`,
                    sub:
                      metrics.lowStockVariants.length === 0
                        ? 'All variants well stocked'
                        : 'Click any item below to restock',
                    onClick: () => setActiveTab('products'),
                  },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={kpi.onClick}
                    className="group rounded-md border border-border-subtle bg-white p-5 text-left shadow-sm transition-all hover:border-brand-terracotta/60 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-ink-muted">{kpi.label}</p>
                      <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <p className="mt-2 font-display text-2xl font-bold text-brand-charcoal tabular-nums">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs text-ink-secondary">{kpi.sub}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-subtle bg-white px-4 py-3 shadow-sm">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                  Quick Store Controls
                </span>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      setEditorOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-sm bg-brand-terracotta px-3 py-1.5 font-semibold text-white hover:bg-brand-burnt-orange"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-border-default bg-surface-warm/60 px-3 py-1.5 font-medium text-brand-charcoal hover:border-brand-terracotta hover:bg-white"
                  >
                    <Truck className="h-3.5 w-3.5 text-brand-terracotta" />
                    Delivery Zones ({deliveryZones.filter((z) => z.isActive !== false).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('categories')}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-border-default bg-surface-warm/60 px-3 py-1.5 font-medium text-brand-charcoal hover:border-brand-terracotta hover:bg-white"
                  >
                    <FolderTree className="h-3.5 w-3.5 text-brand-terracotta" />
                    Categories ({categories.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('brands')}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-border-default bg-surface-warm/60 px-3 py-1.5 font-medium text-brand-charcoal hover:border-brand-terracotta hover:bg-white"
                  >
                    <Award className="h-3.5 w-3.5 text-brand-terracotta" />
                    Brands ({brands.filter((b) => b.isActive).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('promotions')}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-border-default bg-surface-warm/60 px-3 py-1.5 font-medium text-brand-charcoal hover:border-brand-terracotta hover:bg-white"
                  >
                    <Megaphone className="h-3.5 w-3.5 text-brand-terracotta" />
                    Active Promos ({metrics.activePromoCount})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-md border border-border-subtle bg-white p-5 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-brand-burnt-orange hover:underline"
                    >
                      Manage all orders →
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-border-subtle">
                    {activeOrders.length === 0 ? (
                      <p className="py-6 text-center text-xs text-ink-muted">
                        No completed orders yet. Paid Paystack checkouts appear here automatically.
                      </p>
                    ) : (
                      activeOrders.slice(0, 5).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => {
                            setSelectedOrder(o);
                            setNewOrderIds((prev) => prev.filter((id) => id !== o.id));
                            setActiveTab('orders');
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-sm px-2 py-3 text-left text-xs transition-colors hover:bg-surface-warm/70"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-mono font-bold text-brand-charcoal">#{o.orderNumber}</p>
                              <span className="text-[10px] text-ink-muted">
                                · {o.fulfillmentType === 'STORE_PICKUP' ? 'Pickup' : 'Delivery'}
                              </span>
                            </div>
                            <p className="truncate text-ink-secondary">
                              {o.customerName} ({o.customerPhone}) ·{' '}
                              {o.paymentMethod.replaceAll('_', ' ')}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span
                              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusPillClass(
                                o.orderStatus
                              )}`}
                            >
                              {formatOrderStatusLabel(o.orderStatus, o.fulfillmentType)}
                            </span>
                            <span className="font-semibold tabular-nums">
                              {formatNaira(o.totalAmount)}
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-md border border-border-subtle bg-white p-5 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className={`h-4 w-4 ${
                          metrics.lowStockVariants.length > 0
                            ? 'text-status-warning'
                            : 'text-status-success'
                        }`}
                      />
                      <h2 className="font-display text-base font-semibold">Low Stock Variants</h2>
                    </div>
                    <span className="text-[11px] text-ink-muted">Click to restock</span>
                  </div>
                  <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
                    {metrics.lowStockVariants.length === 0 ? (
                      <div className="flex items-center gap-2.5 rounded-sm bg-status-success-bg px-3.5 py-4 text-xs font-medium text-status-success">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>All variants are stocked above their alert thresholds.</span>
                      </div>
                    ) : (
                      metrics.lowStockVariants.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            const target = adminProducts.find((p) => p.id === v.productId);
                            if (target) {
                              setEditingProduct(target);
                              setEditorOpen(true);
                            }
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-sm bg-surface-warm px-3 py-2 text-left text-xs transition-colors hover:bg-surface-accent-subtle"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-brand-charcoal">
                              {v.productTitle}
                            </p>
                            <p className="text-[11px] text-ink-muted">
                              {v.colorName} · Size {v.size} · {v.sku}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                              v.stockQuantity === 0
                                ? 'bg-status-error-bg text-status-error'
                                : 'bg-status-warning-bg text-status-warning'
                            }`}
                          >
                            {v.stockQuantity === 0 ? 'Out' : `${v.stockQuantity} left`}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-border-subtle bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-brand-terracotta" />
                    <h2 className="font-display text-base font-semibold">
                      Catalog by Category ({categories.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('categories')}
                    className="text-xs font-semibold text-brand-burnt-orange hover:underline"
                  >
                    Manage categories →
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {categories.map((cat) => {
                    const count = adminProducts.filter((p) => p.categorySlug === cat.slug).length;
                    return (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => {
                          setProductSearch(cat.slug);
                          setActiveTab('products');
                        }}
                        className="rounded-sm border border-border-subtle bg-surface-warm/60 p-3 text-left transition-colors hover:border-brand-terracotta hover:bg-white"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-brand-charcoal">
                            {cat.name}
                          </p>
                          {cat.isActive === false && (
                            <span className="rounded-xs bg-surface-warm px-1.5 py-0.5 text-[9px] font-semibold text-ink-muted">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-display text-xl font-bold text-brand-terracotta tabular-nums">
                          {count}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="rounded-md border border-brand-terracotta/25 bg-surface-accent-subtle/60 p-4 text-xs text-brand-charcoal">
                <strong>Product-Level Price Visibility &amp; Brands:</strong> Toggle any item between{' '}
                <strong>Public Price</strong> and <strong>Price on Request</strong> below, or edit
                its structured <strong>Brand</strong>, tags, and variants. Hidden prices stay saved
                privately here and are stripped from public storefront views.
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product, brand, tag, or SKU..."
                    className="h-10 w-full max-w-xs rounded-sm border border-border-default bg-white px-3.5 text-sm focus:border-brand-terracotta focus:outline-none"
                  />
                  <select
                    value={productBrandFilter}
                    onChange={(e) => setProductBrandFilter(e.target.value)}
                    aria-label="Filter products by brand"
                    className="h-10 rounded-sm border border-border-default bg-white px-3 text-xs font-medium text-brand-charcoal"
                  >
                    <option value="all">All Brands ({brands.length})</option>
                    {[...brands]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {!b.isActive ? '(Inactive)' : ''}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'all', label: `All (${adminProducts.length})` },
                    {
                      id: 'visible',
                      label: `Public Price (${adminProducts.filter((p) => p.isPriceVisible).length})`,
                    },
                    {
                      id: 'hidden',
                      label: `Price on Request (${metrics.hiddenPriceCount})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setPriceVisibilityFilter(f.id as 'all' | 'visible' | 'hidden')
                      }
                      className={`rounded-sm border px-3 py-1.5 text-xs font-medium ${
                        priceVisibilityFilter === f.id
                          ? 'border-brand-terracotta bg-brand-terracotta text-brand-porcelain'
                          : 'border-border-default bg-white text-ink-secondary'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border border-border-subtle bg-white shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border-subtle bg-surface-warm text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">
                    <tr>
                      <th className="px-3 py-3 font-semibold">Product</th>
                      <th className="px-3 py-3 font-semibold">Brand</th>
                      <th className="px-3 py-3 font-semibold">Category</th>
                      <th className="px-3 py-3 font-semibold">Saved Price</th>
                      <th className="px-3 py-3 font-semibold">Visibility</th>
                      <th className="px-3 py-3 font-semibold">Stock</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-3 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {filteredProducts.map((p) => {
                      const totalStock = p.variants.reduce((s, v) => s + v.stockQuantity, 0);
                      const hasLow = p.variants.some((v) => v.stockQuantity <= v.lowStockThreshold);
                      const catName =
                        categories.find((c) => c.slug === p.categorySlug)?.name ?? p.categorySlug;
                      const brandObj = brandNameById.get(p.brandId);

                      return (
                        <tr key={p.id} className="hover:bg-surface-warm/40">
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={p.images[0]?.url}
                                alt={p.title}
                                className="h-11 w-9 shrink-0 rounded-xs border border-border-subtle bg-surface-warm object-cover object-top"
                              />
                              <div className="min-w-0 max-w-[190px]">
                                <p className="truncate font-semibold text-brand-charcoal">{p.title}</p>
                                <p className="truncate text-[11px] text-ink-muted">
                                  {p.variants.length} variants · {p.subCategory}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-sm bg-surface-warm px-2 py-0.5 font-semibold text-brand-charcoal">
                              {brandObj?.name ?? 'Unassigned'}
                            </span>
                            {brandObj && !brandObj.isActive && (
                              <span className="mt-0.5 block text-[10px] text-ink-muted">
                                Brand inactive
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-ink-secondary">{catName}</td>
                          <td className="px-3 py-3 whitespace-nowrap tabular-nums">
                            <span className="font-bold text-brand-charcoal">
                              {formatNaira(p.salePrice ?? p.basePrice)}
                            </span>
                            {p.salePrice && (
                              <span className="ml-1.5 text-[11px] text-ink-muted line-through">
                                {formatNaira(p.basePrice)}
                              </span>
                            )}
                            {!p.isPriceVisible && (
                              <span className="block text-[10px] text-brand-burnt-orange">
                                Stored privately
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleProductPriceVisibilityApi(p.id)}
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                p.isPriceVisible
                                  ? 'bg-status-success-bg text-status-success hover:bg-status-success hover:text-white'
                                  : 'bg-brand-charcoal text-brand-porcelain hover:bg-brand-terracotta'
                              }`}
                            >
                              {p.isPriceVisible ? (
                                <>
                                  <Eye className="h-3 w-3" /> Public Price
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-3 w-3" /> Price on Request
                                </>
                              )}
                            </button>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap tabular-nums">
                            <span
                              className={`font-semibold ${
                                totalStock === 0
                                  ? 'text-status-error'
                                  : hasLow
                                  ? 'text-status-warning'
                                  : 'text-brand-charcoal'
                              }`}
                            >
                              {totalStock} units
                            </span>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleProductPublishedApi(p.id)}
                              className={`rounded-xs px-2 py-0.5 text-[11px] font-medium ${
                                p.isPublished
                                  ? 'bg-surface-warm text-brand-charcoal'
                                  : 'bg-status-error-bg text-status-error'
                              }`}
                            >
                              {p.isPublished ? 'Published' : 'Draft'}
                            </button>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <Link
                                href={`/product/${p.slug}`}
                                target="_blank"
                                className="rounded-xs border border-border-default px-2 py-1 text-[11px] hover:border-brand-charcoal"
                              >
                                View
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(p);
                                  setEditorOpen(true);
                                }}
                                aria-label={`Edit ${p.title}`}
                                className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default hover:border-brand-terracotta hover:text-brand-terracotta"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {session.role === 'SUPER_ADMIN' && (
                                <button
                                  type="button"
                                  onClick={() => deleteAdminProductApi(p.id)}
                                  aria-label={`Delete ${p.title}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default text-ink-muted hover:border-status-error hover:text-status-error"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'brands' && (
            <div className="space-y-6">
              <div className="rounded-md border border-brand-terracotta/25 bg-surface-accent-subtle/60 p-4 text-xs text-brand-charcoal">
                <strong>Dynamic Brand Management:</strong> Add new labels anytime (e.g.{' '}
                <em>Celine</em>, <em>Chanel</em>), rename existing brands, or deactivate brands
                without breaking product associations. Duplicate names (ignoring case &amp; spaces)
                are automatically prevented, and brands with linked products require explicit
                reassignment before deletion.
              </div>

              <div className="rounded-md border border-border-subtle bg-white p-5 shadow-sm">
                <h2 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-brand-charcoal">
                  Add New Brand
                </h2>
                <form
                  onSubmit={handleAddBrand}
                  className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={newBrandName}
                    onChange={(e) => {
                      setNewBrandName(e.target.value);
                      setBrandFormError(null);
                    }}
                    placeholder="Enter brand name (e.g. Celine, Chanel, Burberry)..."
                    className="h-10 flex-1 rounded-sm border border-border-default bg-surface-warm/40 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-sm bg-brand-terracotta px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-brand-burnt-orange"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Brand
                  </button>
                </form>
                {brandFormError && (
                  <p className="mt-2 text-xs font-medium text-status-error">{brandFormError}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  placeholder="Search brands..."
                  className="h-10 w-full max-w-xs rounded-sm border border-border-default bg-white px-3.5 text-sm focus:border-brand-terracotta focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'all', label: `All (${brands.length})` },
                    {
                      id: 'active',
                      label: `Active (${brands.filter((b) => b.isActive).length})`,
                    },
                    {
                      id: 'inactive',
                      label: `Inactive (${brands.filter((b) => !b.isActive).length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setBrandStatusFilter(f.id as 'all' | 'active' | 'inactive')
                      }
                      className={`rounded-sm border px-3 py-1.5 text-xs font-medium ${
                        brandStatusFilter === f.id
                          ? 'border-brand-terracotta bg-brand-terracotta text-white'
                          : 'border-border-default bg-white text-ink-secondary'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-md border border-border-subtle bg-white shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border-subtle bg-surface-warm text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Logo</th>
                      <th className="px-4 py-3 font-semibold">Brand Name</th>
                      <th className="px-4 py-3 font-semibold">URL Slug</th>
                      <th className="px-4 py-3 font-semibold">Linked Products</th>
                      <th className="px-4 py-3 font-semibold">Storefront Status</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {paginatedBrands.map((brand) => {
                      const count = productCountByBrandId.get(brand.id) ?? 0;
                      const isRenaming = renamingBrandId === brand.id;
                      return (
                        <tr key={brand.id} className="hover:bg-surface-warm/40">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border-subtle bg-[#FDFBF7]">
                                {brand.logoUrl ? (
                                  <img
                                    src={brand.logoUrl}
                                    alt={`${brand.name} logo`}
                                    className="max-h-7 max-w-7 object-contain"
                                  />
                                ) : (
                                  <span className="font-display text-[11px] font-bold uppercase text-brand-charcoal/40">
                                    {brand.name.slice(0, 2)}
                                  </span>
                                )}
                              </div>
                              <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border-default bg-white px-2 py-1 text-[10px] font-medium text-brand-charcoal hover:border-brand-terracotta hover:text-brand-terracotta">
                                <Upload className="h-3 w-3" />
                                {brand.logoUrl ? 'Replace' : 'Upload'}
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp,image/avif"
                                  className="hidden"
                                  onChange={(e) => {
                                    handleBrandLogoFile(brand.id, e.target.files?.[0]);
                                    e.currentTarget.value = '';
                                  }}
                                />
                              </label>
                              {brand.logoUrl && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveBrandLogo(brand.id)}
                                  className="text-[10px] text-ink-muted hover:text-status-error"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {isRenaming ? (
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={renameDraft}
                                    onChange={(e) => {
                                      setRenameDraft(e.target.value);
                                      setRenameError(null);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveRename(brand.id);
                                      if (e.key === 'Escape') setRenamingBrandId(null);
                                    }}
                                    className="h-8 rounded-md border border-brand-terracotta bg-white px-2 text-xs font-semibold text-brand-charcoal focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleSaveRename(brand.id)}
                                    className="flex h-8 w-8 items-center justify-center rounded-md bg-status-success text-white"
                                    aria-label="Save brand name"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRenamingBrandId(null);
                                      setRenameError(null);
                                    }}
                                    className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default text-ink-muted"
                                    aria-label="Cancel rename"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                {renameError && (
                                  <p className="text-[11px] text-status-error">{renameError}</p>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm font-semibold text-brand-charcoal">
                                {brand.name}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-ink-muted">
                            {brand.slug}
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <button
                              type="button"
                              onClick={() => {
                                setProductBrandFilter(brand.id);
                                setActiveTab('products');
                              }}
                              className="inline-flex items-center gap-1.5 font-semibold text-brand-burnt-orange hover:underline"
                            >
                              {count} {count === 1 ? 'product' : 'products'}
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => toggleBrandActiveApi(brand)}
                              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                                brand.isActive
                                  ? 'bg-status-success-bg text-status-success hover:bg-status-success hover:text-white'
                                  : 'bg-surface-warm text-ink-muted hover:bg-brand-charcoal hover:text-white'
                              }`}
                            >
                              {brand.isActive ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setProductBrandFilter(brand.id);
                                  setActiveTab('products');
                                }}
                                className="rounded-md border border-border-default px-2.5 py-1 text-[11px] font-medium text-brand-charcoal hover:border-brand-terracotta hover:text-brand-terracotta"
                              >
                                View Products
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingBrandId(brand.id);
                                  setRenameDraft(brand.name);
                                  setRenameError(null);
                                }}
                                aria-label={`Rename ${brand.name}`}
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-border-default hover:border-brand-terracotta hover:text-brand-terracotta"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {session.role === 'SUPER_ADMIN' && (
                                <button
                                  type="button"
                                  onClick={() => handleStartDeleteBrand(brand)}
                                  aria-label={`Delete ${brand.name}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-border-default text-ink-muted hover:border-status-error hover:text-status-error"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {totalBrandPages > 1 && (
                <div className="flex items-center justify-between text-xs text-ink-secondary">
                  <span>
                    Page {safeBrandPage} of {totalBrandPages} ({filteredBrands.length} brands)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeBrandPage <= 1}
                      onClick={() => setBrandPage((p) => Math.max(1, p - 1))}
                      className="rounded-md border border-border-default bg-white px-3 py-1.5 font-medium disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safeBrandPage >= totalBrandPages}
                      onClick={() => setBrandPage((p) => Math.min(totalBrandPages, p + 1))}
                      className="rounded-md border border-border-default bg-white px-3 py-1.5 font-medium disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'categories' && (
            <CategoriesManagerPanel
              categories={categories}
              collections={collections}
              adminProducts={adminProducts}
              isSuperAdmin={session.role === 'SUPER_ADMIN'}
              onUploadImage={(file) => uploadAdminImage(file, 'products')}
              onReload={reloadAdmin}
              showToast={showToast}
            />
          )}

          {activeTab === 'orders' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search #PRF, ORD-WA-XXXX, name, or phone..."
                    className="h-10 min-w-[200px] flex-1 rounded-sm border border-border-default bg-white px-3.5 text-sm focus:border-brand-terracotta focus:outline-none"
                  />
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="h-10 rounded-sm border border-border-default bg-white px-3 text-xs font-medium"
                  >
                    <option value="ALL">All Statuses ({baseVisibleOrders.length})</option>
                    {ALL_ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                  {unpaidOnlineCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowUnpaidOnlineCheckouts((v) => !v)}
                      className={`h-10 rounded-sm border px-3 text-xs font-medium transition-colors ${
                        showUnpaidOnlineCheckouts
                          ? 'border-brand-terracotta bg-surface-accent-subtle text-brand-burnt-orange'
                          : 'border-border-default bg-white text-ink-secondary hover:border-brand-charcoal'
                      }`}
                    >
                      {showUnpaidOnlineCheckouts
                        ? `Hiding Unpaid Attempts (${unpaidOnlineCount})`
                        : `Abandoned / Unpaid (${unpaidOnlineCount})`}
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {filteredOrders.length === 0 && (
                    <div className="rounded-md border border-border-subtle bg-white p-8 text-center text-xs text-ink-secondary">
                      No paid orders match this filter. Unpaid Paystack checkouts stay hidden until payment completes.
                    </div>
                  )}
                  {filteredOrders.map((order) => {
                    const isNewOrder = newOrderIds.includes(order.id);
                    return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => {
                        setSelectedOrder(order);
                        if (isNewOrder) {
                          setNewOrderIds((prev) => prev.filter((id) => id !== order.id));
                        }
                      }}
                      className={`w-full rounded-md border p-4 text-left transition-all ${
                        liveSelectedOrder?.id === order.id
                          ? 'border-brand-terracotta bg-surface-accent-subtle/40 shadow-sm'
                          : isNewOrder
                          ? 'border-[#25D366] bg-[#ECF5EF]/50 hover:border-brand-terracotta'
                          : 'border-border-subtle bg-white hover:border-border-strong'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-brand-charcoal">
                            #{order.orderNumber}
                          </span>
                          {isNewOrder && (
                            <span className="rounded-full bg-[#25D366] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                              New
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusPillClass(
                              order.orderStatus
                            )}`}
                          >
                            {formatOrderStatusLabel(order.orderStatus, order.fulfillmentType)}
                          </span>
                          {order.paymentMethod === 'WHATSAPP_ASSISTED' && (
                            <span className="rounded-full bg-status-info-bg px-2 py-0.5 text-[10px] font-semibold text-status-info">
                              WhatsApp
                            </span>
                          )}
                        </div>
                        <span className="text-sm font-bold text-brand-charcoal tabular-nums">
                          {formatNaira(order.totalAmount)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-ink-secondary">
                        <strong>{order.customerName}</strong> ({order.customerPhone}) ·{' '}
                        {order.items.length} item(s) ·{' '}
                        {order.fulfillmentType === 'STORE_PICKUP' ? 'Store Pickup' : 'Home Delivery'}{' '}
                        · Payment: <strong>{order.paymentStatus}</strong>
                      </p>
                    </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5">
                {liveSelectedOrder ? (
                  <div className="sticky top-24 space-y-4 rounded-md border border-border-subtle bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-subtle pb-3">
                      <div>
                        <p className="font-mono text-base font-bold text-brand-charcoal">
                          #{liveSelectedOrder.orderNumber}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {new Date(liveSelectedOrder.createdAt).toLocaleString('en-NG', {
                            timeZone: 'Africa/Lagos',
                          })}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={buildBuyerPackingSlipWhatsAppUrl(liveSelectedOrder)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xs bg-[#25D366] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
                        >
                          <WhatsAppIcon className="h-3.5 w-3.5" /> Send Slip
                        </a>
                        <button
                          type="button"
                          onClick={() => setPackingSlipOrder(liveSelectedOrder)}
                          className="inline-flex items-center gap-1.5 rounded-xs border border-border-default px-2.5 py-1.5 text-xs font-medium hover:border-brand-charcoal"
                        >
                          <Printer className="h-3.5 w-3.5" /> Packing Slip
                        </button>
                      </div>
                    </div>

                    {liveSelectedOrder.paymentStatus !== 'COMPLETED' && (
                      <div className="rounded-sm border border-brand-terracotta/30 bg-surface-accent-subtle p-3.5">
                        <p className="text-xs font-semibold text-brand-charcoal">
                          Awaiting Payment Verification
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-secondary">
                          Once customer completes payment, confirm below if status hasn&apos;t
                          updated automatically.
                        </p>
                        <button
                          type="button"
                          onClick={() => confirmWhatsAppOrderPaidApi(liveSelectedOrder.id)}
                          className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm bg-brand-terracotta text-xs font-semibold text-white hover:bg-brand-burnt-orange"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark as Paid &amp; Confirmed
                        </button>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                          Order Status Transition
                        </label>
                        <span className="rounded-full bg-surface-warm px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                          {liveSelectedOrder.fulfillmentType === 'STORE_PICKUP'
                            ? 'Store Pickup Flow'
                            : 'Home Delivery Flow'}
                        </span>
                      </div>
                      <select
                        value={liveSelectedOrder.orderStatus}
                        onChange={(e) =>
                          updateOrderStatusApi(liveSelectedOrder.id, e.target.value as OrderStatus)
                        }
                        className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-brand-porcelain px-3 text-xs font-semibold"
                      >
                        {getAllowedOrderStatuses(
                          liveSelectedOrder.fulfillmentType,
                          liveSelectedOrder.orderStatus
                        ).map((st) => (
                          <option key={st} value={st}>
                            {formatOrderStatusLabel(st, liveSelectedOrder.fulfillmentType)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-brand-charcoal">Customer &amp; Fulfilment</p>
                      <p className="font-medium text-brand-charcoal">
                        {liveSelectedOrder.customerName}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-ink-secondary">
                        <Phone className="h-3.5 w-3.5 text-brand-terracotta" />
                        <a
                          href={`tel:${liveSelectedOrder.customerPhone}`}
                          className="font-medium text-brand-charcoal hover:underline"
                        >
                          {liveSelectedOrder.customerPhone}
                        </a>
                      </p>
                      {liveSelectedOrder.customerEmail && (
                        <p className="text-ink-muted">{liveSelectedOrder.customerEmail}</p>
                      )}
                      <p className="pt-1 text-ink-secondary">
                        {liveSelectedOrder.fulfillmentType === 'STORE_PICKUP'
                          ? `Store Pickup: ${liveSelectedOrder.pickupLocationName}`
                          : `Delivery: ${liveSelectedOrder.shippingAddress?.street}, ${liveSelectedOrder.shippingAddress?.city}`}
                      </p>
                    </div>

                    <div className="border-t border-border-subtle pt-3">
                      <p className="text-xs font-semibold text-brand-charcoal">Line Items</p>
                      <ul className="mt-2 space-y-2 text-xs">
                        {liveSelectedOrder.items.map((item) => (
                          <li key={item.variantId} className="flex justify-between gap-2">
                            <span>
                              {item.quantity}× {item.brandName ? `[${item.brandName}] ` : ''}
                              {item.productTitle} ({item.colorName} / {item.size})
                            </span>
                            <span className="font-semibold tabular-nums">
                              {formatNaira(item.totalPrice)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-3 flex justify-between border-t border-border-subtle pt-2.5 text-sm font-bold">
                        <span>Total</span>
                        <span className="tabular-nums">
                          {formatNaira(liveSelectedOrder.totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-border-default bg-white p-10 text-center text-xs text-ink-muted">
                    Select any order from the list to inspect items, call or message the customer,
                    confirm WhatsApp payments, update status, or print a packing slip.
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="overflow-x-auto rounded-md border border-border-subtle bg-white shadow-sm">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-border-subtle bg-surface-warm text-[11px] uppercase tracking-[0.1em] text-ink-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Phone / Contact</th>
                    <th className="px-4 py-3 font-semibold">City</th>
                    <th className="px-4 py-3 font-semibold">Orders</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {customers.map((c) => {
                    const normPhone = c.phone.replace(/\D/g, '');
                    const custOrders = orders.filter(
                      (o) => o.customerPhone.replace(/\D/g, '') === normPhone
                    );
                    const totalSpend =
                      c.totalSpend ?? custOrders.reduce((s, o) => s + o.totalAmount, 0);
                    return (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-semibold text-brand-charcoal">{c.name}</td>
                        <td className="px-4 py-3 text-brand-charcoal">
                          <a href={`tel:${c.phone}`} className="font-medium hover:underline">
                            {c.phone}
                          </a>
                          {c.email && (
                            <span className="block text-[11px] text-ink-muted">{c.email}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">{c.city}</td>
                        <td className="px-4 py-3 tabular-nums">{c.orderCount ?? custOrders.length}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatNaira(totalSpend)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'promotions' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-md border border-border-subtle bg-white p-6 lg:col-span-6">
                <h2 className="font-display text-base font-semibold text-brand-charcoal">
                  Promotional Banner Settings
                </h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  Configure campaign messaging for storefront promotions.
                </p>

                <form onSubmit={handleSaveBanner} className="mt-4 space-y-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-brand-charcoal">Eyebrow</label>
                    <input
                      type="text"
                      value={bannerDraft.eyebrow}
                      onChange={(e) => setBannerDraft({ ...bannerDraft, eyebrow: e.target.value })}
                      className="mt-1 h-10 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-brand-charcoal">Headline</label>
                    <input
                      type="text"
                      value={bannerDraft.headline}
                      onChange={(e) => setBannerDraft({ ...bannerDraft, headline: e.target.value })}
                      className="mt-1 h-10 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-brand-charcoal">Supporting Copy</label>
                    <textarea
                      rows={2}
                      value={bannerDraft.subtext}
                      onChange={(e) => setBannerDraft({ ...bannerDraft, subtext: e.target.value })}
                      className="mt-1 w-full rounded-sm border border-border-default bg-brand-porcelain p-3"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block font-semibold text-brand-charcoal">CTA Label</label>
                      <input
                        type="text"
                        value={bannerDraft.ctaLabel}
                        onChange={(e) =>
                          setBannerDraft({ ...bannerDraft, ctaLabel: e.target.value })
                        }
                        className="mt-1 h-10 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-brand-charcoal">CTA Route</label>
                      <input
                        type="text"
                        value={bannerDraft.ctaHref}
                        onChange={(e) =>
                          setBannerDraft({ ...bannerDraft, ctaHref: e.target.value })
                        }
                        className="mt-1 h-10 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="block font-semibold text-brand-charcoal">Banner Image URL</label>
                      <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand-terracotta hover:underline">
                        <Upload className="h-3 w-3" /> Upload Image
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.currentTarget.value = '';
                            if (!file) return;
                            const res = await uploadAdminImage(file, 'products');
                            if (res.ok && res.url) {
                              setBannerDraft((prev) => ({ ...prev, imageUrl: res.url! }));
                              showToast('Banner image uploaded', 'success');
                            } else {
                              showToast(res.error ?? 'Could not upload banner image.', 'warning');
                            }
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={bannerDraft.imageUrl}
                      onChange={(e) =>
                        setBannerDraft({ ...bannerDraft, imageUrl: e.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 pt-1 font-semibold">
                    <input
                      type="checkbox"
                      checked={bannerDraft.isActive}
                      onChange={(e) =>
                        setBannerDraft({ ...bannerDraft, isActive: e.target.checked })
                      }
                      className="h-4 w-4 accent-brand-terracotta"
                    />
                    Active
                  </label>

                  <button
                    type="submit"
                    className="h-10 rounded-sm bg-brand-terracotta px-5 text-xs font-semibold uppercase tracking-[0.08em] text-white hover:bg-brand-burnt-orange"
                  >
                    Save Banner
                  </button>
                </form>
              </div>

              <div className="rounded-md border border-border-subtle bg-white p-6 lg:col-span-6">
                <h2 className="font-display text-base font-semibold text-brand-charcoal">
                  Discount &amp; Promo Codes
                </h2>

                <form onSubmit={handleCreatePromo} className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="mb-1 block font-semibold text-brand-charcoal">Promo Code</label>
                    <input
                      type="text"
                      required
                      value={newPromoCode}
                      onChange={(e) => setNewPromoCode(e.target.value)}
                      placeholder="e.g. CLEAN15"
                      className="h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3 uppercase"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-brand-charcoal">
                      Discount Type
                    </label>
                    <select
                      value={newPromoType}
                      onChange={(e) =>
                        setNewPromoType(
                          e.target.value as 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING'
                        )
                      }
                      className="h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-2"
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED_AMOUNT">Fixed Amount (₦)</option>
                      <option value="FREE_SHIPPING">Free Shipping</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-brand-charcoal">
                      {newPromoType === 'PERCENTAGE' ? 'Percentage (%)' : 'Amount (₦)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={newPromoType === 'FREE_SHIPPING'}
                      value={newPromoVal}
                      onChange={(e) => setNewPromoVal(Number(e.target.value))}
                      className="h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3 tabular-nums disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-brand-charcoal">
                      Min Order Value (₦)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newPromoMin}
                      onChange={(e) => setNewPromoMin(Number(e.target.value))}
                      className="h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3 tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="col-span-2 h-9 rounded-sm bg-brand-charcoal text-xs font-semibold uppercase tracking-[0.08em] text-white hover:bg-brand-terracotta"
                  >
                    Create Discount Code
                  </button>
                </form>

                <div className="mt-5 divide-y divide-border-subtle text-xs">
                  {promoCodes.map((pc) => (
                    <div key={pc.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-mono font-bold text-brand-charcoal">{pc.code}</p>
                        <p className="text-[11px] text-ink-secondary">{pc.description}</p>
                        <p className="text-[10px] text-ink-muted">
                          Used {pc.usesCount} / {pc.maxUses} times
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePromoCodeActiveApi(pc.id)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          pc.isActive
                            ? 'bg-status-success-bg text-status-success'
                            : 'bg-surface-warm text-ink-muted'
                        }`}
                      >
                        {pc.isActive ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'storefront' && (
            <StorefrontEditorPanel
              storeSettings={storeSettings}
              adminProducts={adminProducts}
              onEditProduct={(product) => {
                setEditingProduct(product);
                setEditorOpen(true);
              }}
              onUploadImage={(file) => uploadAdminImage(file, 'products')}
              onReload={reloadAdmin}
              showToast={showToast}
            />
          )}
          {activeTab === 'settings' && (
            <StoreSettingsPanel
              deliveryZones={deliveryZones}
              pickupLocations={pickupLocations}
              storeSettings={storeSettings}
              onReload={reloadAdmin}
              showToast={showToast}
            />
          )}
        </div>
      </div>

      {editorOpen && (
        <ProductEditorModal
          initialProduct={editingProduct}
          brands={brands}
          categories={categories}
          collections={collections}
          onCreateBrand={createBrandApi}
          onUploadImage={(file) => uploadAdminImage(file, 'products')}
          onUploadVideo={uploadAdminVideo}
          onClose={() => setEditorOpen(false)}
          onSave={handleSaveProduct}
        />
      )}

      {deletingBrand && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeletingBrand(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-border-subtle bg-white p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-status-warning">
                  Safe Brand Deletion
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-brand-charcoal">
                  Reassign Products Before Deleting &ldquo;{deletingBrand.name}&rdquo;
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDeletingBrand(null)}
                className="flex h-8 w-8 items-center justify-center rounded-sm hover:bg-surface-warm"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
              <strong>{productCountByBrandId.get(deletingBrand.id) ?? 0}</strong> product(s) are
              currently linked to <strong>{deletingBrand.name}</strong>. To protect catalogue
              integrity, choose a replacement brand to reassign them to (or deactivate this brand
              instead).
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-brand-charcoal">
                Reassign linked products to:
              </label>
              <select
                value={reassignBrandId}
                onChange={(e) => setReassignBrandId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3 text-sm"
              >
                {brands
                  .filter((b) => b.id !== deletingBrand.id)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {!b.isActive ? '(Inactive)' : ''}
                    </option>
                  ))}
              </select>
            </div>

            {deleteError && <p className="mt-2 text-xs text-status-error">{deleteError}</p>}

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingBrand(null)}
                className="h-9 rounded-sm border border-border-default px-4 text-xs font-semibold text-brand-charcoal"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReassignDelete}
                disabled={!reassignBrandId}
                className="h-9 rounded-sm bg-status-error px-4 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
              >
                Reassign &amp; Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {packingSlipOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 p-4"
          onClick={() => setPackingSlipOrder(null)}
        >
          <div
            className="w-full max-w-lg rounded-lg bg-white p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-border-subtle pb-4">
              <div>
                <BrandLogo variant="compact" />
                <p className="mt-1 text-xs text-ink-muted">Packing Slip / Order Invoice</p>
              </div>
              <button type="button" onClick={() => setPackingSlipOrder(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-1 text-xs">
              <p>
                <strong>Order Ref:</strong> #{packingSlipOrder.orderNumber}
              </p>
              <p>
                <strong>Customer:</strong> {packingSlipOrder.customerName} (
                {packingSlipOrder.customerPhone})
              </p>
              <p>
                <strong>Fulfilment:</strong>{' '}
                {packingSlipOrder.fulfillmentType === 'STORE_PICKUP'
                  ? packingSlipOrder.pickupLocationName
                  : `${packingSlipOrder.shippingAddress?.street}, ${packingSlipOrder.shippingAddress?.city}`}
              </p>
            </div>
            <table className="mt-4 w-full text-left text-xs">
              <thead className="border-y border-border-subtle">
                <tr>
                  <th className="py-2">Item</th>
                  <th className="py-2">SKU</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {packingSlipOrder.items.map((i) => (
                  <tr key={i.variantId}>
                    <td className="py-2">
                      {i.brandName ? `[${i.brandName}] ` : ''}
                      {i.productTitle} ({i.colorName}, {i.size})
                    </td>
                    <td className="py-2 font-mono text-[11px]">{i.sku}</td>
                    <td className="py-2 tabular-nums">{i.quantity}</td>
                    <td className="py-2 text-right tabular-nums">{formatNaira(i.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex justify-between border-t border-border-subtle pt-3 text-sm font-bold">
              <span>Total</span>
              <span className="tabular-nums">{formatNaira(packingSlipOrder.totalAmount)}</span>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <a
                href={buildBuyerPackingSlipWhatsAppUrl(packingSlipOrder)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#25D366] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1EBE5D]"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" /> Send to Buyer WhatsApp
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand-charcoal px-4 text-xs font-semibold text-white hover:bg-brand-terracotta"
              >
                <Printer className="h-3.5 w-3.5" /> Print Slip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
