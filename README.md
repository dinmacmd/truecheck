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
| Verified | Packaging signs match the reference, none differ, and reference packaging exists |
| Suspicious | A sign clearly differs, or the NAFDAC number belongs to another company's product, or several approved reports exist for the batch |
| Unverified | No reference packaging on file to compare with |
| Inconclusive | Mixed signs, too few signs visible, or photos too blurry or dark |

- A valid NAFDAC number or barcode is supporting evidence only. It can never produce "Verified" on its own, because counterfeiters copy real numbers.
- "Confirmed counterfeit" can only come from the manufacturer or NAFDAC, never from the AI.
- If a number isn't in the register snapshot, TrueCheck says "Not in snapshot". It never says "fake".

## Data sources

| Source | How it's used |
|---|---|
| NAFDAC Greenbook | A snapshot of the public register of 9,205 products (drugs, medical devices, vaccines, herbals, veterinary products, disinfectants), taken on 14 Dec 2026. Every result shows "Source: NAFDAC Greenbook, snapshot 14 Dec 2026" and links to the product's Greenbook page. NAFDAC holds the rights to this data, so the snapshot isn't included in this repo. |
| GS1 barcodes | The check digit and country prefix (615 = GS1 Nigeria) are validated in the app. For the owner, the app links to Verified by GS1 and never queries it from the server. |
| Reference packaging | Photos of genuine packs, uploaded by the brand or (for this demo) by me. |

**Coverage today:** the NAFDAC number lookup covers products in the Greenbook. Food, drinks and cosmetics are regulated by NAFDAC too, but they're recorded elsewhere. For those, TrueCheck relies on the packaging comparison and links to NAFDAC's own verification portal.

## How to run it

**Requirements:** Node 20 or later, a Supabase project, and an Anthropic API key.

```bash
npm install
cp .env.example .env.local     # then fill in the keys (see below)
npm run dev                    # http://localhost:3000
npm test                       # unit tests (outcome rules, barcode checks and more)
```

**Environment variables** (in `.env.local`, which is git-ignored):

| Variable | What it is |
|---|---|
| `ANTHROPIC_API_KEY` | For the photo evidence reader (server only) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key (server only) |
| `SUPABASE_DB_URL` | Database connection string, only needed to run migrations |
| `NEXT_PUBLIC_SITE_URL` | The site's public URL, used in email links |

**Set up the database:**

```bash
# run the migrations in supabase/migrations/ (0001, then 0002)
npm run greenbook:import       # load the NAFDAC Greenbook snapshot into Supabase
npm run references:upload      # upload reference packaging photos
npm run admin:grant -- you@example.com   # give an account moderator/admin access
```

All keys are read only on the server. Row Level Security is on for every table.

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
- MedSight (medicines), AgriScan (crop leaf checks) and public alerts pages
- Reporting a product, moderation and alerts
- Sign-in, business pages and admin pages, protected by authentication and Row Level Security
- Public website and landing page
- Supabase schema and migrations with Row Level Security
- Deployed on Vercel

## AI tools used

| Tool | What for |
|---|---|
| Claude (claude.ai) with the Figma connector | Product strategy and the full UI design in Figma, made **before** the sprint |
| Claude Code (in VS Code) | Writing and reviewing the application code, database schema, scripts, tests and this README **during** the sprint |
| Anthropic API (Claude, image input) | At runtime: reading evidence from packaging photos and returning structured JSON. It never decides the outcome. |

## Team

- **Divine Biose** (solo entry): product, design and build

## Privacy

Shoppers' photos are sent to the server for one check and aren't stored. TrueCheck stores the outcome, the evidence text and the batch code so a result can be shared.

## What's next

- NAFDAC's verification portal (NAPAMS) for food, drinks, water and cosmetics
- MAS scratch-code checks for individual medicine packs
- SON's MANCAP and NIS marks for electronics and other goods
- Official data access through partnerships with NAFDAC, SON and brands
- SMS or USSD checks for basic phones
