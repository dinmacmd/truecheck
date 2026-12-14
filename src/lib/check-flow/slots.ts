import type { CaptureSlotId } from "@/lib/data/types";

export const SLOTS: { id: CaptureSlotId; title: string; hint: string; required: boolean }[] = [
  { id: "front", title: "Front of pack", hint: "The whole front, with the logo and product name readable.", required: true },
  { id: "batch_code", title: "Batch code and expiry", hint: "Get close. The printed numbers should be sharp.", required: false },
  { id: "seal", title: "Seal or tamper strip", hint: "The cap seal, shrink-wrap, sticker or blister foil.", required: false },
  { id: "barcode", title: "Barcode", hint: "Flat and straight on, with the digits underneath visible.", required: false },
];
