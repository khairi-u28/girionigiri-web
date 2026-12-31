# 07 — Design: audit, direction and plan

Reviewed 2026-12-30 on the running app at 390×844 and 1280×800, with stand-in data. The direction is clickable: open [`design/prototype.html`](design/prototype.html) in a browser, on a phone-sized window and on a wide one.

**Verdict.** Keep the brutalism. It feels uncomfortable because everything is loud at once, so nothing leads. The fix is mostly removal, plus one change to the flow: people should order from the menu, not read a menu and then fill in a form that repeats it.

## 1. Audit

### What was measured

| Finding | Measured | Why it matters |
|---|---|---|
| Almost everything shouts | 68–70% of text elements on Home and Order are capitals; weights 800–900 dominate | No hierarchy. Capitals are slower to read. |
| Too many sizes | 10 font sizes on Home, 8 on Order | Neighbouring sizes look like mistakes |
| Boxes in boxes | 25 bordered elements on Order, 31 on the dashboard, 2 px and 4 px mixed | Borders stop meaning anything and use up phone width |
| Small touch targets | 10 controls under 44 px on Order, 13 on the admin Menu screen. Quantity buttons are 40×36, spice options about 28 high | Mis-taps on the most used control |
| The total bar covers the menu | On a phone it takes about a fifth of the screen, even at Rp 0 | Hides what people are choosing |
| Long pages | Home is 4.4 phone screens, Order 2.8 | Ordering starts far from the first screen |
| Weak contrast | Footer text 2.9:1, "Lunas" 3.2:1, empty cart text 2.6:1 (minimum 4.5:1) | Unreadable in sunlight |

### What was seen

1. **Red means four things:** main button, price, selected option and error. On the order form, the selected delivery option looks like a button, and prices look like warnings.
2. **Shadows are on everything,** including labels and photos, so they do not show what can be pressed.
3. **Decoration competes with content:** tilted labels and photos, giant kanji, text shadow, dashed lines, emoji as icons.
4. **Admin has the same navigation twice** on desktop, in the header and the sidebar. Every inactive item is yellow, so the active one does not stand out.
5. **The phone layout is the desktop one stacked.** Nothing is designed for a thumb.
6. **Some statements are not true:** Home says "PO ditutup jam 20:00" while the setting is 21:00. The "PO BUKA" badge is fixed text, shown even when the shop is closed, and disappears on phones. "Best Seller" labels are handed out by position in the list.
7. **No loading states** anywhere: screens are blank, then complete.

## 2. The flow

### Customer: today

Home (menu, cannot order) → "PO Sini" → the same menu again as a form → delivery → payment → success page → tracking page.

| Problem | Change |
|---|---|
| The menu is shown twice and only the second one works | **The menu is the order form.** "Tambah" on each item, from the first screen. |
| One quantity control is shared by "Tidak Pedas" and "Pedas". Switching shows 0, as if the first choice was lost, though it is still counted. | Two rows, each with its own quantity |
| Tongkol starts on "Pedas" while the others start on "Tidak Pedas" | Always start on "Biasa" |
| A date picker for what is nearly always "tomorrow" | Three day buttons, tomorrow selected |
| "Nama Pemesan", then "Nama & Divisi" asks for the name again | Name once; the other field is only division or desk |
| The deadline is small print under the date field | A countdown on the first screen. It is what the name Giri-giri means: just in time. |
| "Selesaikan PO" is active on an empty cart | The bar appears with the first item |
| After ordering: receipt, instructions and WhatsApp compete | One payment screen: exact amount, copy button, QR, "Saya sudah bayar" |
| The first button on the tracking page prints a receipt, which is a staff task | First the current status in words, then the order, then "Pesan ini lagi" |

**New flow: Menu → Cek dan kirim → Bayar → Status.** Regular customers skip typing: name, number and desk are remembered on their device, with a clear "Bukan kamu? Hapus" option.

**Opinion on asking for a login or a separate cart page:** do neither. Both add steps for a Rp 12.000 order between colleagues.

### Introduction first, form later

Added 2026-12-30 after looking at lokalizza.id. Its named, step-by-step ordering is worth keeping; asking for a date before showing any food is not.

