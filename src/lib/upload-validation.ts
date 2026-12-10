const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const ALLOWED_VIDEO_MIME_TYPES = new Set([
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-m4v',
]);

const ALLOWED_VIDEO_EXTENSIONS = /\.(mp4|mov|webm|m4v)$/i;

export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB (under Cloudinary Free 100 MB video cap)

/** Validates product/brand image uploads before sending to Cloudinary. */
export function validateUploadFile(file: { type: string; size: number }): {
  ok: boolean;
  error?: string;
} {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      ok: false,
      error: 'Unsupported image format. Please upload JPG, PNG, WebP, or AVIF.',
    };
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'Image size must be between 1 byte and 8 MB.',
    };
  }
  return { ok: true };
}

/** Validates short product video clips for direct browser-to-Cloudinary uploads. */
export function validateVideoUploadFile(file: { type: string; size: number; name?: string }): {
  ok: boolean;
  error?: string;
} {
  const hasAllowedMime = ALLOWED_VIDEO_MIME_TYPES.has(file.type);
  const hasAllowedExt = Boolean(file.name && ALLOWED_VIDEO_EXTENSIONS.test(file.name));
  if (!hasAllowedMime && !(file.type === '' && hasAllowedExt)) {
    return {
      ok: false,
      error: 'Unsupported video format. Please upload MP4, MOV (iPhone), WebM, or M4V.',
    };
  }
  if (file.size <= 0 || file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return {
      ok: false,
      error: 'Video size must be between 1 byte and 50 MB.',
    };
  }
  return { ok: true };
}

/** Ensures stored product/brand/banner/video URLs use relative local paths or HTTPS. */
export function isSafeMediaUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!url) return false;
  if (url.startsWith('/images/') || url.startsWith('/brand/')) {
    return !url.includes('..');
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Formats Cloudinary URLs as WhatsApp/OpenGraph-friendly <=1200px JPEG previews. */
export function toSocialPreviewImageUrl(rawUrl: string): string {
  const clean = rawUrl.trim();
  const segment = '/image/upload/';
  if (!clean.startsWith('https://res.cloudinary.com/')) return clean;
  const idx = clean.indexOf(segment);
  if (idx === -1) return clean;
  return `${clean.slice(0, idx + segment.length)}w_1200,h_1200,c_limit,f_jpg,q_auto/${clean.slice(
    idx + segment.length
  )}`;
}
