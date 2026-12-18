# TrueCheck

**Check it before you buy it.**

Live app: https://truecheck-wine.vercel.app

Built solo for the **TCC Hackathon 2026**, under the theme "Solve Local Problems with Global Solutions".

## What it does

Fake and unregistered products are common in Nigerian markets: medicines, creams and skincare, drinks, snacks and other packaged goods. Most shoppers can't easily tell a real pack from a copy, and checking a NAFDAC number online means typing it into a government website.

TrueCheck lets a shopper check a packaged product with their phone camera, right at the stall or pharmacy:

1. **Take a few guided photos** of the pack: front, batch code, seal and barcode.
2. **TrueCheck reads the pack.** It picks up the NAFDAC number and barcode from the photos, so nobody has to type them.
3. **It checks the evidence:**
   - Compares the photos with the manufacturer's genuine reference packaging (Claude, with image input)
   - Looks the NAFDAC number up in the NAFDAC Greenbook (a snapshot of the public register)
   - Validates the barcode (GS1 check digit and country prefix)
4. **It gives one of four honest outcomes,** with every sign it checked and what to do next.
5. **The shopper can report a suspicious product.** Moderators review reports before they become public alerts, and brands can investigate them.

### The honesty rule

TrueCheck never presents AI as proof. The AI only reads evidence from the photos. **Code rules, not the AI, decide the outcome:**

| Outcome | When |
|---|---|
| Verified | At least 2 packaging signs match the reference, none differ, and reference packaging exists |
| Suspicious | A sign clearly differs, or the NAFDAC number belongs to another company's product, or 3 or more approved reports exist for the batch |
| Unverified | No reference packaging on file to compare with |
| Inconclusive | Mixed signs, too few signs visible, or photos too blurry or dark |

- A valid NAFDAC number or barcode is supporting evidence only. It can never produce "Verified" on its own, because counterfeiters copy real numbers.
- "Confirmed counterfeit" only comes from a verified manufacturer confirming a specific batch in the business dashboard, never from the AI. NAFDAC alerts that name a product are shown with the result but don't change the outcome.
- If a number isn't in the register snapshot, TrueCheck says "Not in snapshot". It never says "fake".

## Data sources

| Source | How it's used |
|---|---|
| NAFDAC Greenbook | A snapshot of the public register of 9,205 products (drugs, medical devices, vaccines, herbals, veterinary products, disinfectants), taken on 14 Dec 2026. Every result shows "Source: NAFDAC Greenbook, snapshot 14 Dec 2026" and links to the product's Greenbook page. NAFDAC holds the rights to this data, so the snapshot isn't included in this repo. |
| GS1 barcodes | The check digit and country prefix (615 = GS1 Nigeria) are validated in the app. For the owner, the app links to Verified by GS1 and never queries it from the server. |
| NAFDAC public alerts | A snapshot of 403 public alerts (recalls, falsified and counterfeit products) from nafdac.gov.ng, taken on 16 Dec 2026. Shown on the Alerts pages, in MedSight and with check results, each linking to the full notice. Not included in this repo, for the same reason. |
| Reference packaging | Photos of genuine packs, added by verified brands in the business dashboard (or by the team with `npm run references:upload`). **None are in place yet**, so photo checks currently end as "Unverified". |

**Coverage today:** the NAFDAC number lookup covers products in the Greenbook. Food, drinks and cosmetics are regulated by NAFDAC too, but they're recorded elsewhere. For those, TrueCheck relies on the packaging comparison.

## How to run it

**Requirements:** Node 22.18 or later (the scripts and tests run TypeScript directly; developed on Node 24), a Supabase project, and an Anthropic API key. Without Supabase, only photo checks run, on an in-memory store; accounts, reports, alerts and the business pages need it.

```bash
npm install
cp .env.example .env.local     # then fill in the keys (see below)
npm run dev                    # http://localhost:3000
npm test                       # unit tests (outcome rules, barcode checks and more)
```

**Environment variables** (in `.env.local`, which is git-ignored):

| Variable | What it is |
|---|---|
| `ANTHROPIC_API_KEY` | Claude: photo checks, MedSight pack reading and AgriScan (server only) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key (server only) |
| `SUPABASE_DB_URL` | Database connection string, only needed to run migrations |
| `NEXT_PUBLIC_SITE_URL` | Optional. The site's public URL, used in email links. Without it, the request's own address is used (leave it unset for Vercel Preview) |
| `CRON_SECRET` | Random string (16+ characters). Vercel Cron sends it to `/api/cron/alerts`, the daily import of new NAFDAC alerts (`vercel.json`). Without it the job is refused |
| `TRUECHECK_SEARCH_DISABLED` | Optional. Set to `true` to switch product search off on purpose. Unset or any other value leaves search on |

**Set up the database:**

