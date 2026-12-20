import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { buildWhatsAppOrderUrl, formatNaira } from '@/lib/pricing';
import { Order } from '@/types/commerce';

interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

const FONT_DISPLAY = "Montserrat, 'Helvetica Neue', Arial, sans-serif";
const FONT_BODY = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || `https://${PROTOTYPE_CONFIG.domain}`).replace(/\/$/, '');
}

function resolveAssetUrl(url: string, siteUrl: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

function formatLagosTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return 'Just now';
  return `${date.toLocaleString('en-NG', {
    timeZone: 'Africa/Lagos',
    dateStyle: 'medium',
    timeStyle: 'short',
  })} WAT`;
}

function getStatusColors(status: string): { bg: string; text: string; border: string } {
  if (status === 'COMPLETED' || status === 'CONFIRMED' || status === 'DELIVERED') {
    return { bg: '#ECF5EF', text: '#2E6B47', border: '#C7E2D0' };
  }
  if (status === 'FAILED' || status === 'CANCELLED' || status === 'REFUNDED') {
    return { bg: '#FCECEB', text: '#A62C22', border: '#F2C5C1' };
  }
  return { bg: '#FDF4E7', text: '#9A5B13', border: '#F2DCBA' };
}

function renderEmailShell(params: {
  preheader: string;
  badgeText: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  bodyHtml: string;
  footerNote: string;
}): string {
  const siteUrl = getSiteUrl();
  const whatsappUrl = `https://wa.me/${PROTOTYPE_CONFIG.whatsappNumberRaw}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F6F6F6;font-family:${FONT_BODY};color:#1E1E1E;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${escapeHtml(params.preheader)}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6F6F6;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #EAEAEA;border-radius:6px;overflow:hidden;">
          <!-- Header Band -->
          <tr>
            <td style="background-color:#1E1E1E;padding:26px 32px;border-bottom:3px solid #C05621;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle">
                    <a href="${escapeHtml(siteUrl)}" style="text-decoration:none;display:inline-block;">
                      <div style="font-family:${FONT_DISPLAY};font-size:20px;font-weight:700;letter-spacing:0.24em;color:#FFFFFF;line-height:1.2;">
                        PRISTINE
                      </div>
                      <div style="font-family:${FONT_BODY};font-size:9px;font-weight:600;letter-spacing:0.28em;color:#D6CEC6;margin-top:4px;">
                        FASHION CLOSET &middot; SINCE 2017
                      </div>
                    </a>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:5px 10px;border-radius:3px;background-color:#C05621;font-family:${FONT_BODY};font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#FFFFFF;">
                      ${escapeHtml(params.badgeText)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Editorial Intro -->
          <tr>
            <td style="padding:30px 32px 0 32px;">
              <p style="margin:0 0 6px 0;font-family:${FONT_BODY};font-size:10px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#C05621;">
                ${escapeHtml(params.eyebrow)}
              </p>
              <h1 style="margin:0;font-family:${FONT_DISPLAY};font-size:22px;font-weight:700;letter-spacing:-0.01em;line-height:1.3;color:#1E1E1E;">
                ${escapeHtml(params.title)}
              </h1>
              <p style="margin:8px 0 0 0;font-size:14px;line-height:1.6;color:#555555;">
                ${escapeHtml(params.subtitle)}
              </p>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:22px 32px 32px 32px;">
              ${params.bodyHtml}
            </td>
          </tr>

          <!-- Boutique Footer -->
          <tr>
            <td style="background-color:#FDFBF7;border-top:1px solid #EAEAEA;padding:22px 32px;">
              <p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#1E1E1E;">
                Pristine Fashion Closet &middot; Lekki, Lagos
              </p>
              <p style="margin:0 0 10px 0;font-size:12px;line-height:1.6;color:#555555;">
                ${escapeHtml(PROTOTYPE_CONFIG.storeAddress)} &middot;
                WhatsApp: <a href="${escapeHtml(whatsappUrl)}" style="color:#C05621;text-decoration:none;font-weight:600;">${escapeHtml(PROTOTYPE_CONFIG.whatsappDisplay)}</a> &middot;
                Email: <a href="mailto:${escapeHtml(PROTOTYPE_CONFIG.supportEmail)}" style="color:#1E1E1E;text-decoration:none;">${escapeHtml(PROTOTYPE_CONFIG.supportEmail)}</a>
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#767676;">
                ${escapeHtml(params.footerNote)} &middot;
                <a href="${escapeHtml(PROTOTYPE_CONFIG.instagramUrl)}" style="color:#767676;text-decoration:underline;">${escapeHtml(PROTOTYPE_CONFIG.instagramHandle)}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderOrderBreakdownHtml(order: Order, siteUrl: string): string {
  const paymentStyle = getStatusColors(order.paymentStatus);
  const fulfillmentLabel =
    order.fulfillmentType === 'STORE_PICKUP' ? 'In-Store Pickup' : 'Home Delivery';
  const fulfillmentDetail =
    order.fulfillmentType === 'STORE_PICKUP'
      ? order.pickupLocationName ?? PROTOTYPE_CONFIG.storeAddress
      : [
          order.shippingAddress?.street,
          order.shippingAddress?.city,
          order.shippingAddress?.state,
          order.shippingAddress?.country,
        ]
          .filter(Boolean)
          .join(', ');

  const itemRows = order.items
    .map((item) => {
      const imgSrc = resolveAssetUrl(item.imageUrl, siteUrl);
      return `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #EAEAEA;vertical-align:top;width:54px;">
          ${
            imgSrc
              ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(item.productTitle)}" width="46" height="58" style="display:block;width:46px;height:58px;object-fit:cover;border-radius:3px;border:1px solid #EAEAEA;background-color:#F6F6F6;" />`
              : ''
          }
        </td>
        <td style="padding:12px 12px;border-bottom:1px solid #EAEAEA;vertical-align:top;">
          ${
            item.brandName
              ? `<div style="font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#C05621;margin-bottom:2px;">${escapeHtml(item.brandName)}</div>`
              : ''
          }
          <div style="font-size:13px;font-weight:600;color:#1E1E1E;line-height:1.35;">
            ${escapeHtml(item.productTitle)}
          </div>
          <div style="font-size:12px;color:#767676;margin-top:3px;">
            ${escapeHtml(item.colorName)} &middot; Size ${escapeHtml(item.size)} &middot; Qty ${item.quantity}
          </div>
          <div style="font-size:11px;color:#767676;font-family:monospace;margin-top:2px;">
            SKU: ${escapeHtml(item.sku)}
          </div>
        </td>
        <td align="right" style="padding:12px 0;border-bottom:1px solid #EAEAEA;vertical-align:top;white-space:nowrap;font-size:13px;font-weight:600;color:#1E1E1E;">
          ${escapeHtml(formatNaira(item.totalPrice))}
        </td>
      </tr>`;
    })
    .join('');

  return `
    <!-- Order Summary Card -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FDFBF7;border:1px solid #EAEAEA;border-radius:4px;margin-bottom:22px;">
      <tr>
        <td style="padding:16px 18px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding-bottom:10px;">
                <span style="font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#767676;">Order Reference</span><br />
                <span style="font-family:monospace;font-size:15px;font-weight:700;color:#1E1E1E;">#${escapeHtml(order.orderNumber)}</span>
              </td>
              <td align="right" style="padding-bottom:10px;">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:${paymentStyle.bg};border:1px solid ${paymentStyle.border};font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${paymentStyle.text};">
                  Payment: ${escapeHtml(order.paymentStatus)}
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding-top:10px;border-top:1px solid #EAEAEA;font-size:12px;color:#555555;" colspan="2">
                <strong style="color:#1E1E1E;">${escapeHtml(fulfillmentLabel)}:</strong> ${escapeHtml(fulfillmentDetail)}<br />
                <strong style="color:#1E1E1E;">Method:</strong> ${escapeHtml(order.paymentMethod.replaceAll('_', ' '))} &middot;
                <strong style="color:#1E1E1E;">Placed:</strong> ${escapeHtml(formatLagosTime(order.createdAt))}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Itemized Breakdown -->
    <p style="margin:0 0 6px 0;font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#767676;">
      Items (${order.items.reduce((sum, i) => sum + i.quantity, 0)})
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #1E1E1E;">
      ${itemRows}
    </table>

    <!-- Totals -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;">
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#555555;">Subtotal</td>
        <td align="right" style="padding:4px 0;font-size:13px;color:#1E1E1E;font-weight:500;">${escapeHtml(formatNaira(order.subtotal))}</td>
      </tr>
      ${
        order.discountAmount > 0
          ? `<tr>
        <td style="padding:4px 0;font-size:13px;color:#2E6B47;">Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</td>
        <td align="right" style="padding:4px 0;font-size:13px;color:#2E6B47;font-weight:600;">-${escapeHtml(formatNaira(order.discountAmount))}</td>
      </tr>`
          : ''
      }
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#555555;">${order.fulfillmentType === 'STORE_PICKUP' ? 'In-Store Pickup' : 'Delivery Fee'}</td>
        <td align="right" style="padding:4px 0;font-size:13px;color:#1E1E1E;font-weight:500;">${order.shippingFee === 0 ? 'Free' : escapeHtml(formatNaira(order.shippingFee))}</td>
      </tr>
      <tr>
        <td style="padding:12px 0 0 0;border-top:1px solid #EAEAEA;font-family:${FONT_DISPLAY};font-size:14px;font-weight:700;color:#1E1E1E;">Total</td>
        <td align="right" style="padding:12px 0 0 0;border-top:1px solid #EAEAEA;font-family:${FONT_DISPLAY};font-size:17px;font-weight:700;color:#C05621;">${escapeHtml(formatNaira(order.totalAmount))}</td>
      </tr>
    </table>
    ${
      order.customerNotes
        ? `<div style="margin-top:18px;padding:12px 14px;background-color:#FBF1EC;border-left:3px solid #C05621;font-size:12px;line-height:1.55;color:#1E1E1E;">
            <strong>Order Note:</strong> ${escapeHtml(order.customerNotes)}
          </div>`
        : ''
    }`;
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<{
  sent: boolean;
  provider: 'resend' | 'smtp' | 'noop';
  messageId?: string;
}> {
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    `Pristine Fashion Closet <${PROTOTYPE_CONFIG.supportEmail}>`;
  const provider = (process.env.EMAIL_PROVIDER || 'resend').toLowerCase();

  // 1. SMTP Relay Adapter (e.g., Brevo / Zoho SMTP)
  if (provider === 'smtp' && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: process.env.SMTP_SECURE !== 'false',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from,
      to: Array.isArray(input.to) ? input.to.join(', ') : input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      replyTo: input.replyTo,
    });
    console.info('[Email Sent]', {
      provider: 'smtp',
      messageId: info.messageId,
      from,
      to: input.to,
      subject: input.subject,
    });
    return { sent: true, provider: 'smtp', messageId: info.messageId };
  }

  // 2. Resend API (Free Tier: 3,000 emails/mo)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey && !resendKey.includes('replace_with_resend')) {
    const resend = new Resend(resendKey);
    const { data, error } = await resend.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: input.replyTo,
    });
    if (error) {
      console.error('[Email Resend Error]', {
        from,
        to: input.to,
        subject: input.subject,
        name: error.name,
        message: error.message,
      });
      throw new Error(error.message);
    }
    console.info('[Email Sent]', {
      provider: 'resend',
      messageId: data?.id ?? null,
      from,
      to: input.to,
      subject: input.subject,
    });
    return { sent: true, provider: 'resend', messageId: data?.id };
  }

  // 3. Safe no-op in unconfigured local/test environments
  if (process.env.NODE_ENV === 'production') {
    console.warn('[Email Disabled] No active email provider configured in production.', {
      provider,
      hasResendKey: Boolean(resendKey && !resendKey.includes('replace_with_resend')),
      from,
      to: input.to,
      subject: input.subject,
    });
  } else if (process.env.NODE_ENV !== 'test') {
    console.info('[Email No-Op] Skipping email send (no provider configured):', input.subject);
  }
  return { sent: false, provider: 'noop' };
}

export async function sendOrderAlerts(order: Order) {
  const siteUrl = getSiteUrl();
  const adminEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || PROTOTYPE_CONFIG.supportEmail;
  const orderBreakdownHtml = renderOrderBreakdownHtml(order, siteUrl);

  const adminBodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #EAEAEA;border-radius:4px;margin-bottom:18px;">
      <tr>
        <td style="padding:14px 18px;font-size:13px;line-height:1.6;color:#555555;">
          <div style="font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#767676;margin-bottom:4px;">
            Customer Details
          </div>
          <strong style="color:#1E1E1E;">${escapeHtml(order.customerName)}</strong><br />
          Phone: <a href="tel:${escapeHtml(order.customerPhone)}" style="color:#C05621;text-decoration:none;font-weight:600;">${escapeHtml(order.customerPhone)}</a>
          ${
            order.customerEmail
              ? `&middot; Email: <a href="mailto:${escapeHtml(order.customerEmail)}" style="color:#1E1E1E;text-decoration:none;">${escapeHtml(order.customerEmail)}</a>`
              : ''
          }
        </td>
      </tr>
    </table>
    ${orderBreakdownHtml}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:26px;">
      <tr>
        <td style="border-radius:4px;background-color:#1E1E1E;">
          <a href="${escapeHtml(`${siteUrl}/admin`)}" style="display:inline-block;padding:12px 22px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">
            Open Admin Dashboard &rarr;
          </a>
        </td>
      </tr>
    </table>`;

  const adminHtml = renderEmailShell({
    preheader: `Order #${order.orderNumber} (${formatNaira(order.totalAmount)}) from ${order.customerName}`,
    badgeText: order.paymentStatus === 'COMPLETED' ? 'Order Paid' : 'New Order',
    eyebrow: 'Admin Notification',
    title: `Order #${order.orderNumber} (${formatNaira(order.totalAmount)})`,
    subtitle: `Placed by ${order.customerName} via ${order.paymentMethod.replaceAll('_', ' ')}.`,
    bodyHtml: adminBodyHtml,
    footerNote: 'Automated staff notification from Pristine Fashion Closet',
  });

  const fulfillmentText =
    order.fulfillmentType === 'STORE_PICKUP'
      ? `In-Store Pickup (${order.pickupLocationName ?? PROTOTYPE_CONFIG.storeAddress})`
      : `Home Delivery (${[
          order.shippingAddress?.street,
          order.shippingAddress?.city,
          order.shippingAddress?.state,
        ]
          .filter(Boolean)
          .join(', ')})`;

  const text = [
    `PRISTINE FASHION CLOSET — Order #${order.orderNumber}`,
    `Customer: ${order.customerName} (${order.customerPhone})`,
    `Status: ${order.orderStatus} · Payment: ${order.paymentStatus}`,
    `Fulfillment: ${fulfillmentText}`,
    '',
    ...order.items.map(
      (i) =>
        `- ${i.quantity}x ${i.productTitle} (${i.colorName}, Size ${i.size}) — ${formatNaira(i.totalPrice)}`
    ),
    '',
    `Total: ${formatNaira(order.totalAmount)}`,
  ].join('\n');

  const deliveries: { recipient: 'admin' | 'customer'; send: Promise<{ sent: boolean }> }[] = [
    {
      recipient: 'admin',
      send: sendTransactionalEmail({
        to: adminEmail,
        subject: `[Pristine Order] #${order.orderNumber} · ${formatNaira(order.totalAmount)} (${order.paymentStatus})`,
        html: adminHtml,
        text,
        replyTo: order.customerEmail,
      }),
    },
  ];

  if (order.customerEmail) {
    const customerDisplayName = order.customerName.trim() || 'there';
    const isWhatsAppPending =
      order.paymentMethod === 'WHATSAPP_ASSISTED' && order.paymentStatus !== 'COMPLETED';
    const whatsappOrderUrl = isWhatsAppPending ? buildWhatsAppOrderUrl(order) : null;

    const customerBodyHtml = `
      ${
        isWhatsAppPending && whatsappOrderUrl
          ? `<div style="margin-bottom:20px;padding:16px 18px;background-color:#FBF1EC;border-left:3px solid #C05621;border-radius:3px;">
              <p style="margin:0 0 10px 0;font-size:13px;line-height:1.55;color:#1E1E1E;">
                <strong>Next step:</strong> Complete your transfer or pickup arrangement with our styling desk on WhatsApp so we can lock in your pieces.
              </p>
              <a href="${escapeHtml(whatsappOrderUrl)}" style="display:inline-block;padding:10px 16px;border-radius:4px;background-color:#C05621;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">
                Continue on WhatsApp &rarr;
              </a>
            </div>`
          : ''
      }
      ${orderBreakdownHtml}
      <p style="margin:20px 0 0 0;font-size:12px;line-height:1.6;color:#555555;">
        ${
          order.fulfillmentType === 'STORE_PICKUP'
            ? `Your order will be prepared for pickup at <strong>${escapeHtml(order.pickupLocationName ?? PROTOTYPE_CONFIG.storeAddress)}</strong>. Present reference <strong>#${escapeHtml(order.orderNumber)}</strong> on arrival.`
            : `${escapeHtml(PROTOTYPE_CONFIG.deliveryEstimateLagos)} · ${escapeHtml(PROTOTYPE_CONFIG.deliveryEstimateNationwide)}.`
        }
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
        <tr>
          <td style="border-radius:4px;background-color:#1E1E1E;">
            <a href="${escapeHtml(`${siteUrl}/account`)}" style="display:inline-block;padding:12px 22px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">
              Track Your Order &rarr;
            </a>
          </td>
        </tr>
      </table>`;

    const customerHtml = renderEmailShell({
      preheader: `Thank you for your order #${order.orderNumber} (${formatNaira(order.totalAmount)}).`,
      badgeText: order.paymentStatus === 'COMPLETED' ? 'Confirmed' : 'Order Logged',
      eyebrow: 'Order Confirmation',
      title: `Thank you, ${customerDisplayName}.`,
      subtitle:
        order.paymentStatus === 'COMPLETED'
          ? `We've received your payment for order #${order.orderNumber} and our Lekki team is preparing your pieces.`
          : `We've logged your order #${order.orderNumber}. Keep this reference handy for tracking or pickup.`,
      bodyHtml: customerBodyHtml,
      footerNote: 'Thank you for shopping with Pristine Fashion Closet',
    });

    deliveries.push({
      recipient: 'customer',
      send: sendTransactionalEmail({
        to: order.customerEmail,
        subject:
          order.paymentStatus === 'COMPLETED'
            ? `Order #${order.orderNumber} Confirmed — Pristine Fashion Closet`
            : `Order #${order.orderNumber} Received — Pristine Fashion Closet`,
        html: customerHtml,
        text,
      }),
    });
  } else {
    console.info('[Order Email] Skipping customer confirmation (no customerEmail on order)', {
      orderNumber: order.orderNumber,
    });
  }

  const settled = await Promise.allSettled(deliveries.map((d) => d.send));
  let adminSent = false;
  let customerSent = false;

  settled.forEach((result, index) => {
    const recipient = deliveries[index]?.recipient;
    if (result.status === 'fulfilled') {
      if (recipient === 'admin') adminSent = result.value.sent;
      if (recipient === 'customer') customerSent = result.value.sent;
    } else {
      console.error('[Order Email Alert Failed]', {
        orderNumber: order.orderNumber,
        recipient,
        to: recipient === 'admin' ? adminEmail : order.customerEmail,
        error: result.reason instanceof Error ? result.reason.message : String(result.reason),
      });
    }
  });

  return { adminSent, customerSent };
}

