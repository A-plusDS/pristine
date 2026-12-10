import { DELIVERY_ZONES, PROTOTYPE_CONFIG } from '@/data/catalog';
import { DeliveryZone, DeliveryZoneId, FulfillmentType, Order, PromoCode } from '@/types/commerce';

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function getShippingFeeForZone(
  fulfillmentType: FulfillmentType,
  deliveryZone?: DeliveryZoneId,
  deliveryZones: DeliveryZone[] = DELIVERY_ZONES
): number {
  if (fulfillmentType === 'STORE_PICKUP') return 0;
  const activeZones = deliveryZones.filter((z) => z.isActive !== false);
  const pool = activeZones.length > 0 ? activeZones : DELIVERY_ZONES;
  const matched =
    pool.find((z) => z.slug === deliveryZone || z.id === deliveryZone) ?? pool[0];
  return matched?.sampleFee ?? 0;
}

export function calculatePromoDiscount(
  subtotal: number,
  promo: Pick<PromoCode, 'discountType' | 'value' | 'minOrderValue' | 'isActive' | 'usesCount' | 'maxUses'> | null
): { discountAmount: number; freeShipping: boolean } {
  if (!promo || !promo.isActive) {
    return { discountAmount: 0, freeShipping: false };
  }
  if (promo.maxUses > 0 && promo.usesCount >= promo.maxUses) {
    return { discountAmount: 0, freeShipping: false };
  }
  if (subtotal < promo.minOrderValue) {
    return { discountAmount: 0, freeShipping: false };
  }

  if (promo.discountType === 'PERCENTAGE') {
    return {
      discountAmount: Math.round((subtotal * promo.value) / 100),
      freeShipping: false,
    };
  }
  if (promo.discountType === 'FIXED_AMOUNT') {
    return {
      discountAmount: Math.min(promo.value, subtotal),
      freeShipping: false,
    };
  }
  if (promo.discountType === 'FREE_SHIPPING') {
    return { discountAmount: 0, freeShipping: true };
  }

  return { discountAmount: 0, freeShipping: false };
}

export function calculateServerOrderTotals(params: {
  items: { unitPrice: number; quantity: number }[];
  fulfillmentType: FulfillmentType;
  deliveryZone?: DeliveryZoneId;
  deliveryZones?: DeliveryZone[];
  promo: Pick<PromoCode, 'discountType' | 'value' | 'minOrderValue' | 'isActive' | 'usesCount' | 'maxUses'> | null;
}) {
  const subtotal = params.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const { discountAmount, freeShipping } = calculatePromoDiscount(subtotal, params.promo);
  const rawShipping = getShippingFeeForZone(
    params.fulfillmentType,
    params.deliveryZone,
    params.deliveryZones
  );
  const shippingFee = freeShipping ? 0 : rawShipping;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  return { subtotal, discountAmount, shippingFee, totalAmount };
}

export function buildWhatsAppEnquiryUrl(
  productTitle: string,
  productSlug: string,
  selectedOption?: string
): string {
  const origin = (
    process.env.NEXT_PUBLIC_SITE_URL || `https://${PROTOTYPE_CONFIG.domain}`
  ).replace(/\/$/, '');
  const productUrl = `${origin}/product/${productSlug}`;
  const optionLine = selectedOption ? ` (${selectedOption})` : '';
  const message = `Hello Pristine, please how much is this and is it available?\n*${productTitle}*${optionLine}\n${productUrl}`;
  return `https://wa.me/${PROTOTYPE_CONFIG.whatsappNumberRaw}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppOrderMessage(order: Order): string {
  const lines = order.items.map((item) => {
    const brandPrefix = item.brandName ? `[${item.brandName}] ` : '';
    return `${item.quantity}x ${brandPrefix}${item.productTitle} (${item.colorName}) - Size: ${item.size} (${formatNaira(item.totalPrice)})`;
  });
  const fulfillmentLine =
    order.fulfillmentType === 'STORE_PICKUP'
      ? `Store Pickup (${order.pickupLocationName ?? PROTOTYPE_CONFIG.storeAddress})`
      : `Home Delivery (${[
          order.shippingAddress?.street,
          order.shippingAddress?.city,
          order.shippingAddress?.state,
        ]
          .filter(Boolean)
          .join(', ')})`;

  return [
    `NEW ORDER: #${order.orderNumber}`,
    '---------------------------',
    ...lines,
    '---------------------------',
    `Subtotal: ${formatNaira(order.subtotal)}`,
    order.discountAmount > 0
      ? `Discount (${order.couponCode}): -${formatNaira(order.discountAmount)}`
      : null,
    `Delivery: ${order.shippingFee === 0 ? 'Free' : formatNaira(order.shippingFee)}`,
    `Total: ${formatNaira(order.totalAmount)}`,
    `Fulfillment: ${fulfillmentLine}`,
    `Customer: ${order.customerName} (${order.customerPhone})`,
    '---------------------------',
    'Kindly confirm availability and send account details so I can make payment.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWhatsAppOrderUrl(order: Order): string {
  return `https://wa.me/${PROTOTYPE_CONFIG.whatsappNumberRaw}?text=${encodeURIComponent(
    buildWhatsAppOrderMessage(order)
  )}`;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function formatWhatsAppPhoneDigits(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (digits.startsWith('2340') && digits.length === 14) {
    return `234${digits.slice(4)}`;
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export function buildBuyerPackingSlipMessage(order: Order): string {
  const lines = order.items.map((item) => {
    const brandPrefix = item.brandName ? `[${item.brandName}] ` : '';
    return `${item.quantity}x ${brandPrefix}${item.productTitle} (${item.colorName} / ${item.size}) — ${formatNaira(item.totalPrice)}`;
  });

  const fulfillmentLine =
    order.fulfillmentType === 'STORE_PICKUP'
      ? `Store Pickup: ${order.pickupLocationName ?? PROTOTYPE_CONFIG.storeAddress}`
      : `Home Delivery: ${[
          order.shippingAddress?.street,
          order.shippingAddress?.city,
          order.shippingAddress?.state,
        ]
          .filter(Boolean)
          .join(', ')}`;

  const statusLabel =
    order.orderStatus === 'DELIVERED' && order.fulfillmentType === 'STORE_PICKUP'
      ? 'PICKED UP'
      : order.orderStatus.replaceAll('_', ' ');

  return [
    'PRISTINE FASHION CLOSET — PACKING SLIP',
    `Order: #${order.orderNumber}`,
    `Status: ${statusLabel} · Payment: ${order.paymentStatus}`,
    `Customer: ${order.customerName}`,
    '---------------------------',
    ...lines,
    '---------------------------',
    `Subtotal: ${formatNaira(order.subtotal)}`,
    order.discountAmount > 0
      ? `Discount (${order.couponCode}): -${formatNaira(order.discountAmount)}`
      : null,
    `${order.fulfillmentType === 'STORE_PICKUP' ? 'In-Store Pickup' : 'Delivery'}: ${
      order.shippingFee === 0 ? 'Free' : formatNaira(order.shippingFee)
    }`,
    `Total: ${formatNaira(order.totalAmount)}`,
    fulfillmentLine,
    '---------------------------',
    'Thank you for shopping with Pristine Fashion Closet!',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildBuyerPackingSlipWhatsAppUrl(order: Order): string {
  const recipientDigits = formatWhatsAppPhoneDigits(order.customerPhone);
  const text = encodeURIComponent(buildBuyerPackingSlipMessage(order));
  return recipientDigits
    ? `https://wa.me/${recipientDigits}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
