import "server-only";
import { z } from "zod";
import { imageBlock, readStructured, type ImageInput } from "./structured";

const Field = z.object({ value: z.string().nullable(), clear: z.boolean() });
const PackReading = z.object({
  product_name: Field,
  nafdac_number: Field,
  batch: Field,
  /** "YYYY-MM" */
  expiry: Field,
});
export type PackReading = z.infer<typeof PackReading>;

const SYSTEM = `You read printed text off photos of medicine packs for MedSight, part of TrueCheck, used by people in Nigeria.

Transcribe exactly what is printed. Never guess, complete or correct anything, and never judge whether the medicine is genuine or safe.

Fields:
- product_name: the medicine's name and strength as printed, e.g. "Paracetamol 500 mg Tablets".
- nafdac_number: the NAFDAC registration number, usually after "NAFDAC Reg. No." or "NAFDAC No.", e.g. "A4-1234" or "04-5678". Copy it exactly.
- batch: the batch or lot number, usually after "Batch", "Lot", "B/N" or "LOT".
- expiry: the expiry date as "YYYY-MM" (for example "EXP 08/2026" becomes "2026-08", "EXP: AUG 26" becomes "2026-08"). Use the expiry date, never the manufacturing date.

For each field set value to null if it isn't visible or readable. Set clear to true only if every character is sharp and unambiguous; otherwise false.`;

/** What's printed on the pack, for the person to confirm. The registry lookup and the decision are done by code. */
export async function readMedicinePack(photos: ImageInput[]): Promise<PackReading> {
  return readStructured({
    system: SYSTEM,
    schema: PackReading,
    effort: "low",
    content: [{ type: "text", text: `Photos of one medicine pack (${photos.length}):` }, ...photos.map(imageBlock), { type: "text", text: "Transcribe the four fields now." }],
  });
}
