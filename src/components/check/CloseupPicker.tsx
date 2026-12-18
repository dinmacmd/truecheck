"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import { originalPhotos } from "@/lib/check-flow/originals";
import { draftStore, useDraft } from "@/lib/check-flow/store";
import { SLOTS } from "@/lib/check-flow/slots";
import { loadImage, renderTurned, turnedCropSize, type CropRect } from "@/lib/photo/quality";
import type { CaptureSlotId } from "@/lib/data/types";

/**
 * Optional step: the shopper zooms the photo so the NAFDAC number sits inside a fixed frame, like the camera
 * guide. The part under the frame is sent as an extra close-up, cut from the full-resolution original.
 * Drag to move, pinch or scroll to zoom; buttons and arrow keys do the same without gestures.
 */

const FRAME = { w: 0.84, h: 0.3 }; // of the viewer
const MAX_ZOOM = 12;
const BUTTON =
  "flex h-8 items-center gap-2 rounded-full border border-border-default bg-bg-surface px-3 text-sm leading-5 font-medium text-text-primary shadow-button-secondary hover:bg-bg-subtle disabled:opacity-50";

type View = { cx: number; cy: number; z: number };

export function CloseupPicker() {
  const draft = useDraft();
  const photos = SLOTS.filter((s) => draft.photos[s.id]);
  const [open, setOpen] = useState(false);
  const [slot, setSlot] = useState<CaptureSlotId>("front");
  const saved = draft.closeup;
  const savedPhoto = saved ? draft.photos[saved.slot] : undefined;
  const savedValid = !!saved && !!savedPhoto && (saved.photoId ?? null) === (savedPhoto.id ?? null);

  if (!photos.length) return null;
  const chosen = photos.find((s) => s.id === slot) ?? photos[0];

  return (
    <section aria-labelledby="closeup-title" className="flex flex-col gap-3 rounded-[24px] bg-bg-surface p-5 shadow-elevation-1">
      <div className="flex flex-col gap-1">
        <h2 id="closeup-title" className="text-base leading-6 tracking-[-0.16px] text-text-primary">
          Crop to the NAFDAC number <span className="font-normal text-text-secondary">(optional)</span>
        </h2>
        <p className="text-xs leading-4 text-text-secondary">
          The number is often tiny. Zoom in until it fills the frame and we&apos;ll send that part at full detail.
        </p>
      </div>

      {open ? (
        <>
          {photos.length > 1 && (
            <div role="group" aria-label="Photo with the NAFDAC number" className="flex flex-wrap gap-1.5">
              {photos.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === chosen.id}
                  onClick={() => setSlot(s.id)}
                  className={`h-8 rounded-full px-3 text-xs leading-4 font-medium ${s.id === chosen.id ? "bg-brand-primary text-white" : "bg-bg-subtle text-text-primary"}`}
                >
                  {s.short}
                </button>
              ))}
            </div>
          )}
          <Viewer
            key={chosen.id}
            slot={chosen.id}
            title={chosen.title}
            initial={saved && saved.slot === chosen.id && savedValid ? saved.crop : null}
            onSave={(crop) => {
              const p = draftStore.get().photos[chosen.id];
              if (!p) return;
              draftStore.update({ closeup: { slot: chosen.id, photoId: p.id ?? null, crop } });
              setOpen(false);
            }}
            onCancel={() => setOpen(false)}
          />
        </>
      ) : savedValid ? (
        <div className="flex items-center gap-3">
          <SavedPreview />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-sm leading-5 font-semibold text-text-primary">Close-up added</p>
            <div className="flex gap-1.5">
              <button
                type="button"
                className={BUTTON}
                onClick={() => {
                  setSlot(saved!.slot);
                  setOpen(true);
                }}
              >
                Change
              </button>
              <button type="button" className={BUTTON} onClick={() => draftStore.update({ closeup: null })}>
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button type="button" className={`${BUTTON} self-start`} onClick={() => setOpen(true)}>
          <FigmaIcon name="crop" size={16} />
          Crop to the NAFDAC number
        </button>
      )}
    </section>
  );
}

