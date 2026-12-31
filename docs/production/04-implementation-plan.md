# 04 — Implementation plan

Written so any developer or AI model can pick up one task at a time.

## Rules

- Read `CLAUDE.md` first. For Next 16 questions, read `node_modules/next/dist/docs/`.
- One task per commit, titled `<ID>: <title>`. Run `npm run typecheck && npm run lint && npm test && npm run build` before committing.
- Then open the changed screen in a browser at 375 px. Several bugs in this project passed every static check.
- Every admin page and server action starts with `requireRole()`.
- Dates are `"yyyy-MM-dd"` strings in WIB. Use `todayWIB()` and `getMinDeliveryDate()`, never `toISOString()`.
- Never trust a price, total, status or role from the browser.
- No new dependency unless the task names it. Customer-facing text is Indonesian.
- Never run SQL on the live project without the owner's approval and a backup.

## Status

| Task | State |
|---|---|
| P0-2 Auth, P0-4 headers and images, PWA install, order-flow and admin fixes | Done, uncommitted |
| `0001_hardening.sql` | Written, tested locally, **not applied** |
| Everything below | Open |

---

## Phase 0 — Safe to expose

### P0-1 · Restore the database (owner, then engineer)
1. Owner: restore `girionigiri-web` in the Supabase dashboard. If it can no longer be restored, download the backup and create a new project in Singapore (`ap-southeast-1`), closer to Jakarta than the current Tokyo region.
2. Take a backup straight away: `npx supabase db dump --linked --data-only -f backup.sql`. Keep it out of git; it holds customer data.
3. Record the live schema: `npx supabase db dump --linked -f supabase/migrations/0000_baseline.sql`.
4. Compare it with `supabase/tests/baseline.sql`, which was rebuilt from the code. Fix any name or type that differs in `0001_hardening.sql`, then rerun its tests.
5. Choose between Supabase Pro, or Free plus a daily keep-alive request and a weekly dump.

**Done when:** the app loads real data locally and the baseline is committed.

### P0-3 · Apply the migration
1. Deploy the current code with `SUPABASE_SERVICE_ROLE_KEY` set **first**. The old code uses the anon key and stops working once RLS is on.
2. Apply `0001_hardening.sql` to a staging project or branch. Run through one order, then apply it to production.
3. With only the anon key, `GET /rest/v1/orders?select=*` must return `[]`, and an insert must fail.

**Done when:** step 3 passes on production.

### Gate 1 — before sharing the link
- [ ] P0-1 and P0-3 done, all work committed
- [ ] `SESSION_SECRET`, both passwords and the service-role key are set in hosting, long and random
- [ ] `NEXT_PUBLIC_WHATSAPP_NUMBER` and `NEXT_PUBLIC_BASE_URL` are correct (they are baked in at build time)
- [ ] The hosting plan allows commercial use
- [ ] One real QRIS order and one cash order completed on a phone

---

## Phase 1 — Reliable with real orders

### P1-1 · Use `create_order`
- `src/app/guest/order/actions.ts`: keep Zod parsing and `normalizePhone`, replace the reads and inserts with `supabaseAdmin.rpc("create_order", …)`, then load the order by the returned id.
- Map error codes to messages: `STORE_CLOSED`, `DATE_TOO_EARLY`, `DATE_TOO_FAR`, `QUOTA_FULL`, `EMPTY`, `BAD_ITEM`, `BAD_QUANTITY`. Show a generic message for anything else and log it.
- Add a `delivery_address` column, field and function parameter, so `notes` is only for notes (O11).
- Move the POS insert into a similar SQL function, so a failure cannot leave half an order.

**Done when:** `supabase/tests` pass, and ordering works end to end on staging.

### P1-2 · Limit abuse
- Move `src/lib/rate-limit.ts` onto the `rate_limits` table with one atomic upsert function. Limits: login 5 per 15 minutes per IP; orders 5 per hour per IP and per phone.
- Office colleagues may share one public IP. If the order limit blocks real customers, raise the IP limit and keep the phone limit.
- Add a hidden honeypot field to the order form.

**Done when:** the sixth order in an hour from one phone is refused with a clear message.

### P1-3 · Payment states and expiry
- Implement the target flow in `02-payment-strategy.md`: `claimPaid(orderId)` for guests (only `pending` → `claimed`), `cancelOrder(orderId, reason)` for admins, and one `payment_events` row per change.
- Extend `PaymentStatus` and `OrderStatus` in `src/types/index.ts`. TypeScript will then point to every label that needs updating.
- Amount to pay is `total_price - unique_code` everywhere: payment page, tracker, receipt, WhatsApp text, admin card.
- Schedule `expire_unpaid_orders()` every 15 minutes with `pg_cron`; the command is in the migration file.
- Add the amount-filled QR only after the payment-app tests pass.

**Done when:** an unpaid order expires and frees its quota, a claimed one does not, and two equal carts show different amounts.

### P1-4 · Honest error states
- Add `src/app/error.tsx`, `src/app/admin/error.tsx`, and `loading.tsx` for the order page and dashboard.
- `/guest/order`: show "Toko Sedang Tutup" only when settings loaded and `is_open` is false. If the query failed, throw, so the error page appears and the failure is logged.

**Done when:** with a wrong Supabase URL, the page shows an error rather than "tutup".

### P1-5 · CI and monitoring
- `.github/workflows/ci.yml`: `npm ci`, typecheck, lint, test, build, plus the SQL tests against a `postgres:17` service.
- Sentry free tier, with names, phones and addresses removed from events. An uptime check on `/guest/order`.
- Watch CSP reports for a week, then rename the header to `Content-Security-Policy`.

### P1-6 · Privacy
- `/guest/privasi`: what is collected, why, for how long, and how to ask for deletion. Link it from the order form.
- A monthly job clears name, phone, address and notes from orders older than 12 months. Totals stay.

### P1-7 · Real photos
- Photograph each product by a window. Upload to a public Supabase bucket and set the URL in Menu Management. Replace the hero placeholder last.

### Gate 2 — before promoting it beyond colleagues
- [ ] P1-1 to P1-6 done, CI green
- [ ] A backup has been restored once into a scratch project
- [ ] The runbook (P2-4) exists

---

## Phase 2 — Faster daily work

The redesign (tasks D0–D8) is planned in `07-design.md`. D7 covers P1-4, and D6 covers the tab bar in P2-2.

| ID | Task | Done when |
|---|---|---|
| P2-1 | Push notifications (`03-admin-pwa.md`) | A new order alerts the phone |
| P2-2 | Tab bar on phones, and a daily recap: pcs, revenue, paid and unpaid by method | Closing the day takes one screen |
| P2-3 | Call `consume_stock` when cooking starts, with low-stock warnings. **If the owner does not want stock tracking, remove both screens instead.** | Stock falls by the recipe amount, once per order |
| P2-4 | `06-runbook.md`: daily open and close, refunds, password change, database paused, restore from backup | Someone else can run a day from it |
| P2-5 | Remember the customer's details on their device; "Pesan lagi" refills the last cart | A repeat order takes under 20 seconds |

## Phase 3 — Only when needed

- Weekly tab for regulars.
- Prep forecast: average pcs per menu item by weekday, in SQL.
- Payment gateway, when a trigger in `02-payment-strategy.md` is reached. The webhook should call the same function as "Tandai Lunas".
