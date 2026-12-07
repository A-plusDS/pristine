import crypto from 'node:crypto';

export function verifyPaystackSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretKey = process.env.PAYSTACK_SECRET_KEY
): boolean {
  if (!signatureHeader || !secretKey) return false;
  const computed = crypto.createHmac('sha512', secretKey).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(computed, 'utf8');
  const receivedBuf = Buffer.from(signatureHeader.trim(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function verifyFlutterwaveSignature(
  verifHashHeader: string | null,
  secretHash = process.env.FLUTTERWAVE_WEBHOOK_HASH
): boolean {
  if (!verifHashHeader || !secretHash) return false;
  const expectedBuf = Buffer.from(secretHash.trim(), 'utf8');
  const receivedBuf = Buffer.from(verifHashHeader.trim(), 'utf8');
  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

export function isPaystackConfigured(): boolean {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  return Boolean(key && !key.includes('replace_with_paystack'));
}

export async function initializePaystackTransaction(params: {
  email: string;
  amountNaira: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}): Promise<{ authorizationUrl: string; accessCode: string; reference: string }> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!secretKey || !isPaystackConfigured()) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured.');
  }

  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amountNaira * 100), // Paystack expects kobo
      currency: 'NGN',
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: params.metadata ?? {},
    }),
  });

  const payload = (await res.json()) as {
    status: boolean;
    message?: string;
    data?: { authorization_url: string; access_code: string; reference: string };
  };

  if (!res.ok || !payload.status || !payload.data) {
    throw new Error(payload.message || 'Paystack transaction initialization failed.');
  }

  return {
    authorizationUrl: payload.data.authorization_url,
    accessCode: payload.data.access_code,
    reference: payload.data.reference,
  };
}

export async function verifyPaystackTransaction(reference: string): Promise<{
  verified: boolean;
  status: string;
  amountNaira: number;
  raw: unknown;
}> {
  const secretKey = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!secretKey || !isPaystackConfigured()) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured.');
  }

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secretKey}` },
      cache: 'no-store',
    }
  );

  const payload = (await res.json()) as {
    status: boolean;
    data?: { status: string; amount: number };
  };

  if (!res.ok || !payload.status || !payload.data) {
    return { verified: false, status: 'failed', amountNaira: 0, raw: payload };
  }

  return {
    verified: payload.data.status === 'success',
    status: payload.data.status,
    amountNaira: Math.round((payload.data.amount ?? 0) / 100),
    raw: payload.data,
  };
}
