import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sendContactEnquiryEmail } from '@/lib/email';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const contactSchema = z.object({
  name: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(255),
  message: z.string().trim().min(5).max(3000),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`contact:${ip}`, { limit: 8, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many messages sent. Please wait a minute before trying again.' },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Please complete all fields.' },
        { status: 400 }
      );
    }

    let savedToDb = false;
    if (isDatabaseConfigured()) {
      await prisma.contactEnquiry.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          message: parsed.data.message,
        },
      });
      savedToDb = true;
    }

    let emailSent = false;
    try {
      const emailResult = await sendContactEnquiryEmail(parsed.data);
      emailSent = emailResult.sent;
    } catch (emailErr) {
      console.error('[Email] Failed sending contact enquiry alert:', emailErr);
      if (!savedToDb) {
        return NextResponse.json(
          { error: 'Could not send enquiry right now. Please try WhatsApp instead.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ ok: true, emailSent });
  } catch (err) {
    console.error('[Contact API] Error:', err);
    return NextResponse.json({ error: 'Could not send enquiry right now.' }, { status: 500 });
  }
}
