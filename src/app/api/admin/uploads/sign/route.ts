import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import {
  createCloudinarySignedUploadParams,
  isCloudinaryConfigured,
} from '@/lib/cloudinary';

const signRequestSchema = z.object({
  folder: z.enum(['products', 'brands', 'videos']).default('videos'),
  resourceType: z.enum(['image', 'video']).default('video'),
});

/** Issues short-lived signed upload params so admin browsers upload videos directly to Cloudinary. */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error:
          'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const parsed = signRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid upload request.' }, { status: 400 });
    }

    const folderMap = {
      products: 'pristine/products',
      brands: 'pristine/brands',
      videos: 'pristine/videos',
    } as const;

    const signed = createCloudinarySignedUploadParams(
      folderMap[parsed.data.folder],
      parsed.data.resourceType
    );

    return NextResponse.json({
      ok: true,
      ...signed,
    });
  } catch (err) {
    console.error('[Admin Upload Sign POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Could not prepare upload.' }, { status: 500 });
  }
}
