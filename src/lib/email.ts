import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import { formatNaira } from '@/lib/pricing';
import { Order } from '@/types/commerce';

interface SendEmailInput {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<{
  sent: boolean;
  provider: 'resend' | 'smtp' | 'noop';
}> {
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'Pristine Fashion Closet <orders@pristinefashioncloset.com>';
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

    await transporter.sendMail({
      from,
      to: Array.isArray(input.to) ? input.to.join(', ') : input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      replyTo: input.replyTo,
    });
    return { sent: true, provider: 'smtp' };
  }

  // 2. Resend API (Free Tier: 3,000 emails/mo)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey && !resendKey.includes('replace_with_resend')) {
    const resend = new Resend(resendKey);
    const { error } = await resend.emails.send({
      from,
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      replyTo: input.replyTo,
    });
    if (error) {
      throw new Error(error.message);
    }
    return { sent: true, provider: 'resend' };
  }

  // 3. Safe no-op in unconfigured local/test environments
  if (process.env.NODE_ENV !== 'test') {
    console.info('[Email No-Op] Skipping email send (no provider configured):', input.subject);
  }
  return { sent: false, provider: 'noop' };
}

export async function sendOrderAlerts(order: Order) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'orders@pristinefashioncloset.com';
  const itemsHtml = order.items
    .map(
      (i) =>
        `<li>${i.quantity}&times; ${escapeHtml(i.productTitle)} (${escapeHtml(i.colorName)} / ${escapeHtml(
          i.size
        )}) — ${escapeHtml(formatNaira(i.totalPrice))}</li>`
    )
    .join('');

  const fulfillment =
    order.fulfillmentType === 'STORE_PICKUP'
      ? `In-Store Pickup (${order.pickupLocationName ?? 'Block 117, T.F. Kuboye Road, Lekki, Lagos'})`
      : `Home Delivery (${[
          order.shippingAddress?.street,
          order.shippingAddress?.city,
          order.shippingAddress?.state,
        ]
          .filter(Boolean)
          .join(', ')})`;

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;color:#1E1E1E;max-width:600px;margin:0 auto;">
      <h2 style="color:#C05621;letter-spacing:0.08em;">PRISTINE FASHION CLOSET</h2>
      <p><strong>Order #${escapeHtml(order.orderNumber)}</strong> (${escapeHtml(
    order.orderStatus
  )} · Payment: ${escapeHtml(order.paymentStatus)})</p>
      <p><strong>Customer:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(
    order.customerPhone
  )})</p>
      <p><strong>Fulfillment:</strong> ${escapeHtml(fulfillment)}</p>
      <ul>${itemsHtml}</ul>
      <p><strong>Total:</strong> ${escapeHtml(formatNaira(order.totalAmount))}</p>
    </div>
  `;

  const text = `Pristine Order #${order.orderNumber}\nCustomer: ${order.customerName} (${order.customerPhone})\nStatus: ${order.orderStatus} / Payment: ${order.paymentStatus}\nFulfillment: ${fulfillment}\nTotal: ${formatNaira(order.totalAmount)}`;

  await sendTransactionalEmail({
    to: adminEmail,
    subject: `[Pristine] New Order #${order.orderNumber} (${formatNaira(order.totalAmount)})`,
    html,
    text,
  });

  if (order.customerEmail) {
    await sendTransactionalEmail({
      to: order.customerEmail,
      subject: `Your Pristine Fashion Closet Order #${order.orderNumber}`,
      html,
      text,
    });
  }
}

export async function sendContactEnquiryEmail(payload: {
  name: string;
  email: string;
  message: string;
}) {
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'orders@pristinefashioncloset.com';
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;color:#1E1E1E;max-width:600px;">
      <h2 style="color:#C05621;">New Website Contact Enquiry</h2>
      <p><strong>Name:</strong> ${escapeHtml(payload.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(payload.email)}</p>
      <p><strong>Message:</strong></p>
      <blockquote style="border-left:3px solid #C05621;padding-left:12px;color:#555;">${escapeHtml(
        payload.message
      )}</blockquote>
    </div>
  `;
  const text = `New enquiry from ${payload.name} (${payload.email}):\n\n${payload.message}`;

  await sendTransactionalEmail({
    to: adminEmail,
    subject: `[Pristine Enquiry] Message from ${payload.name}`,
    html,
    text,
    replyTo: payload.email,
  });
}
