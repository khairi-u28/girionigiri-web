# 02 — Payment strategy

## Recommendation

**Stay without a payment gateway.** Use your merchant QRIS with an exact, unique amount, and let the admin confirm with one tap. For a micro merchant, QRIS costs 0% up to Rp500.000 per transaction, so a gateway at about 0.7% would add cost and onboarding to save a few minutes a day.

## Available now

1. The customer picks QRIS and sees the QR with the exact total.
2. They pay and tap "Kirim Bukti Bayar ke Penjual", which opens WhatsApp to the shop with the order summary.
3. The admin checks the money arrived in the merchant app, then taps **Tandai Lunas**.

Weak spot: two customers who both owe Rp24.000 look the same in the merchant app.

## Target flow (task P1-3)

1. `create_order` gives each QRIS order a **unique discount of Rp1–99**: Rp24.000 becomes, for example, **Rp23.937**. No two open QRIS orders share an amount.
   It is a discount, not a surcharge, so nobody pays more than the menu price. It costs about Rp50 per order on average.
2. The page shows a **QR with the amount already filled in** (see below), the amount with a copy button, and the deadline.
3. The customer taps **"Saya sudah bayar"** (`claimed`). The order moves to "Perlu dicek" in the admin, which gets a push notification.
4. The admin matches the amount in the merchant app and taps **Tandai Lunas**.
5. Orders still `pending` at the cut-off expire and release their quota. `claimed` orders never expire automatically.

| `payment_status` | Meaning | Set by |
|---|---|---|
| `pending` | Waiting for payment or cash | system |
| `claimed` | Customer says they paid | customer |
| `paid` | Money seen in the merchant app | admin |
| `expired` | Deadline passed, order cancelled | cron |
| `refunded` | Money returned manually | admin |

**Late payment.** If money arrives for an expired order, the admin contacts the customer, then either reinstates the order if quota allows, or refunds it.

### QR with the amount filled in

A static QRIS is a text payload (EMVCo format). Setting tag `01` to `12`, adding tag `54` with the amount and recalculating the CRC gives a QR that opens in the payer's app with the amount filled in. It needs no gateway and removes typing mistakes, the main weakness of static QRIS.

**Check before relying on it:** this is a widely used technique, not something your QRIS provider promises to support. Ask the provider, then test real Rp1.000-range payments from at least BCA, Mandiri, GoPay, OVO, DANA and ShopeePay. If any fails, show the original static QR and let customers type the amount.

## Other options without a gateway

| Option | Use it when | Watch out for |
|---|---|---|
| Cash on delivery | Colleagues you see every day | No-shows. Limit to office delivery. |
| Weekly tab for regulars | A trusted group; one payment on Friday | Bad debt. Cap it, for example Rp150.000 per person. |
| Prepaid balance | Rarely | You hold customers' money. Avoid. |
| Screenshot only | Never on its own | Screenshots are easily faked. Always check the merchant app. |

## When a gateway becomes worth it

Any one of these: more than about 80 QRIS orders a day, checking payments takes over 20 minutes a day, customers outside your circle, or a payment dispute most weeks.

You would then need: a gateway account with KYC (KTP, NPWP, bank account; some ask for NIB), a webhook endpoint with signature checks, and idempotent payment updates. Midtrans and Duitku list QRIS at 0.7%. Reports on Xendit differ about an extra fixed fee, so ask for a written quote. Whether the micro 0% rate applies through a gateway depends on the provider.

## Paid services

Prices change; confirm before buying.

| Service | Needed? | Why |
|---|---|---|
| Hosting that allows commercial use | **Yes** | Vercel's free Hobby plan is for non-commercial use only. Use Vercel Pro (about US$20 a month) or a host whose free tier allows business use. |
| Supabase Pro (about US$25 a month) | **Strongly advised** | Free projects pause when quiet, and yours already has. Pro includes daily backups. Cheaper start: stay on Free, with a daily scheduled request and a weekly `pg_dump`. |
| Domain | Advised | Trust, and a stable address for the installed admin app. |
| Error monitoring (Sentry free tier) | Yes, free | Find failures before customers report them. |
| Web push | Yes, free | New-order alerts without WhatsApp fees. |
| WhatsApp Business API | Not now | `wa.me` links are free. Avoid unofficial gateways; numbers get banned. |
| Payment gateway | Not now | See above. |

## Decisions for the owner

| Question | Default if undecided |
|---|---|
| Unique discount Rp1–99 on QRIS orders? | Yes |
| Payment deadline | Store cut-off on the day before delivery, at least 2 hours after ordering |
| Cash for deliveries outside the office? | No, QRIS only |
| Weekly tab? | Not at launch |

## Sources

Checked 2026-12-30.

- MDR 0% for micro merchants up to Rp500.000, and no passing MDR to customers: [Bank Indonesia](https://www.bi.go.id/id/publikasi/ruang-media/cerita-bi/Pages/mdr-QRIS.aspx), [BCA notice](https://www.bca.co.id/id/informasi/news-and-features/2026/09/01/18/50/informasi-penyesuaian-merchant-discount-rate-mdr-transaksi-qris)
- Gateway QRIS fees: [Midtrans](https://docs.midtrans.com/docs/what-is-the-applicable-transaction-fee-for-qris), [Duitku](https://duitku.com/?p=722)
- [Vercel fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines), [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
