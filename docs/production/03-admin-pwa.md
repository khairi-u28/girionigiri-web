# 03 — Admin PWA

## Done

The admin installs as "Giri Admin". Checked in headless Chrome: no installability errors, service worker active on `/admin/`, offline page shown without a connection.

| File | Role |
|---|---|
| `public/admin.webmanifest` | Name, icons, `start_url: /admin/dashboard`, `scope: /admin/` |
| `public/admin-sw.js` | Offline page only |
| `public/admin-offline.html` | "Tidak ada koneksi" |
| `src/components/admin/PwaRegister.tsx` | Registers the worker |

Rules to keep:

- **Never cache admin pages or data.** A stale payment status is worse than an offline message.
- **Keep the manifest and worker outside `/admin/`.** `proxy.ts` redirects everything under `/admin/` to the login page when there is no session, which would break installation.
- Customers are not offered installation; the manifest is linked only from the admin layout.
- Sessions last 30 days and renew with use.

Install: Android Chrome → menu → "Install app". iPhone Safari → Share → "Add to Home Screen". HTTPS is required outside localhost.

## Next: push notifications (task P2-1)

1. `npm i web-push`, then `npx web-push generate-vapid-keys`. Put the keys in the env vars listed in `.env.example`.
2. `src/lib/push.ts` (`server-only`): `notifyAdmins({ title, body, url })` sends to every row in `push_subscriptions` and deletes rows that return 404 or 410.
3. `src/app/admin/push-actions.ts`: save and remove a subscription. Start both with `requireRole()`.
4. An "Aktifkan notifikasi" button on the dashboard. Ask for permission only from that tap. On iPhone, show the install steps first, because push works only in the installed app (iOS 16.4+).
5. In `admin-sw.js`: a `push` handler that shows the notification, and `notificationclick` that focuses or opens the dashboard.
6. Call `notifyAdmins` inside `after()` from `next/server`, following a successful order and a `claimed` payment. A push failure must never fail an order.
7. Logout removes that device's subscription.

Keep names, phone numbers and addresses out of the notification text; it shows on lock screens. Use "Pesanan baru: 3 item, Rp34.000".

**Done when:** a new order alerts an Android phone and an installed iPhone app within about 10 seconds, and tapping it opens the dashboard.

## Then: phone layout (task P2-2)

- Done: bottom tab bar with Pesanan, Dapur, Kasir, Lainnya, one screen per tab.
- Done: tap targets of at least 44 px, and `env(safe-area-inset-bottom)` padding under the tab bar.