1. **Meet.** First screen: logo, one sentence saying what this is, one image, and "Diantar besok pagi" with "Ubah". Nothing to fill in. At least one product is visible under it.
2. **Choose.** The steps `Pilih menu`, `Isi data`, `Bayar` appear only when the first item is added.
3. **Order.** Steps always show their names. Finished steps can be tapped to go back without losing input. After the order is sent, steps 1 and 2 are locked. For cash, step 3 reads `Selesai`.
4. **Wait.** The status page replaces the steps with Masuk, Dibayar, Dimasak, Diantar, and brings the brand back.

Returning customers get a shorter first screen: one line and the menu. Day buttons show what is left ("Sisa 6", "Penuh"), which needs the daily quota per date.

### Admin

The dashboard stacks three jobs that happen at different times. Split them by moment:

| Tab | When | Main thing on screen |
|---|---|---|
| Pesanan | Evening | Orders waiting for a payment check, with the exact amount to look for |
| Dapur | 03:00–05:30 | Large totals per item and variant, readable from a distance, with checkboxes |
| Kasir | Direct sales | Photo tiles; the payment button finishes the sale |
| Lainnya | Rarely | Menu, settings, recap, stock |

Each order has **one** main button, named after what happened: "Uang sudah masuk", "Mulai masak", "Sudah diantar". Actions happen at once and offer "Urungkan" for 5 seconds, instead of asking "are you sure?" every time.

## 3. Direction: rice and nori

**Decided 2026-12-30: "Nyaris telat", the red brutalist comic.** Both styles are shown in [`design/konsep.html`](design/konsep.html). The brand rules are in [`08-brand-guideline-prompt.md`](08-brand-guideline-prompt.md). The logo and mascot are decided: Mepep and the Giri Stamp. The clickable customer flow in this style is [`design/app.html`](design/app.html). The files in [`design/logo`](design/logo) are early sketches. Do not put them in the app as final. Round 1 of that prompt is in [`design/babak-1.html`](design/babak-1.html): six mascots, eight logos. The owner then brought a ChatGPT version with the mascot Mepep and the Giri Stamp, which replaces them: see [`09-brand-identity.md`](09-brand-identity.md). The flow in section 2 is unchanged.

| | Pagi tenang (not chosen) | Nyaris telat (chosen) |
|---|---|---|
| Idea | Japanese earth tones, minimal | Brutalist comic, red |
| Logo | Two mountains, two onigiri ("giri" is mountain in Old Javanese) | An onigiri running late, gritting its teeth |
| Colours | `#74492E` `#56633A` `#D9C08A` `#E6DCC7` `#F6F0E3` `#2F2720` | `#D4200F` `#000000` `#FFFFFF` `#FFD23F` |
| Type | Zen Maru Gothic | Dela Gothic One, Zen Kaku Gothic New, Reggae One for sound effects |
| Shape | Round corners, no lines or shadows | 3 px lines, hard shadows, halftone, speed lines |
| Depends on | Good, consistent real photos | One consistent mascot |

The rest of this section, including its tokens and motifs, describes the earlier rice-and-nori version. Where it differs, `08-brand-guideline-prompt.md` wins. `prototype.html` still shows the earlier style; it is the only prototype of the admin screens.

An onigiri is white rice held by one black strip. The interface works the same way.

1. **White holds content. Black holds what you chose.** Adding an item wraps its card in a black band with the quantities. The cart bar, selected options and admin tabs use the same black. This is the one expressive idea; everything else stays quiet.
2. **A shadow means "press me".** Buttons and tappable tiles only.
3. **One border level.** A bordered card has no bordered boxes inside, except controls.
4. **One main action per screen:** red on white, yellow on black.
5. **Sentence case.** Size and typeface make the hierarchy, not capitals.
6. **Straight edges.** Nothing is tilted.

### Is it still brutalism?

Yes. Brutalism here comes from structure: thick lines, hard shadows, flat colour, straight edges, very large type. Bright primaries are one flavour of it, not the rule. The muted palette keeps the same light-dark contrast, so the blocks stay just as hard. It would stop being brutalist with gradients, soft shadows, rounded corners, transparent or aged textures, or thin lines. None of those are allowed.

