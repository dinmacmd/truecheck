/**
 * Browser-side photo checks, run before anything is uploaded.
 * - Blur: variance of the Laplacian on a small greyscale copy (low variance = few edges = blurry).
 * - Darkness: mean luminance.
 * Thresholds were tuned by hand on phone photos of packaging; they are deliberately lenient,
 * and the user can always choose "use anyway" (the server then treats quality as low).
 */

import { cropOnOriginal } from "./sizing";

export interface PhotoQuality {
  blurScore: number;
  brightness: number;
  isBlurry: boolean;
  isDark: boolean;
  ok: boolean;
}

export const BLUR_THRESHOLD = 60;
export const DARK_THRESHOLD = 50;
const ANALYSIS_SIZE = 320;
export const UPLOAD_MAX_EDGE = 1280;

export async function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // Safe: decode() has finished, the pixels are retained by the element.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export function measureQuality(img: CanvasImageSource & { width: number; height: number }): PhotoQuality {
  const scale = Math.min(1, ANALYSIS_SIZE / Math.max(img.width, img.height));
  const w = Math.max(3, Math.round(img.width * scale));
  const h = Math.max(3, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const grey = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0; i < w * h; i++) {
    const v = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    grey[i] = v;
    sum += v;
  }
  const brightness = sum / (w * h);

  let lapSum = 0;
  let lapSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = grey[i - w] + grey[i + w] + grey[i - 1] + grey[i + 1] - 4 * grey[i];
      lapSum += lap;
      lapSq += lap * lap;
      n++;
    }
  }
  const mean = lapSum / n;
  const blurScore = lapSq / n - mean * mean;

  const isBlurry = blurScore < BLUR_THRESHOLD;
  const isDark = brightness < DARK_THRESHOLD;
  return { blurScore: Math.round(blurScore), brightness: Math.round(brightness), isBlurry, isDark, ok: !isBlurry && !isDark };
}

/** Crop rectangle as fractions (0–1) of the image's width and height. */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

/** The crop to use for a photo: its own rectangle, or (older drafts) the centre zoom converted to one. */
export function photoCrop(p: { crop?: CropRect; zoom?: number }): CropRect {
  if (p.crop) return p.crop;
  const z = Math.max(1, p.zoom ?? 1);
  const side = 1 / z;
  return { x: (1 - side) / 2, y: (1 - side) / 2, w: side, h: side };
}

/** Crop and downscale to a JPEG data URL small enough to upload. */
export function renderJpeg(img: HTMLImageElement, crop: CropRect = FULL_CROP, maxEdge = UPLOAD_MAX_EDGE, quality = 0.82): string {
  const sx = crop.x * img.naturalWidth;
  const sy = crop.y * img.naturalHeight;
  const cropW = crop.w * img.naturalWidth;
  const cropH = crop.h * img.naturalHeight;
  const scale = Math.min(1, maxEdge / Math.max(cropW, cropH));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(cropW * scale));
  canvas.height = Math.max(1, Math.round(cropH * scale));
  canvas.getContext("2d")!.drawImage(img, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Rotate a JPEG data URL 90° clockwise. */
export async function rotateDataUrl(dataUrl: string, quality = 0.9): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalHeight;
  canvas.height = img.naturalWidth;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL("image/jpeg", quality);
}

export function dataUrlToBase64(dataUrl: string) {
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

/**
 * Cut `crop` (fractions of the photo as the shopper sees it, after `turns` quarter turns clockwise) from the
 * full-resolution original and scale it to `size` (output pixels, already in the turned orientation).
 * Rotation was applied by the browser when the original was decoded (EXIF orientation), so this only adds
 * the shopper's own turns. Never draws larger than the source.
 */
export function renderTurned(img: HTMLImageElement, crop: CropRect, turns: number, size: { w: number; h: number }, quality: number): string {
  const t = ((turns % 4) + 4) % 4;
  const c = cropOnOriginal(crop, t);
  const canvas = document.createElement("canvas");
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(size.w / 2, size.h / 2);
  ctx.rotate((t * Math.PI) / 2);
  const dw = t % 2 ? size.h : size.w;
  const dh = t % 2 ? size.w : size.h;
  ctx.drawImage(img, c.x * img.naturalWidth, c.y * img.naturalHeight, c.w * img.naturalWidth, c.h * img.naturalHeight, -dw / 2, -dh / 2, dw, dh);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Pixel size of `crop` as the shopper sees it (after their quarter turns). */
export function turnedCropSize(img: HTMLImageElement, crop: CropRect, turns: number): { w: number; h: number } {
  const c = cropOnOriginal(crop, turns);
  const w = c.w * img.naturalWidth;
  const h = c.h * img.naturalHeight;
  return ((turns % 4) + 4) % 2 ? { w: h, h: w } : { w, h };
}
