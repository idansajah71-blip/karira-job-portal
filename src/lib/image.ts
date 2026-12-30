/**
 * Client-side image ingest: validate an uploaded file and compress it into a
 * compact data URL so it can live inside the localStorage-backed store without
 * blowing past the ~5 MB quota.
 */

export const MAX_IMAGE_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

const ALLOWED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

export interface CompressOptions {
  /** Longest edge after scaling. Defaults to 1024px. */
  maxDimension?: number;
  /** WebP/JPEG quality, 0–1. Defaults to 0.82. */
  quality?: number;
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('That file could not be read. Try another image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image could not be opened. The file may be damaged.'));
    image.src = url;
  });
}

/**
 * Validate + read an uploaded image, returning a compressed data URL.
 * SVGs pass through untouched (they are already tiny and scale infinitely).
 * Throws an `Error` with a user-facing message when the file is rejected.
 */
export async function readImageFile(file: File, options: CompressOptions = {}): Promise<string> {
  const { maxDimension = 1024, quality = 0.82 } = options;

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Choose a PNG, JPG, WEBP, GIF, AVIF, or SVG image.');
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    throw new Error('That file is too large — keep images under 2 MB.');
  }

  const original = await readAsDataURL(file);

  // Vector images are kept as-is: no pixels to downscale.
  if (file.type === 'image/svg+xml') return original;

  const image = await loadImage(original);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) return original;

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return original;
  ctx.drawImage(image, 0, 0, targetW, targetH);

  // Prefer WebP (small + keeps transparency); fall back per source type.
  try {
    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch {
    /* fall through */
  }
  const lossless = file.type === 'image/png' || file.type === 'image/gif' || file.type === 'image/webp';
  return lossless ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', quality);
}
