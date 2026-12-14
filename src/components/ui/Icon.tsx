import type { SVGProps } from "react";

const PATHS = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12M18 6L6 18",
  alert: "M12 8v5m0 3.5v.01M10.3 3.9L2.6 17.5A2 2 0 004.3 20.5h15.4a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z",
  question: "M9.5 9a2.5 2.5 0 115 .5c0 1.5-2.5 2-2.5 3.5m0 3v.01M12 21a9 9 0 110-18 9 9 0 010 18z",
  minus: "M6 12h12",
  shield: "M12 3l7 3v5.5c0 4.4-3 8.3-7 9.5-4-1.2-7-5.1-7-9.5V6l7-3z",
  camera: "M4 8.5A1.5 1.5 0 015.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0120 8.5v9a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 17.5v-9zM12 16a3 3 0 100-6 3 3 0 000 6z",
  barcode: "M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zm9 2l-4.35-4.35",
  arrowRight: "M5 12h14m-6-6l6 6-6 6",
  arrowLeft: "M19 12H5m6-6l-6 6 6 6",
  share: "M8.5 13.5l7 4m0-11l-7 4M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zm12 7a3 3 0 100-6 3 3 0 000 6z",
  flag: "M5 21V4m0 0h11l-2 4 2 4H5",
  refresh: "M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0012.2 2M18.5 9A7 7 0 006.3 7",
  info: "M12 11v5m0-8.5v.01M12 21a9 9 0 110-18 9 9 0 010 18z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
