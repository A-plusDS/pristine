import { formatNaira } from '@/lib/pricing';
import { Order } from '@/types/commerce';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  return sharedAudioCtx;
}

export async function primeOrderAlertAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    await ctx.resume().catch(() => {});
  }
  return ctx.state === 'running';
}

/**
 * Plays a subtle, warm 3-note chime (C6 -> E6 -> G6) using Web Audio API.
 * Safe when audio context is blocked before user gesture.
 */
export async function playOrderChime(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state !== 'running') return false;

    const now = ctx.currentTime;
    const notes = [
      { freq: 1046.5, start: 0, duration: 0.22 }, // C6
      { freq: 1318.51, start: 0.11, duration: 0.24 }, // E6
      { freq: 1567.98, start: 0.22, duration: 0.42 }, // G6
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(0.14, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.03);
    }
    return true;
  } catch {
    return false;
  }
}

export function triggerOrderHaptics(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return false;
  }
  return navigator.vibrate([180, 90, 240, 90, 180]);
}

export async function requestOrderNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  return Notification.requestPermission();
}

export function sendDesktopOrderNotification(
  order: Order,
  onClick?: () => void
): boolean {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }

  try {
    const fulfillment =
      order.fulfillmentType === 'STORE_PICKUP' ? 'Store Pickup' : 'Home Delivery';
    const notif = new Notification(`New Order #${order.orderNumber} · ${formatNaira(order.totalAmount)}`, {
      body: `${order.customerName} (${order.customerPhone}) · ${order.items.length} item(s) · ${fulfillment}`,
      icon: '/brand/pristine-app-icon-terracotta.svg',
      tag: `pristine-order-${order.id}`,
    });
    notif.onclick = () => {
      window.focus();
      onClick?.();
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}