### Motifs

Each pattern has one job, so it tells people where they are instead of filling space.

| Motif | Traditional sense | Job here | Where |
|---|---|---|---|
| Seigaiha, waves | Calm, good fortune that continues | The shop itself | Hero, bottom edge of the menu, current status, admin splash |
| Karakusa, vines | The classic furoshiki wrapping cloth | Your parcel | Top edge of the cart, order summary and status receipt |
| Shippou, linked circles | Harmony, good relations | Money | Top edge of the payment panel |

Rules:
- Flat, one colour, one tone away from the background. The tone moves away from the text colour, so contrast goes up, never down.
- Only seigaiha may sit behind text, and only behind a title and one short line. Karakusa and shippou are 28–30 px strips without text.
- At most two motifs on a screen. None on buttons, form fields, photos, or the working screens Pesanan, Dapur and Kasir.
- Decorative only: hidden from screen readers, never animated.
- The tiles are drawn for this project, in [`design/patterns`](design/patterns). In the app, use them as CSS masks so they follow the colour tokens.

### Tokens

| Token | Value | Use |
|---|---|---|
| `ink` | `#1B211A` nori | Text, lines, selected |
| `rice` | `#FDFCF8` rice | Content surfaces |
| `table` | `#F6E7C1` kinako, roasted soybean flour | Page background |
| `red` | `#922B1C` bengara, iron-oxide red | Main action on white, errors, brand |
| `yellow` | `#E2AE3F` karashi, mustard | Time and attention; main action on black |
| `leaf` | `#3F5E2F` matcha | Paid, done |
| `cook` | `#9CC2B4` celadon | Status "Dimasak" only |
| `mute` | `#4F564B` | Secondary text |

Measured contrast: body text 13.4:1, secondary text 6.2:1 or better, white on red 7.9:1, text on yellow 8.1:1. The owner found the earlier grey green page (`#DCDFD3`) too gloomy. Kinako is warm and clearly yellower than off-white, so white cards still stand out. Alternatives in the prototype's "Latar" menu: wasabi `#E6EFCB`, ume `#F8E0D6`, rice `#F6F5EF`. The first, brighter palette (`#A90402`, `#FFDE59`, `#E9EBEC`) can be compared with the "Lihat warna asli" button in the prototype.

**Type.** Dela Gothic One for screen titles, item names and amounts: a heavy Japanese poster face that also draws ギリ, so the brand mark and headings finally match. Zen Kaku Gothic New (500/700/900) for the rest. Both are free. Load them with `next/font`; Inter is currently requested twice.

| Role | Phone | Desktop |
|---|---|---|
| Hero | 34 | 64 |
| Screen title | 28 | 36 |
| Section title, amounts | 22 | 24 |
| Body, inputs | 16 | 16 |
| Descriptions, hints | 14 | 14 |
| Tags, tab labels | 13 | 13 |

Do not go below 13, and keep inputs at 16 or iPhones zoom in on focus. Phones become more compact through layout, not through tiny text.

**Space:** 4, 8, 12, 16, 24, 32, 48. **Line:** 2 px. **Shadow:** 3 px on phones, 4 px on desktop. **Radius:** 0. **Touch:** at least 44 px, main buttons 48–60 px.

### Phone and desktop are different layouts

| | Phone | Desktop |
|---|---|---|
| Menu item | Row: photo left, text right. Three items visible under the hero | Three columns of photo cards |
| Cart | Black bar at the bottom, only when there are items | Panel beside the menu |
| Checkout | Full-width bands, no side borders | One 560 px column |
| Admin navigation | Four tabs at the bottom | Black sidebar |

## 4. Motion and waiting

| Moment | Behaviour | Time |
|---|---|---|
| Press a button | Moves into its shadow | 90 ms |
| Add an item | The nori band opens from the photo edge | 320 ms |
| Change a quantity | The new number rolls in | 180 ms |
| First item | Cart bar slides up | 320 ms |
| Send the order | Button stays pressed, reads "Mengirim pesanan", ignores more taps | Until the server answers |
| Copy the amount | Button reads "Tersalin" | 1.6 s |
| Finish an admin task | Card slides away, "Urungkan" appears | 180 ms, 5 s |
| Loading | Grey blocks in the real layout, blinking in two steps rather than shimmering | Only if loading takes over 200 ms |

