import crypto from 'node:crypto';
export {
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  validateUploadFile,
  validateVideoUploadFile,
} from '@/lib/upload-validation';

export function isCloudinaryConfigured(): boolean {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const key = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  return Boolean(
    cloud &&
      key &&
      secret &&
      !cloud.includes('your-cloudinary') &&
      !key.includes('your-cloudinary')
  );
}

/** Generates short-lived SHA-1 signature parameters for Cloudinary uploads. */
export function createCloudinarySignedUploadParams(
  folder = 'pristine/products',
  resourceType: 'image' | 'video' = 'image'
): {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
  uploadUrl: string;
} {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret || !isCloudinaryConfigured()) {
    throw new Error('Cloudinary credentials are not configured.');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
  };
}

export async function uploadToCloudinary(
  file: File,
  folder = 'pristine/products'
): Promise<{ url: string; publicId: string }> {
  const signed = createCloudinarySignedUploadParams(folder, 'image');

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signed.apiKey);
  formData.append('timestamp', String(signed.timestamp));
  formData.append('folder', signed.folder);
  formData.append('signature', signed.signature);

  const res = await fetch(signed.uploadUrl, {
    method: 'POST',
    body: formData,
  });

  const data = (await res.json()) as {
    secure_url?: string;
    public_id?: string;
    error?: { message?: string };
  };

  if (!res.ok || !data.secure_url || !data.public_id) {
    throw new Error(data.error?.message || 'Cloudinary upload failed.');
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
  };
}
