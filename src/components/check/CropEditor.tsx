"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { CropRect } from "@/lib/photo/quality";

/* Figma: crop view on C-D05 · Review & crop (61:962): dimmed outside, white frame, lime corner handles. */

type Handle = "move" | "nw" | "ne" | "sw" | "se";
const MIN = 0.15;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function applyDrag(start: CropRect, handle: Handle, dx: number, dy: number): CropRect {
  if (handle === "move") {
    return { ...start, x: clamp(start.x + dx, 0, 1 - start.w), y: clamp(start.y + dy, 0, 1 - start.h) };
  }
  let { x, y, w, h } = start;
  const right = x + w;
  const bottom = y + h;
  if (handle === "nw" || handle === "sw") {
    x = clamp(x + dx, 0, right - MIN);
    w = right - x;
  } else {
    w = clamp(w + dx, MIN, 1 - x);
  }
  if (handle === "nw" || handle === "ne") {
    y = clamp(y + dy, 0, bottom - MIN);
    h = bottom - y;
  } else {
    h = clamp(h + dy, MIN, 1 - y);
  }
  return { x, y, w, h };
}

export function CropEditor({ src, alt, crop, onCommit }: { src: string; alt: string; crop: CropRect; onCommit: (c: CropRect) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [draft, setDraft] = useState<CropRect | null>(null);
  const drag = useRef<{ handle: Handle; startX: number; startY: number; start: CropRect } | null>(null);
  const current = draft ?? crop;

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Where the photo sits inside the frame (object-fit: contain).
  let frame = { left: 0, top: 0, width: 0, height: 0 };
  if (natural && box) {
    const pad = 24; // keeps the corner handles inside the frame, as in the design
    const scale = Math.min((box.w - 2 * pad) / natural.w, (box.h - 2 * pad) / natural.h);
    const width = natural.w * scale;
    const height = natural.h * scale;
    frame = { left: (box.w - width) / 2, top: (box.h - height) / 2, width, height };
  }

  function onPointerDown(e: PointerEvent<HTMLElement>) {
    e.preventDefault();
    e.stopPropagation();
    const handle = (e.currentTarget.dataset.handle ?? "move") as Handle;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { handle, startX: e.clientX, startY: e.clientY, start: current };
  }
  function onPointerMove(e: PointerEvent) {
    const d = drag.current;
    if (!d || !frame.width) return;
    setDraft(applyDrag(d.start, d.handle, (e.clientX - d.startX) / frame.width, (e.clientY - d.startY) / frame.height));
  }
  function onPointerUp() {
    if (!drag.current) return;
    drag.current = null;
    if (draft) onCommit(draft);
    setDraft(null);
  }
  function onKeyDown(e: KeyboardEvent) {
    const step = 0.02;
    const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    onCommit(applyDrag(crop, e.shiftKey ? "se" : "move", dx, dy));
  }

  const rect = {
    left: frame.left + current.x * frame.width,
    top: frame.top + current.y * frame.height,
    width: current.w * frame.width,
    height: current.h * frame.height,
  };
  const corner = "absolute size-3.5 rounded-[3px] bg-brand-accent touch-none";

  return (
    <div ref={boxRef} className="relative h-[320px] overflow-hidden rounded-[18px] bg-bg-inverse select-none md:h-[440px]" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL preview */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
        className="absolute"
        style={{ left: frame.left, top: frame.top, width: frame.width || "100%", height: frame.height || "100%" }}
      />
      {frame.width > 0 && (
        <div
          role="group"
          tabIndex={0}
          aria-label="Crop area. Arrow keys move it; Shift and arrow keys resize it."
          onKeyDown={onKeyDown}
          data-handle="move"
          onPointerDown={onPointerDown}
          className="absolute cursor-move touch-none border-2 border-white shadow-[0_0_0_9999px_#00000059] focus-visible:outline-3 focus-visible:outline-brand-accent"
          style={rect}
        >
          <span data-handle="nw" onPointerDown={onPointerDown} className={`${corner} -top-[8px] -left-[8px] cursor-nwse-resize`} />
          <span data-handle="ne" onPointerDown={onPointerDown} className={`${corner} -top-[8px] -right-[8px] cursor-nesw-resize`} />
          <span data-handle="sw" onPointerDown={onPointerDown} className={`${corner} -bottom-[8px] -left-[8px] cursor-nesw-resize`} />
          <span data-handle="se" onPointerDown={onPointerDown} className={`${corner} -right-[8px] -bottom-[8px] cursor-nwse-resize`} />
        </div>
      )}
    </div>
  );
}
