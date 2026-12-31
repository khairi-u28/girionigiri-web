# 05 — QA test plan

## Automated today

| Suite | Command | Covers |
|---|---|---|
| Unit | `npm test` | WIB dates, cut-off boundary, phone format, totals |
| Unit, server in UTC | `TZ=UTC npm test` | Same results on a cloud server |
| Database | see below | `create_order` rules, unique amounts, expiry, stock, anon access |

Database tests need a **throwaway** PostgreSQL 17 or newer. Never point them at Supabase: `baseline.sql` creates tables and roles.

```bash
psql -v ON_ERROR_STOP=1 -f supabase/tests/baseline.sql
psql -v ON_ERROR_STOP=1 -f supabase/migrations/0001_hardening.sql
psql -v ON_ERROR_STOP=1 -f supabase/tests/hardening.test.sql
```

## Checked by hand on 2026-12-30

| Check | Result |
|---|---|
| 20 simultaneous `create_order` calls of 5 pcs, quota 50 | 10 accepted, 10 `QUOTA_FULL`, exactly 50 pcs |
| Empty cart | Message shown |
| Double tap on submit, guest form and POS | One order each |
| POS sale → receipt → tracking page | Same real order number on all three |
| QRIS order → tracking → "Tandai Lunas" → "Mulai Masak" | Works at 375 px |
| Direct order call: same day, past date, over quota | All refused |
| Admin action with no session or a forged `admin_role` cookie | Refused, data unchanged |
| Operator calls the owner-only delete | Refused, data unchanged |
| Logout | Session gone |
| Six wrong passwords | Blocked for 15 minutes |
| PWA install and offline page | Works in Chrome |

These used an in-memory stand-in for Supabase. **Repeat them on staging**, above all the dashboard's `.or()` order filter, which the stand-in ignored.

## To automate (Playwright, against staging)

1. Guest QRIS order, claim, admin confirms, tracker shows "Lunas".
2. Guest cash order.
3. Store closed, and quota full.
4. Admin actions refused without a session, and for the wrong role.
5. POS sale prints the real order number.
6. Unpaid order expires and frees its quota (after P1-3).

## Before each release, on a real phone

- Order on Android Chrome and iPhone Safari.
- Pay a small real QRIS amount and match it in the merchant app.
- Print a receipt on the actual thermal printer.
- Use the admin around 03:00–05:30 WIB, or at least check that dates are right in that window.
- Run axe on `/guest/order` and `/admin/dashboard`: no serious issues.
