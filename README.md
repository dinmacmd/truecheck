# TrueCheck

**Check it before you buy it.** TrueCheck helps shoppers in Nigerian markets check medicines, cosmetics and food before buying. You take a few guided photos of the pack, and TrueCheck compares them with the manufacturer's genuine packaging, looks up the NAFDAC registration number printed on the pack, checks the barcode number, and shows you every sign it checked and why.

Built for the **TCC Hackathon 2026: "Solve Local Problems with Global Solutions"**.

## The honesty rule

TrueCheck never presents AI as proof. A check ends in one of four outcomes:

| Outcome | When (decided by code rules, not the AI) |
|---|---|
| **Verified** | 2+ packaging signs match, none differ, and reference packaging exists |
| **Suspicious** | Any packaging sign clearly differs, the NAFDAC number belongs to a different product, or 3+ approved reports for the batch |
| **Unverified** | No reference packaging to compare the photos with |
| **Inconclusive** | Mixed signs, too few signs visible, or photos too blurry/dark |

The photo comparison is the main evidence. The NAFDAC registration lookup and the barcode checks are **supporting** evidence: a real registration number or a valid barcode can be copied onto a fake pack, so neither can make a product Verified.

**Confirmed counterfeit** can only come from a manufacturer or NAFDAC record, never from the AI.

Anything not connected yet (payments, AgriScan experts, other languages) is shown as "coming soon". Example data is always labelled.

## Registry and barcode data

