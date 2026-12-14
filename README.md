# TrueCheck

**Check it before you buy it.** TrueCheck helps shoppers in Nigerian markets check medicines, cosmetics and food before buying. You take a few guided photos of the pack, and TrueCheck compares them with the manufacturer's genuine packaging, looks up the batch, and shows you every sign it checked and why.

Built for the **TCC Hackathon 2026: "Solve Local Problems with Global Solutions"**.

## The honesty rule

TrueCheck never presents AI as proof. A check ends in one of four outcomes:

| Outcome | When (decided by code rules, not the AI) |
|---|---|
| **Verified** | 2+ signs match, none differ, and reference packaging exists |
| **Suspicious** | Any sign clearly differs, or 3+ approved reports for the batch |
| **Unverified** | No reference packaging and no registry record |
| **Inconclusive** | Mixed signs, too few signs visible, or photos too blurry/dark |

**Confirmed counterfeit** can only come from a manufacturer or NAFDAC record, never from the AI.

Anything not truly connected (NAFDAC registry, manufacturers, community reports) uses **seeded sample data** and is labelled "Sample data" or "Demo data" in the app.

## How it works

1. **Guided photos** (front, batch code, seal, barcode) taken with `<input type="file" capture="environment">`, so it works on any phone browser.
2. **In-browser quality checks**: blur (variance of the Laplacian) and darkness are measured before anything is uploaded. Photos are cropped and downscaled on the device.
3. **Evidence reading**: a server route sends the photos and the reference photos to Claude (`claude-opus-5-5`, image input). The model returns **structured JSON** (validated with Zod): one item per check, each `match | mismatch | conflict | unavailable`, plus a plain-language detail.
4. **Outcome rules**: `src/lib/domain/outcome.ts` turns evidence + registry + reports into the outcome. It's pure code with unit tests.
5. **Result, evidence detail and share** pages read the stored check.

```
src/
  app/                 Next.js App Router pages + /api/checks route
  components/ui/       Button, StatusBadge, EvidenceRow, Notice, ProcessStep, CaptureSlot, InputField
  components/check/    Flow-specific pieces (camera primer, barcode scanner, share)
  lib/domain/          Outcome rules (+ tests) and shopper-facing copy
  lib/ai/              Server-only Claude evidence reader
  lib/data/            Repository (Supabase or in-memory demo), seed data, types
  lib/photo/           Browser photo quality checks and resizing
supabase/migrations/   Postgres schema with Row Level Security
scripts/seed.ts        Seeds demo products and uploads reference photos
```

## Run it locally

Requirements: Node 20+ (Node 24 recommended).

```bash
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev                  # http://localhost:3000
npm test                     # outcome rule tests
```

- With only `ANTHROPIC_API_KEY` set, the app runs on an **in-memory demo store** (checks are lost when the server restarts).
- For the real database, create a Supabase project, run `supabase/migrations/0001_init.sql` in the SQL editor, fill in the Supabase keys, then run `npm run seed`.

All keys are read only on the server. `.env.local` is git-ignored.

## Features built during the sprint (from Mon 14 Dec 2026, 4:00 PM WAT)

Phase 1: Verify, end to end
- [x] Design tokens and core components from the Figma design system
- [x] Home, Start a check, Guided photos (with camera primer, "camera not opening" help, blurry/dark photo handling)
- [x] Review and crop, Analysing (with retry on failure)
- [x] Results: Verified, Suspicious, Unverified, Inconclusive, Confirmed counterfeit (authority record only)
- [x] Evidence detail, Share result (WhatsApp, native share, copy link)
- [x] Barcode lookup (BarcodeDetector where supported, manual digits otherwise) and search by name
- [x] Server-side Claude evidence reader with structured output, input validation, code-based outcome rules + tests
- [x] Supabase schema with RLS, and seed data
- [ ] Visual pass against every Figma screen (desktop and mobile)
- [ ] Real reference photos of the demo products
- [ ] Deployed on Vercel

Phase 2 (reports and moderation), Phase 3 (MedSight) and Phase 4 (AgriScan, business dashboard, landing page, sign-in): not started yet.

## Demo data

- **Lumière Skin Labs** is a fictional brand. **Kemfort Pharma** is a fictional medicine brand. Reference photos are taken by the team (to be added in `public/seed/`).
- Registry numbers are fake and start with `SAMPLE-`. They are not NAFDAC numbers.
- Demo batches: `KP24-0912` (known batch), `KP24-0777` (3 seeded approved reports, so Suspicious), `KP24-0666` (on a **simulated** authority counterfeit list, so Confirmed counterfeit).

## AI tools used

| Tool | What for |
|---|---|
| **Claude in Figma** | The designs, made **before the sprint**. Only the code was built during the sprint. |
| **Claude Code** (Claude Opus 5.5) | Writing and reviewing the application code, schema, tests and this README during the sprint |
| **Anthropic API** (`claude-opus-5-5`) | At runtime: reading packaging evidence from photos and returning structured JSON. It never decides the outcome. |

## Team

- _Add team member names here_

## Privacy

Shoppers' photos are sent to the server for one check and aren't stored. We store the outcome, the evidence text and the batch code so a result can be shared.