With "reduce motion" on, all of this happens instantly.

**Splash screen: only in the installed admin app,** once per opening, under a second, drawn over a page that is already loading. Not on the customer site: people arrive from a WhatsApp link, and a splash only delays the menu.

## 5. Photos

Six products and the hero now have photos in `public/images/menu`, from Unsplash, stored in the project so links cannot break. Sources are in `CREDITS.md` there. An uploaded `image_url` always wins.

They are stand-ins: the shapes and plating are not yours, and "Kol Wortel Mayo" shows a plain vegetable onigiri. **Replace them before promoting the shop outside your circle,** so customers get what they see. By a window, in the morning, same table, same angle (task P1-7).

## 6. Build plan

Rules from `04-implementation-plan.md` apply. Each task ends with a check at 320, 390 and 1280 px. Keep server actions, validation and `requireRole()` as they are; this is a change to the interface.

**Status, 31 December 2026.** Built: D0–D6 and the skeletons and error page of D7. Not started: the admin splash and D8 on real devices. Differences from the table: the cart is a small store in `src/lib/cart.ts` instead of a provider, base styles are classes in `src/app/brand.css`, and the unused `src/components/ui` was removed. The running text (`marquee_text`) is no longer shown or editable; its column stays. Pesanan has five stages instead of three filters: Cek bayar, Masak, Antar, Tagih (delivered, cash not received yet) and Selesai. The sales recap in Lainnya is not built.

| ID | Task | Files | Done when |
|---|---|---|---|
| D0 | Correct untrue text: cut-off from settings, real open/closed badge on all sizes, no invented "Best Seller", contrast | `MenuGrid`, `GuestHeader`, `GuestFooter` | Closing the shop in Settings changes Home |
| D1 | Tokens, fonts and the three motif tiles. Remove unused shadcn colours, the Google Fonts `@import`s and the dark theme | `globals.css`, `layout.tsx` | One source for each value; fonts load from our domain |
| D2 | Base components: `Button`, `Field`, `ChoiceGroup`, `Stepper`, `Tag`, `Card`, `Toast`, `Skeleton` | `src/components/ui` | Every state from the prototype's design system page exists |
| D3 | Menu as order form: cart state shared across pages and kept in `sessionStorage`, countdown, cart bar and panel | `guest/page.tsx`, new `CartProvider` | First item added from the first phone screen |
| D4 | Checkout: day buttons, remembered details, errors that focus the first problem | `OrderForm` | Repeat order in under 20 seconds |
| D5 | Payment and status screens | `PaymentInstructions`, `OrderTracker` | "Saya sudah bayar" and unique amounts need P1-3; until then keep the WhatsApp proof button |
| D6 | Admin tabs: Pesanan, Dapur, Kasir, Lainnya | `admin/*`, `AdminHeader`, `AdminSidebar` | Each job fits one screen; undo works |
| D7 | `loading.tsx` skeletons, `error.tsx`, admin splash | `app/**` | No layout jump when content arrives. Covers P1-4. |
| D8 | Check: axe, keyboard only, 200% zoom, reduced motion, real Android and iPhone, five colleagues | — | No serious issues; 4 of 5 order without help |

Order: D0 → D1 → D2, then D3–D5 (customer), then D6, then D7–D8. D0 can ship today.

**Watch out for**
- "Urungkan" must be a real reverse action on the server. Today status only moves forward, one step at a time, so D6 needs a one-step-back action limited to the last few minutes.
- "Kol Wortel Mayo" and drinks: confirm which items really have a spicy version. Today every onigiri offers it.
- Deliveries on weekends and holidays: the day buttons should skip days you do not deliver. There is no setting for this yet.
- The receipt print styles in `globals.css` must survive D1.

## 7. Decisions for the owner

| Question | Default |
|---|---|
| Which style? | Decided: "Nyaris telat" |
| Keep the headline "Ganjel perut tanpa ribet"? | Yes |
| Which items can be spicy? | The three onigiri |
| Which days do you deliver? | Every day |
