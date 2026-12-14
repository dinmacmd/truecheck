import type { CaptureSlotId } from "@/lib/data/types";

export const SLOTS: { id: CaptureSlotId; title: string; /** Short label for photo tiles. */ short: string; hint: string; required: boolean }[] = [
  { id: "front", title: "Front of pack", short: "Front", hint: "The whole front, with the logo and product name readable.", required: true },
  { id: "batch_code", title: "Batch code and expiry", short: "Batch code", hint: "Get close. The printed numbers should be sharp.", required: false },
  { id: "seal", title: "Seal or tamper strip", short: "Cap or seal", hint: "The cap seal, shrink-wrap, sticker or blister foil.", required: false },
  { id: "barcode", title: "Barcode", short: "Barcode", hint: "Flat and straight on, with the digits underneath visible.", required: false },
];
