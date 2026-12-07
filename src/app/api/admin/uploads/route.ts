import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import {
  isCloudinaryConfigured,
  uploadToCloudinary,
  validateUploadFile,
} from '@/lib/cloudinary';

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
    const formData = await request.formData();
    const file = formData.get('file');
    const folderInput = String(formData.get('folder') || 'products');
    const folder = folderInput === 'brands' ? 'pristine/brands' : 'pristine/products';

    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'No image file provided.' }, { status: 400 });
    }

    const validation = validateUploadFile(file);
    if (!validation.ok) {
      return NextResponse.json({ ok: false, error: validation.error }, { status: 400 });
    }

    const uploaded = await uploadToCloudinary(file, folder);
    return NextResponse.json({ ok: true, url: uploaded.url, publicId: uploaded.publicId });
  } catch (err) {
    console.error('[Admin Upload POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Image upload failed.' }, { status: 500 });
  }
}
