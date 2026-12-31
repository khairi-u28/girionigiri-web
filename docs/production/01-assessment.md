# 01 — Assessment

Last reviewed 2026-12-30, on commit `3d0e557` plus the uncommitted hardening work. This replaces the first review, which was a code read only and missed bugs that only show when the app runs.

**How it was checked:** full read of the order, admin and auth code; production build driven in a browser against an in-memory backend stub; migration run on a local PostgreSQL 18; PWA checked in headless Chrome. **Not checked:** the live Supabase project (it is paused), real QRIS payments, real phones, accessibility tooling.

**Verdict:** the core order flow and daily admin work are now usable. It is not ready for the public until Gate 1 in `04-implementation-plan.md` is met. What blocks it is mostly infrastructure: database restore, RLS, backups, hosting.

## Open findings

| ID | Sev | Finding | Task |
|---|---|---|---|
| O1 | Critical | The Supabase project `girionigiri-web` is **paused**, so the site has no database. Free projects pause after about 7 days of low activity. | P0-1 |
| O2 | Critical | Live RLS state is unknown. If it is off, or follows `docs/specs/03-database.md`, anyone with the public anon key can read every customer's name, phone and address. | P0-3 |
| O3 | High | Order creation is not atomic. Two simultaneous orders can exceed the quota. `create_order` fixes this and is tested, but the app does not call it yet. | P1-1 |
| O4 | High | Unpaid QRIS orders never expire and hold quota. There is no cancel action. | P1-3 |
| O5 | High | No rate limit or bot protection on ordering. One script can fill the quota. The login limiter is in memory, per server instance. | P1-2 |
| O6 | High | No backups and no error monitoring. | P0-1, P1-5 |
| O7 | Medium | Stock and recipes are data entry only. Nothing decrements stock. | P2-3 |
| O8 | Medium | No privacy notice or retention period for personal data (UU PDP). | P1-6 |
| O9 | Medium | No `error.tsx` or `loading.tsx`. A database failure on `/guest/order` shows as "Toko Sedang Tutup", which hides outages. | P1-4 |
| O10 | Medium | No daily sales and cash recap. | P2-2 |
| O11 | Medium | An address goes into `notes`, so a customer cannot give both an address and a note. | P1-1 |
| O12 | Low | CSP is report-only. | P1-5 |
| O13 | Low | No real product photos. Stock photos stand in for now. | P1-7 |

## Fixed in the working tree

| Area | Problem | Fix |
|---|---|---|
| UI | `* { margin:0; padding:0 }` in `globals.css` overrode **every** Tailwind v4 spacing utility, so the whole site had no padding | Removed |
| Payment | Customers were told to send proof by WhatsApp, but the button messaged **their own number** | Goes to `NEXT_PUBLIC_WHATSAPP_NUMBER` |
| Payment | Admin could not mark an online order paid | "Tandai Lunas", reversible |
| Payment | QRIS was offered with no QR configured; the amount was not shown next to the QR | Hidden until configured; amount shown |
| Orders | Submitting with an empty cart or no date did nothing, with no message | Errors are shown; date defaults to the earliest allowed |
| Orders | The date picker allowed same-day delivery (UTC conversion) | Date computed on the server in WIB, as a string |
| Orders | Cut-off and "tutup" were enforced only in the UI | Enforced in `submitOrder` |
| Orders | `/guest` and `/guest/order` were prerendered, freezing store status and cut-off at build time | Rendered per request |
| Admin | The order list hid items, date, address, contact and payment, was capped at 30, and dropped unfinished orders the next day | Work cards showing all of it; unfinished or unpaid orders stay |
| Admin | POS printed a made-up order number; double taps created two orders | Real order returned; both submit forms lock on the first tap |
| Admin | Between 00:00 and 07:00 WIB the dashboard and POS used yesterday's date | `todayWIB()` |
| Admin | Settings could not be saved when the cut-off came back as `21:00:00` | Trimmed to `HH:MM` |
| Security | `admin_role=owner` cookie could be forged; admin actions had no auth check | Signed session and `requireRole()` |
| Security | Logout did not log out in production (a bug in the first hardening pass) | Cookie cleared with matching attributes |
| Content | 3 of 7 stock photos were 404; others showed a sandwich and dim sum as onigiri | Matching photos stored in the project |

## By discipline

- **IT and business consultant.** At 25–50 pcs a day, the scarce resource is the operator's attention, not software. Priorities are correct money tracking, no lost orders, no no-shows. Everything else can wait.
- **Software engineer.** The structure is sound and small. The biggest risk is multi-step writes from the app, so move them into the tested SQL functions. Do not add an ORM, API layer or state library.
- **UI and web designer.** The brand style is distinctive and works on the storefront. In the admin, thick borders inside thick borders cost space on a phone; use one border level per card.
- **UX researcher.** Test with five colleagues: do they enter the exact QRIS amount, do they find the tracking page again, and would they reorder with one tap?
- **UX writer.** One term per concept: "pesanan", "Lunas / Belum dibayar", "Diterima / Dimasak / Dikirim". Errors say what happened and what to do next.
- **AI engineer.** Nothing AI is needed for launch. The first useful step is a prep forecast from past orders, in plain SQL. Do not use AI to verify payment screenshots; they are easy to fake.
- **Security.** Remaining exposure is O2 and O5. Two shared passwords are acceptable for two people; change them when someone leaves.
- **QA.** Unit tests cover dates, phone and totals. SQL tests cover rules, quota and RLS. There are no automated end-to-end tests yet (`05-qa-test-plan.md`).
