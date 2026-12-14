import type { CSSProperties } from "react";

/**
 * Icons exported from the Figma file, stored in /public/figma/icons.
 * Colour is baked into each SVG (as in the design), so by default these are decorative <img>s.
 * Pass `tint` to draw the same shape in `currentColor` instead (for states such as a selected tile,
 * where the design changes the icon colour).
 */
export type FigmaIconName =
  | "notice-info-20"
  | "evidence-match"
  | "evidence-unavailable"
  | "badge-verified-16"
  | "plus-20"
  | "chevron-right-16-brand"
  | "file-text-green"
  | "calendar"
  | "bell-green"
  | "share-18"
  | "clock"
  | "store"
  | "flag"
  | "hash"
  | "stethoscope"
  | "badge-inconclusive-16"
  | "badge-counterfeit-16"
  | "notice-x-20"
  | "alert-triangle"
  | "x-22"
  | "search-20-white"
  | "camera-18-white"
  | "external-link-22"
  | "message-22"
  | "download-22"
  | "chevron-left-18"
  | "chevron-right-18-white"
  | "alert-triangle-15"
  | "check-circle-15"
  | "crop"
  | "rotate"
  | "scan-20-white"
  | "arrow-left"
  | "arrow-right"
  | "arrow-right-20-white"
  | "badge-suspicious"
  | "badge-unverified"
  | "badge-verified"
  | "barcode"
  | "barcode-18"
  | "bell"
  | "camera"
  | "camera-18"
  | "check-10"
  | "check-12"
  | "check-12-white"
  | "chevron-right"
  | "dot-queued"
  | "dot-suspicious"
  | "dot-verified"
  | "eye"
  | "focus"
  | "minus-22"
  | "plus-16"
  | "retake"
  | "sun"
  | "upload-22"
  | "file-text"
  | "file-text-18"
  | "help-circle"
  | "info-16"
  | "layers"
  | "logo-mark"
  | "package"
  | "pill-18"
  | "pill-22"
  | "plus"
  | "search-16"
  | "search-18"
  | "search-18-dark"
  | "shield-alert"
  | "shield-check"
  | "smartphone"
  | "sprout"
  | "sprout-18"
  | "step-active"
  | "step-done"
  | "step-pending"
  | "upload";

export function FigmaIcon({ name, size, className = "", tint = false }: { name: FigmaIconName; size: number; className?: string; tint?: boolean }) {
  const src = `/figma/icons/${name}.svg`;
  if (tint) {
    const style: CSSProperties = {
      width: size,
      height: size,
      backgroundColor: "currentColor",
      maskImage: `url(${src})`,
      maskSize: "100% 100%",
      maskRepeat: "no-repeat",
      WebkitMaskImage: `url(${src})`,
      WebkitMaskSize: "100% 100%",
      WebkitMaskRepeat: "no-repeat",
    };
    return <span aria-hidden="true" className={`block shrink-0 ${className}`} style={style} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVGs; next/image adds nothing here
    <img src={src} width={size} height={size} alt="" aria-hidden="true" className={`block shrink-0 ${className}`} />
  );
}