```bash
npx supabase db push --db-url "$SUPABASE_DB_URL"   # apply supabase/migrations/ 0001 to 0007
npm run greenbook:fetch        # take the Greenbook snapshot (saved to data/greenbook/, git-ignored)
npm run greenbook:import       # load it into Supabase
npm run alerts:fetch           # take the NAFDAC public alerts snapshot (data/nafdac-alerts/, git-ignored)
npm run alerts:import          # load it into Supabase
npm run references:upload      # upload reference photos from public/references/ (none yet)
npm run admin:grant -- you@example.com   # make an existing account an admin (add --revoke to undo)
```

The Anthropic key and the Supabase secret key are read only on the server; the two `NEXT_PUBLIC_` values are public by design. Row Level Security is on for every table.

For email sign-up, password reset and team invitations, add `<site>/auth/confirm` and `<site>/auth/accept` to the redirect URLs in Supabase Auth, and set up your own SMTP provider (Supabase's built-in one sends only a few emails an hour).

## Features built during the sprint

The sprint ran from Mon 14 Dec 2026, 4:00 PM WAT. **All the code in this repo was written during the sprint.** Only the designs existed before (see "AI tools used").

**Checking a product**
- Guided photo capture that works in any phone browser, with camera-permission help
- On-device photo quality checks (blur and darkness) before upload; photos are cropped and resized on the phone
- NAFDAC number and barcode read from the photos, with typing as a fallback only
- Server-side evidence reader using Claude with structured JSON output, validated with Zod
- Outcome rules in plain code, with unit tests
- Result pages for all outcomes, an evidence detail view, and sharing (WhatsApp, native share, copy link)

**Real registry data**
- NAFDAC Greenbook snapshot (9,205 products) imported into Supabase
- Register search by product name or NAFDAC number, with category filters
- Registration status, number-mismatch detection (same company vs. another company) and duplicate-number warnings
- GS1 barcode validation (check digit, Nigerian prefix, in-store and coupon codes flagged)

**Modules and platform**
- Sign-in with email and password (Supabase Auth), with email confirmation and password reset
- MedSight: looks up a NAFDAC number (typed, or read from a photo of the pack by Claude) in the Greenbook snapshot, checks the expiry date, and shows NAFDAC alerts that name it
- AgriScan: photos of a leaf for maize, cassava, tomato, cocoa, pepper or yam; Claude suggests possible problems and how sure it is, always labelled as a guide, not a diagnosis, with "No confident match" when unsure. "Ask an expert" saves the request; no experts are connected yet
- Reports: signed-in shoppers report a product with photos and follow its timeline; moderators approve or reject reports in the admin area; 3 approved reports for the same batch publish a community alert
- Business dashboard: company verification with documents, claiming products registered to the company in the Greenbook, reference photos, a reports inbox (reporters stay anonymous), confirming a counterfeit batch, monitoring, analytics, team invitations, API keys, a read-only `/api/v1` and signed webhooks. Billing shows the plans; payments aren't switched on
- Admin area: verify companies, moderate reports, read contact messages and expert requests
- Public alerts pages, history and notifications
- Public website and landing page
- On the live site, no companies, reports or reference photos exist yet. Not connected yet: payments, AgriScan experts, email notifications and languages other than English
- Supabase schema and migrations with Row Level Security
- Deployed on Vercel

## AI tools used

| Tool | What for |
|---|---|
| Claude (claude.ai) with the Figma connector | Product strategy and the full UI design in Figma, made **before** the sprint |
| Claude Code (in VS Code) | Writing and reviewing the application code, database schema, scripts, tests and this README **during** the sprint |
| Anthropic API (`claude-opus-5-5`, image input) | At runtime, returning structured JSON: reading evidence from packaging photos (it never decides the outcome), reading the NAFDAC number, batch and expiry from a medicine pack in MedSight, and suggesting possible leaf problems in AgriScan (labelled as a guide). |

## Team

- **Divine Biose** (solo entry): product, design and build

## Privacy

- Photos for a product check are sent to the server for that check and aren't stored. TrueCheck stores the outcome, the evidence text and the batch code so a result can be shared, and, for signed-in people who keep a history, who ran it.
- Report photos are stored privately and shown only to the reporter, moderators and, once a report is approved, the verified manufacturer (without the reporter's identity), through links that last 10 minutes.
- Leaf photos from AgriScan are kept only for signed-in people. Company verification documents are stored privately for moderators.
- People can download their data or delete their account in Settings.

## What's next

- NAFDAC's verification portal (NAPAMS) for food, drinks, water and cosmetics
- MAS scratch-code checks for individual medicine packs
- SON's MANCAP and NIS marks for electronics and other goods
- Official data access through partnerships with NAFDAC, SON and brands
- SMS or USSD checks for basic phones