export async function sendContactEnquiryEmail(payload: {
  name: string;
  email: string;
  message: string;
}) {
  const siteUrl = getSiteUrl();
  const adminEmail =
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || PROTOTYPE_CONFIG.supportEmail;
  const formattedMessageHtml = escapeHtml(payload.message).replaceAll('\n', '<br />');
  const replyHref = `mailto:${encodeURIComponent(payload.email)}?subject=${encodeURIComponent(
    'Re: Your Enquiry — Pristine Fashion Closet'
  )}`;

  const bodyHtml = `
    <!-- Client Metadata Card -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FDFBF7;border:1px solid #EAEAEA;border-radius:4px;margin-bottom:20px;">
      <tr>
        <td style="padding:16px 18px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td style="padding-bottom:10px;width:50%;vertical-align:top;">
                <span style="font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#767676;">Client Name</span><br />
                <span style="font-size:14px;font-weight:600;color:#1E1E1E;">${escapeHtml(payload.name)}</span>
              </td>
              <td style="padding-bottom:10px;width:50%;vertical-align:top;">
                <span style="font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#767676;">Received</span><br />
                <span style="font-size:13px;color:#555555;">${escapeHtml(formatLagosTime())}</span>
              </td>
            </tr>
            <tr>
              <td colspan="2" style="padding-top:10px;border-top:1px solid #EAEAEA;">
                <span style="font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#767676;">Reply Email</span><br />
                <a href="mailto:${escapeHtml(payload.email)}" style="font-size:13px;font-weight:600;color:#C05621;text-decoration:none;">
                  ${escapeHtml(payload.email)}
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Message Panel -->
    <p style="margin:0 0 8px 0;font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#767676;">
      Client Message
    </p>
    <div style="padding:18px 20px;background-color:#FBF1EC;border-left:3px solid #C05621;border-radius:3px;font-size:14px;line-height:1.65;color:#1E1E1E;">
      ${formattedMessageHtml}
    </div>

    <!-- Action Buttons -->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
      <tr>
        <td style="border-radius:4px;background-color:#C05621;">
          <a href="${escapeHtml(replyHref)}" style="display:inline-block;padding:12px 22px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">
            Reply to ${escapeHtml(payload.name)} &rarr;
          </a>
        </td>
        <td style="width:10px;"></td>
        <td style="border-radius:4px;border:1px solid #1E1E1E;background-color:#FFFFFF;">
          <a href="${escapeHtml(`${siteUrl}/shop`)}" style="display:inline-block;padding:11px 18px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#1E1E1E;text-decoration:none;">
            View Storefront
          </a>
        </td>
      </tr>
    </table>`;

  const html = renderEmailShell({
    preheader: `New message from ${payload.name} (${payload.email})`,
    badgeText: 'Client Enquiry',
    eyebrow: 'Website Contact Desk',
    title: `New Enquiry from ${payload.name}`,
    subtitle: 'A visitor submitted a message through your storefront Contact page. Hitting Reply will respond directly to them.',
    bodyHtml,
    footerNote: 'Delivered via Pristine Fashion Closet Contact Desk',
  });

  const text = `New enquiry from ${payload.name} (${payload.email}) at ${formatLagosTime()}:\n\n${payload.message}`;

  return sendTransactionalEmail({
    to: adminEmail,
    subject: `[Pristine Concierge] Enquiry from ${payload.name}`,
    html,
    text,
    replyTo: payload.email,
  });
}