/** Small preview of the saved close-up, cut from the stored copy. */
function SavedPreview() {
  const draft = useDraft();
  const [src, setSrc] = useState<string | null>(null);
  const c = draft.closeup;
  const p = c ? draft.photos[c.slot] : undefined;
  useEffect(() => {
    if (!c || !p) return;
    let live = true;
    void (async () => {
      const img = await loadImage(await (await fetch(p.dataUrl)).blob());
      const px = turnedCropSize(img, c.crop, 0);
      const scale = Math.min(1, 192 / Math.max(px.w, px.h));
      const url = renderTurned(img, c.crop, 0, { w: Math.max(1, Math.round(px.w * scale)), h: Math.max(1, Math.round(px.h * scale)) }, 0.85);
      if (live) setSrc(url);
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [c, p]);
  return (
    <div className="grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-lg bg-bg-inverse">
      {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
      {src && <img src={src} alt="Your close-up of the NAFDAC number" className="max-h-full max-w-full" />}
    </div>
  );
}

function Viewer({
  slot,
  title,
  initial,
  onSave,
  onCancel,
}: {
  slot: CaptureSlotId;
  title: string;
  initial: CropRect | null;
  onSave: (crop: CropRect) => void;
  onCancel: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [view, setView] = useState<View | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  // Show the full-resolution original (turned like the stored copy) so zooming stays sharp.
  useEffect(() => {
    const p = draftStore.get().photos[slot];
    if (!p) return;
    let url: string | null = null;
    let live = true;
    void (async () => {
      const original = originalPhotos.get(p.id);
      if (!original) return setSrc(p.dataUrl);
      if (!(p.turns ?? 0)) {
        url = URL.createObjectURL(original);
        return setSrc(url);
      }
      const img = await loadImage(original);
      const full = { x: 0, y: 0, w: 1, h: 1 };
      const px = turnedCropSize(img, full, p.turns ?? 0);
      const rendered = renderTurned(img, full, p.turns ?? 0, { w: Math.round(px.w), h: Math.round(px.h) }, 0.92);
      if (live) setSrc(rendered);
    })().catch(() => live && setSrc(p.dataUrl));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [slot]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fit scale: the whole photo visible at zoom 1.
  const fit = natural && box ? Math.min(box.w / natural.w, box.h / natural.h) : 0;
  const frame = box ? { w: box.w * FRAME.w, h: box.h * FRAME.h } : { w: 0, h: 0 };

  // Until the shopper moves it: the saved close-up filling the frame, or the middle at 2×.
  const first: View =
    initial && natural && fit
      ? { cx: initial.x + initial.w / 2, cy: initial.y + initial.h / 2, z: Math.min(MAX_ZOOM, Math.max(1, frame.w / (initial.w * natural.w * fit))) }
      : { cx: 0.5, cy: 0.5, z: 2 };
  const v = view ?? first;
  const scale = fit * v.z;
  const clampView = (n: View): View => ({ cx: Math.min(1, Math.max(0, n.cx)), cy: Math.min(1, Math.max(0, n.cy)), z: Math.min(MAX_ZOOM, Math.max(1, n.z)) });
  const zoomBy = (f: number) => setView((cur) => clampView({ ...(cur ?? v), z: (cur ?? v).z * f }));
  const panBy = (dxPx: number, dyPx: number) =>
    natural && scale && setView((cur) => clampView({ ...(cur ?? v), cx: (cur ?? v).cx - dxPx / (natural.w * scale), cy: (cur ?? v).cy - dyPx / (natural.h * scale) }));

  function crop(): CropRect | null {
    if (!natural || !scale) return null;
    const w = frame.w / (natural.w * scale);
    const h = frame.h / (natural.h * scale);
    const x0 = Math.max(0, v.cx - w / 2);
    const y0 = Math.max(0, v.cy - h / 2);
    const x1 = Math.min(1, v.cx + w / 2);
    const y1 = Math.min(1, v.cy + h / 2);
    return x1 - x0 > 0.01 && y1 - y0 > 0.01 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  }

  function onPointerDown(e: PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function onPointerMove(e: PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const pts = [...pointers.current.entries()];
    if (pts.length >= 2) {
      // Pinch: zoom by the change in distance between the two fingers.
      const other = pts.find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before > 0) zoomBy(after / before);
    } else panBy(e.clientX - prev.x, e.clientY - prev.y);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function onPointerUp(e: PointerEvent) {
    pointers.current.delete(e.pointerId);
  }
  function onWheel(e: WheelEvent) {
    zoomBy(Math.exp(-e.deltaY * 0.002));
  }
  function onKeyDown(e: KeyboardEvent) {
    const step = 24;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[e.key]) {
      e.preventDefault();
      panBy(...moves[e.key]);
    } else if (e.key === "+" || e.key === "=") zoomBy(1.25);
    else if (e.key === "-") zoomBy(0.8);
  }

  const imgStyle =
    natural && box && scale
      ? { left: box.w / 2 - v.cx * natural.w * scale, top: box.h / 2 - v.cy * natural.h * scale, width: natural.w * scale, height: natural.h * scale }
      : { left: 0, top: 0, width: "100%", height: "100%" };
  const current = crop();

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={boxRef}
        role="application"
        tabIndex={0}
        aria-label={`${title}: drag to move, pinch or scroll to zoom. Arrow keys move, plus and minus zoom.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        className="relative h-[300px] cursor-grab touch-none overflow-hidden rounded-[18px] bg-bg-inverse select-none focus-visible:outline-3 focus-visible:outline-brand-accent"
      >
        {src && (
          // eslint-disable-next-line @next/next/no-img-element -- local photo
          <img
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            className="absolute max-w-none"
            style={imgStyle}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-lg border-2 border-brand-accent shadow-[0_0_0_9999px_#0000008c]"
          style={{ left: (box?.w ?? 0) / 2 - frame.w / 2, top: (box?.h ?? 0) / 2 - frame.h / 2, width: frame.w, height: frame.h }}
        />
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs leading-4 text-white">Fit the NAFDAC number inside the frame</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className={BUTTON} onClick={() => zoomBy(0.8)} aria-label="Zoom out">
          −
        </button>
        <button type="button" className={BUTTON} onClick={() => zoomBy(1.25)} aria-label="Zoom in">
          +
        </button>
        <span className="flex-1" />
        <button type="button" className={BUTTON} onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          disabled={!current}
          onClick={() => current && onSave(current)}
          className="flex h-8 items-center gap-2 rounded-full bg-brand-primary px-3 text-sm leading-5 font-semibold text-white disabled:opacity-50"
        >
          Use this close-up
        </button>
      </div>
    </div>
  );
}
