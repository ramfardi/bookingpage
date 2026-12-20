# Feature page photos still to make

The marketing feature pages (`/pet-grooming/features/...`) only show photos
that exist in `public/images/pet/features/`. Missing ones are simply left out,
so a page never shows an empty box. Add a photo with the exact name below, as
`.webp`, and it appears on the next deploy.

Save them as PNG in `public/images/pet/features/`, then ask Claude to convert
them to optimized `.webp` (max 1600 px wide) and move the PNG originals to
`C:\Users\ramti\OneDrive\Pictures\simplebookme-features-originals\`.

Tips:
- Phone shots (emails, pay page): Chrome DevTools > device toolbar >
  iPhone 14 Pro > "Capture screenshot" (sharp, high resolution).
- Desktop shots: at least 1600 px wide.
- Hero shots: landscape, about 16:10, like the other heroes.
- Use "+" alias emails (you+client1@gmail.com) to get client and owner
  emails in your own inbox.

## Payments page (`/pet-grooming/features/payments`)

| File | What to show | How to get it on the demo |
|---|---|---|
| `payments-hero` | Overview: an invoice or the pay page next to a booking | Landscape, ~16:10. A desktop window with the invoice works well. |
| `payments-1` | Confirmation email with the **Pay deposit** button | Edit website > Booking & payments: turn on a deposit. Book with a "+" alias, confirm it, screenshot the client's confirmation email. |
| `payments-2` | Invoice with services, travel fee, deposit taken off, taxes | Add taxes in Payments settings. Book a short appointment (Nail Trim) a few minutes ahead with an address, confirm, let it end. Screenshot the invoice email or its review page. |
| `payments-3` | Pay page with tip options, on a phone | Open the invoice's **Pay** link in DevTools phone view (Stripe must be connected). |

## Client history page (`/pet-grooming/features/client-history`)

| File | What to show | How to get it on the demo |
|---|---|---|
| `client-history-hero` | Clients tab: client list with tags (New, Loyal, Top spender) | Landscape, ~16:10. Clients tab with a few clients who have visits. |
| `client-history-1` | One client's profile: pets, vaccines and **visit history** | Open a client with 2+ past visits, scroll so the history list shows. |
| `client-history-2` | **Upcoming appointment** with difficulty square and health badge | Set a pet to Hard with a health note, book that pet again, screenshot it in the Upcoming list. |
| `client-history-3` | Booking request email: **returning client / top spender / Nth visit** | Book again with the email of a client who has a few paid visits; screenshot the owner's request email. (Claude can also render this from the email template.) |

## Reminders page (`/pet-grooming/features/reminders`)

| File | What to show | How to get it |
|---|---|---|
| `reminders-2` | Rebook reminder email with the **Book the next groom** button | Sent weeks after a visit, so hard to trigger. Ask Claude to render it from the real template with the demo's details. |

All of these are already set up in `app/lib/petFeaturePages.ts`; each one
appears automatically once its `.webp` file exists.
