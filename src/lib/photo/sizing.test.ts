import { test } from "node:test";
import assert from "node:assert/strict";
import { CLAUDE_MAX_EDGE, CLAUDE_MAX_TOKENS, claudeFitSize, cropOnOriginal } from "./sizing.ts";

const tokens = (s: { w: number; h: number }) => Math.ceil(s.w / 28) * Math.ceil(s.h / 28);

test("a 12 MP phone photo is sized to Claude's limit, about 2232×1674", () => {
  const s = claudeFitSize(4032, 3024);
  assert.ok(s.w >= 2200 && s.w <= 2240, `width ${s.w}`);
  assert.ok(Math.abs(s.w / s.h - 4 / 3) < 0.01);
  assert.ok(tokens(s) <= CLAUDE_MAX_TOKENS);
  assert.ok(s.w <= CLAUDE_MAX_EDGE);
});

test("portrait photos keep their orientation", () => {
  const s = claudeFitSize(3024, 4032);
  assert.ok(s.h > s.w);
  assert.ok(tokens(s) <= CLAUDE_MAX_TOKENS);
});

test("never upscales: small photos and crops are sent as they are", () => {
  assert.deepEqual(claudeFitSize(1600, 1200), { w: 1600, h: 1200 });
  assert.deepEqual(claudeFitSize(640, 300), { w: 640, h: 300 });
});

test("a long thin crop is limited by the 2576 px edge", () => {
  const s = claudeFitSize(4000, 400);
  assert.ok(Math.ceil(s.w / 28) * 28 <= CLAUDE_MAX_EDGE);
  assert.ok(tokens(s) <= CLAUDE_MAX_TOKENS);
});

test("the custom limits cap the other sides", () => {
  const s = claudeFitSize(4032, 3024, 1600, 100_000);
  assert.ok(s.w <= 1600 && s.w >= 1560);
});

test("a crop on a turned photo maps back to the right part of the original", () => {
  const crop = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
  assert.deepEqual(cropOnOriginal(crop, 0), crop);
  // One turn clockwise: the original's left edge becomes the top.
  const one = cropOnOriginal(crop, 1);
  assert.ok(Math.abs(one.x - 0.2) < 1e-9 && Math.abs(one.y - 0.6) < 1e-9 && one.w === 0.4 && one.h === 0.3);
  // Four turns is no turn; the full photo stays the full photo at any turn.
  assert.deepEqual(cropOnOriginal(crop, 4), crop);
  for (const t of [1, 2, 3]) assert.deepEqual(cropOnOriginal({ x: 0, y: 0, w: 1, h: 1 }, t), { x: 0, y: 0, w: 1, h: 1 });
  // Turning there and back: three turns undo one.
  const back = cropOnOriginal(cropOnOriginal(crop, 1), 3);
  for (const k of ["x", "y", "w", "h"] as const) assert.ok(Math.abs(back[k] - crop[k]) < 1e-9, k);
});
