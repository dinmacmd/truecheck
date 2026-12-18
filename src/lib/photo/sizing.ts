/**
 * How big to send a photo so Claude can read small print. Pure code, no imports, for `node --test`.
 *
 * Claude Opus 5.5 reads images up to 2576 px on the long edge and 4784 visual tokens, one token per
 * 28×28 tile. Anything larger is downscaled by the API, so sending more only costs upload time. For a
 * 4:3 phone photo the token limit decides: about 2232×1674. We never upscale.
 */

export const CLAUDE_MAX_EDGE = 2576;
export const CLAUDE_MAX_TOKENS = 4784;

const tiles = (n: number) => Math.ceil(n / 28);

function fits(w: number, h: number, maxEdge: number, maxTokens: number) {
  return tiles(w) * 28 <= maxEdge && tiles(h) * 28 <= maxEdge && tiles(w) * tiles(h) <= maxTokens;
}

/** The largest aspect-preserving size, no bigger than the original, that Claude reads without downscaling. */
export function claudeFitSize(width: number, height: number, maxEdge = CLAUDE_MAX_EDGE, maxTokens = CLAUDE_MAX_TOKENS): { w: number; h: number } {
  width = Math.max(1, Math.round(width));
  height = Math.max(1, Math.round(height));
  if (fits(width, height, maxEdge, maxTokens)) return { w: width, h: height };
  if (height > width) {
    const r = claudeFitSize(height, width, maxEdge, maxTokens);
    return { w: r.h, h: r.w };
  }
  const aspect = width / height;
  let lo = 1;
  let hi = width; // lo always fits, hi never does
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (fits(mid, Math.max(Math.round(mid / aspect), 1), maxEdge, maxTokens)) lo = mid;
    else hi = mid;
  }
  return { w: lo, h: Math.max(Math.round(lo / aspect), 1) };
}

/**
 * Upload sizes. Vercel refuses request bodies over 4.5 MB, so the photos share a budget: the photo the
 * number is usually on (front) and the close-up get Claude's full size; the other sides a smaller one.
 */
export const DETAIL_SLOTS = new Set(["front", "label_closeup"]);
export const OTHER_MAX_EDGE = 1600;
/** Base64 characters for all photos together, leaving room for the rest of the JSON body. */
export const UPLOAD_BUDGET_B64 = 3_900_000;

/** JPEG qualities to try, best first, until the photos fit the budget. */
export const QUALITY_STEPS = [0.9, 0.82, 0.72] as const;

export interface FracRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A crop drawn on a photo that was turned `turns` quarter turns clockwise, as a rectangle on the unturned
 * original (all in fractions of the image). Lets us cut the crop from the full-resolution original.
 */
export function cropOnOriginal(crop: FracRect, turns: number): FracRect {
  const t = ((turns % 4) + 4) % 4;
  const { x, y, w, h } = crop;
  if (t === 1) return { x: y, y: 1 - x - w, w: h, h: w };
  if (t === 2) return { x: 1 - x - w, y: 1 - y - h, w, h };
  if (t === 3) return { x: 1 - y - h, y: x, w: h, h: w };
  return { x, y, w, h };
}