- **NAFDAC Greenbook.** Products, NAFDAC numbers, holders, forms, strengths, approval dates and statuses come from a one-time snapshot of the public [NAFDAC Greenbook](https://greenbook.nafdac.gov.ng). Every place that shows this data says **"Source: NAFDAC Greenbook, snapshot <date>"**. The Greenbook has no API or licence, and its footer reads "© NAFDAC. All rights reserved", so the snapshot file is **not committed** (`data/greenbook/` is git-ignored): it is imported into Supabase only. `npm run greenbook:fetch` reads the same public JSON the Greenbook's own search table loads, 100 records at a time with a 2-second pause, keeping factual fields only. Refresh it rarely.
- **NAFDAC number on the pack.** Claude transcribes the number; plain code looks it up. Number found for the product: Registered. Number registered to another company's product: counts as a sign that differs. Number not in the snapshot: "Not in snapshot", never "fake" (it may be newer than the snapshot or misread).
- **Barcodes.** Read on the shopper's device from the barcode photo (the browser's BarcodeDetector, or [zxing-wasm](https://github.com/Sec-ant/zxing-wasm) served from `/zxing/`), with Claude's transcription as a fallback. `src/lib/domain/gs1.ts` checks the GS1 check digit and the prefix. The prefix shows which GS1 office issued the number, **not** the country of origin. For the owner, the app links to [Verified by GS1](https://www.gs1.org/services/verified-by-gs1) for the shopper to look up themselves: its free use is limited to 30 lookups a day, so the server never queries it.
- **Reference packaging** is added by the team per product: `public/references/gb-<Greenbook id>/front.jpg` (also `batch_code`, `seal`, `barcode`, and an optional `notes.txt`), uploaded with `npm run references:upload`.

## How it works

1. **Guided photos** (front, batch code, seal, barcode) taken with a plain file input that offers the camera or the photo library, so it works on any phone browser.
2. **In-browser quality checks**: blur (variance of the Laplacian) and darkness are measured before anything is uploaded. Photos are cropped and downscaled on the device.
3. **Evidence reading**: a server route sends the photos and the reference photos to Claude (`claude-opus-5-5`, image input). The model returns **structured JSON** (validated with Zod): one item per packaging check (logo and print, batch code, seal), each `match | mismatch | conflict | unavailable` with a plain-language detail, plus a transcription of the NAFDAC number and barcode digits.
4. **Supporting checks**: `src/lib/domain/supporting.ts` looks the NAFDAC number up in the Greenbook snapshot and checks the barcode (`gs1.ts`). Plain code, with unit tests.
5. **Outcome rules**: `src/lib/domain/outcome.ts` turns the evidence and reports into the outcome. It's pure code with unit tests.
6. **Result, evidence detail and share** pages read the stored check.

```
src/
  app/                 Next.js App Router pages + /api/checks route
  components/ui/       Button, StatusBadge, EvidenceRow, Notice, ProcessStep, CaptureSlot, InputField
  components/check/    Flow-specific pieces (camera primer, barcode scanner, share)
  lib/domain/          Outcome rules, GS1 and registration checks (+ tests), shopper-facing copy
  lib/ai/              Server-only Claude evidence reader
  lib/data/            Repository (Supabase or local snapshot), Greenbook helpers, types
  lib/photo/           Browser photo quality checks, resizing and on-device barcode reading
supabase/migrations/   Postgres schema with Row Level Security
scripts/               Greenbook snapshot fetch/import, reference photo upload
```


## Run it locally

Requirements: Node 20+ (Node 24 recommended).

```bash
npm install
cp .env.example .env.local   # then fill in the keys
npm run dev                  # http://localhost:3000
npm test                     # unit tests (outcome rules, GS1, MedSight, AgriScan, holder matching, webhook URL guard)
```

Environment variables (all read on the server, except the two `NEXT_PUBLIC_` ones):

| Variable | What for |
|---|---|
| `ANTHROPIC_API_KEY` | Photo checks, pack reading (MedSight) and leaf scans (AgriScan) |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project and publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only secret key: moderation, notifications, business data |
| `SUPABASE_DB_URL` | Only for applying migrations with the Supabase CLI |
| `NEXT_PUBLIC_SITE_URL` | Optional. The public address used in email links (e.g. `https://truecheck.example`). Without it, the request's own host is used |

- With only `ANTHROPIC_API_KEY` set, photo checks run on an **in-memory store** and the local Greenbook snapshot in `data/greenbook/` (`npm run greenbook:fetch` creates it). Accounts, reports, alerts and the business dashboard need Supabase.
- With Supabase: apply `supabase/migrations/` in order (`npx supabase db push --db-url "$SUPABASE_DB_URL"`), then run `npm run greenbook:import`.

### Scripts

| Script | What it does |
|---|---|
| `npm run greenbook:fetch` / `greenbook:import` | Take a one-time Greenbook snapshot (git-ignored) / load it into Supabase |
| `npm run alerts:fetch` / `alerts:import` | Take a one-time snapshot of NAFDAC public alerts (git-ignored) / load it into Supabase |
| `npm run references:upload` | Upload team-supplied reference photos from `public/references/` |
| `npm run admin:grant -- person@example.com` | Make an existing account a moderator (`/admin`). Add `--revoke` to undo |

### Supabase Auth settings

- **Email confirmation on** (Authentication › Sign In / Providers › Email).
- **Redirect URLs**: allow-list `<site>/auth/confirm` (sign-up confirmation and password reset) and `<site>/auth/accept` (team invitations and sign-in links sent by the server), for every address you use, e.g. `http://localhost:3000/**` and your production domain.
- **Site URL**: your production address.
- **SMTP**: Supabase's built-in email service sends only a few emails an hour and is meant for testing. Before real users, set a custom SMTP provider (Authentication › Emails › SMTP settings). When the limit is hit, the app says so instead of failing silently.

## What's in the app

- **Website**: landing page, How it works, For business (with pricing), Recalls and alerts, MedSight and AgriScan pages, About and contact, Trust and responsible AI, Privacy.
- **Consumer app** (`/app`): photo checks, barcode scan, product search, results with evidence and sharing; History; Reports (send, follow the timeline, add information, withdraw); Alerts with your state first; Notifications; MedSight (NAFDAC number, expiry and recalls, with pack reading from a photo); AgriScan (a guide to possible leaf problems, never a diagnosis, with "No confident match" when unsure); account settings, data export and account deletion.
- **Sign-in**: email and password with Supabase Auth, email confirmation, password reset.
- **Business dashboard** (`/business`): company sign-up and document verification, team invitations; claim products registered to you in the Greenbook and add reference photos; reports inbox and investigation (reporters stay anonymous), confirm a counterfeit batch (publishes a manufacturer alert and makes checks of that batch show "Confirmed counterfeit"); monitoring, analytics; API keys and signed webhooks; billing (Starter, payments coming soon); settings.
- **Public API** (`/api/v1/products`, `/api/v1/reports`, `/api/v1/alerts`): read-only, `Authorization: Bearer tc_live_…`. Keys are stored only as SHA-256 hashes. Documented on the dashboard's API page.
- **Admin** (`/admin`): verify companies, moderate reports (3 approved reports for one batch publish a community alert), contact messages and AgriScan expert requests.

Not connected yet, and labelled so in the app: payments, extension experts for AgriScan, languages other than English, email notifications.

## Data notes

- All products are real NAFDAC registrations. No result is ever invented for a real product: the app has no sample check history, and "Confirmed counterfeit" only comes from a verified manufacturer's confirmation of a specific batch.
- The Greenbook covers medicines, vaccines, herbals, medical devices, veterinary products and disinfectants. It doesn't list cosmetics or food, so those can only be checked by photos.
- Some Greenbook names carry data-entry markers (a trailing `_` or `$2`), which the app hides. Records the Greenbook marks "(duplicate)" are left out of lists but still match their number. A few numbers are listed for more than one company; the app says so.

## AI tools used

| Tool | What for |
|---|---|
| **Claude in Figma** | The designs, made **before the sprint**. Only the code was built during the sprint. |
| **Claude Code** (Claude Opus 5.5) | Writing and reviewing the application code, schema, tests and this README during the sprint |
| **Anthropic API** (`claude-opus-5-5`) | At runtime: reading packaging evidence from photos and returning structured JSON. It never decides the outcome. |

## Team

- _Add team member names here_

## Privacy

- Photos for a product check are sent to the server for that check and aren't stored. We store the outcome, the evidence text and the batch code so a result can be shared, and, for signed-in people who keep a history, who ran it.
- Report photos are stored privately and shown only to the reporter, moderators and (once approved, without the reporter's identity) the verified manufacturer, through links that last 10 minutes.
- Leaf-scan photos are kept only for signed-in people, so they can see past scans. Company verification documents are stored privately for moderators.
- People can download their data and delete their account from Settings.
