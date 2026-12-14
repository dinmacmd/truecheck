/**
 * Browser-side photo checks, run before anything is uploaded.
 * - Blur: variance of the Laplacian on a small greyscale copy (low variance = few edges = blurry).
 * - Darkness: mean luminance.
 * Thresholds were tuned by hand on phone photos of packaging; they are deliberately lenient,
 * and the user can always choose "use anyway" (the server then treats quality as low).
 */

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

/**
 * Crop (centre zoom) and downscale to a JPEG data URL small enough to upload.
 * zoom = 1 keeps the full frame; zoom = 2 keeps the central half.
 */
export function renderJpeg(img: HTMLImageElement, zoom = 1, maxEdge = UPLOAD_MAX_EDGE, quality = 0.82): string {
  const cropW = img.naturalWidth / zoom;
  const cropH = img.naturalHeight / zoom;
  const sx = (img.naturalWidth - cropW) / 2;
  const sy = (img.naturalHeight - cropH) / 2;
  const scale = Math.min(1, maxEdge / Math.max(cropW, cropH));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(cropW * scale);
  canvas.height = Math.round(cropH * scale);
  canvas.getContext("2d")!.drawImage(img, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export function dataUrlToBase64(dataUrl: string) {
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}
