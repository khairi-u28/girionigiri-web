# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Giri-giri Onigiri is a pre-order and POS web app for a small Jakarta onigiri business: Next.js 16 (App Router), React 19, Tailwind v4, Zod 4, Supabase, Indonesian UI, no payment gateway.

## Commands

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test                                              # node:test, files named src/**/*.test.ts
node --test --test-name-pattern="cut-off" src/lib/utils.test.ts   # a single test
```

SQL tests for the migration run on a throwaway Postgres; see `docs/production/05-qa-test-plan.md`.

Environment variables are listed in `.env.example`. `NEXT_PUBLIC_*` values are baked in at build time.

## Architecture

- **Two areas.** `src/app/guest` is the public storefront. `src/app/admin` is the back office for two roles: `owner` (everything) and `operator` (everything except menu, settings, stock and recipes).
- **Data access.** Server components and colocated `*-actions.ts` server actions call `supabaseAdmin` (`src/lib/supabase-admin.ts`), which uses the service-role key and bypasses RLS. The browser never talks to Supabase; live screens poll with `useAutoRefresh`.
- **Auth.** `requireRole()` (`src/lib/auth.ts`) is the real check and must be the first line of every admin page and server action; use `requireRole(["owner"])` for owner-only ones. `src/proxy.ts` (Next 16's name for middleware) only redirects and renews the signed session cookie. The production cookie has a `__Host-` prefix, so clear it by setting it with `sessionCookieOptions()`, not `.delete()`.
- **Orders.** `submitOrder` re-prices from the database and enforces store status, cut-off and quota. It is not atomic yet; the tested replacement is the `create_order` SQL function, which the app does not call until the migration is applied.
- **Storefront.** `/guest` is the menu and the order form in one. The cart (`src/lib/cart.ts`) lives in `sessionStorage` under `menuId:variant`; `src/lib/storefront.ts` loads settings, menu and remaining quota per day. After sending: `/guest/order-history/[uuid]/bayar` for QRIS, `/guest/order-history/[uuid]` for the status.
- **Statuses.** `order_status`: `received → processing → delivered`, one step at a time. `payment_status`: `pending | paid`, set by the admin. The migration allows more values that the code does not know yet.
- **Admin screens.** Four tabs (`AdminNav`): `/admin/dashboard` is Pesanan, `/admin/kitchen` is Dapur, `/admin/pos` is Kasir, `/admin/more` links to the owner-only pages. `stageOf()` in `src/lib/orders.ts` decides which task an order waits for. Actions run at once and offer "Urungkan" instead of a confirmation, so every new one needs a reverse. A Kasir sale is stored as paid and delivered.
- **Admin PWA.** `public/admin.webmanifest` and `public/admin-sw.js` sit outside `/admin/` on purpose, because the proxy would redirect them to login. The worker serves only an offline page; never cache admin data.

## Gotchas

- **Dates are `"yyyy-MM-dd"` strings in WIB.** Use `todayWIB()` and `getMinDeliveryDate()`. `toISOString()` gives yesterday's date from 00:00 to 07:00 WIB, when the kitchen is working.
- **Tailwind v4 has no config file.** Tokens (`giri-*`, `shadow-brutal*`) are in `src/app/globals.css`, the component classes (`.btn`, `.card`, `.input`…) in `src/app/brand.css`, which is loaded into the components layer. Unlayered CSS there overrides utilities; a `* { padding: 0 }` once removed all spacing site-wide.
- Postgres `TIME` comes back as `21:00:00`, while the settings form expects `21:00`.
- Fonts in `src/app/fonts` are Latin subsets, and the Japanese one holds only the sound effects in use; see the README there before adding characters.
- Open the dev server on `localhost`, not `127.0.0.1`: Next 16 blocks dev scripts on other hosts and the page stays static.
- Variants (pedas / tidak pedas) are part of `order_items.menu_name`. Delivery addresses are stored in `orders.notes`.
- Images must come from the project's Supabase storage or Unsplash. `next.config.ts` and `src/lib/validations.ts` must agree on this.

## Docs

- `docs/production/` is current: assessment, payment strategy and the task plan (`04-implementation-plan.md`).
- `docs/production/09-brand-identity.md` has the brand rules (mascot Mepep, colours, type, wording). `07-design.md` is the redesign plan: the customer and admin screens are built; the admin splash (D7) and real-device checks (D8) are not done.
- `AGENTS.md`, `docs/specs/` and `github/copilot-instructions.md` are the original build specs. Their Next 16, Tailwind 4 and Zod 4 notes still apply. Their design system, schema, routes, statuses, auth and Realtime sections do not match the code; trust the code.
