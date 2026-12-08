import { FulfillmentType, OrderStatus } from '@/types/commerce';

export const DELIVERY_ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

export const PICKUP_ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'READY_FOR_PICKUP',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'READY_FOR_PICKUP',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

export function getAllowedOrderStatuses(
  fulfillmentType: FulfillmentType,
  currentStatus?: OrderStatus
): OrderStatus[] {
  const base =
    fulfillmentType === 'STORE_PICKUP' ? PICKUP_ORDER_STATUSES : DELIVERY_ORDER_STATUSES;
  if (currentStatus && !base.includes(currentStatus)) {
    return [currentStatus, ...base];
  }
  return base;
}

export function isValidStatusForFulfillment(
  fulfillmentType: FulfillmentType,
  status: OrderStatus
): boolean {
  const allowed =
    fulfillmentType === 'STORE_PICKUP' ? PICKUP_ORDER_STATUSES : DELIVERY_ORDER_STATUSES;
  return allowed.includes(status);
}

export function formatOrderStatusLabel(
  status: OrderStatus,
  fulfillmentType?: FulfillmentType
): string {
  if (status === 'DELIVERED' && fulfillmentType === 'STORE_PICKUP') {
    return 'PICKED UP';
  }
  return status.replaceAll('_', ' ');
}
