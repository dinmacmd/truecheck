/**
 * Whether a company may claim a registration: the Greenbook's holder must be the company's registered name.
 * Kept free of imports for `node --test`.
 */

const NOISE = /\b(limited|ltd|plc|nig|nigeria|co|company|inc|incorporated|llc|enterprises?|industries|international|intl|the|and)\b/g;

export function normaliseHolder(name: string | null | undefined): string {
  return (name ?? "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(NOISE, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function holderMatches(holder: string | null | undefined, registeredName: string | null | undefined): boolean {
  const h = normaliseHolder(holder);
  const r = normaliseHolder(registeredName);
  if (r.length < 4 || h.length < 4) return false;
  return h === r || h.startsWith(`${r} `) || r.startsWith(`${h} `);
}
