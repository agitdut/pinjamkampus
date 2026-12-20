# PinjamKampus — borrow, don't buy

A campus lending board for students: find an item someone on campus already
owns, book it on a schedule that **cannot double-book**, hand it over with a
**one-time code**, and build a **trust score from returning on time** — not
from star ratings.

Built for **Cosmo Hacks 2026** (theme: Tech for Student & Community Life),
**College/University division**, by Agit Dut (Indonesia), solo.

## The problem

Students constantly need things once: a tripod for tomorrow's presentation, a
lab coat, a scientific calculator, an HDMI cable. Someone on campus owns each
of these, but the group chat buries the request, there is no schedule, no
proof of handover, and no memory of who returned things late — so owners stop
lending.

## What it does

- **Catalog** — 12 items across campus zones with owner trust scores, borrow
  rules, search/category/zone filters, and availability for a chosen date
  range. Booked items are labelled with the exact booked range.
- **Anti-conflict scheduling** — inclusive date-interval overlap detection.
  A request that clashes is rejected with a message naming the conflicting
  booking; pending requests do not block, confirmed ones do.
- **Item detail** — 14-day availability calendar plus the borrow request form.
- **My Loans timeline** — Requested → Approved → Picked up → Returned, with a
  due-soon/overdue banner and the one-time return code.
- **Owner view** — approve/decline incoming requests, see overdue items with
  borrower names, and confirm returns by code. A clearly labelled *demo owner
  simulation* lets one device play both sides of the flow.
- **One-time handover codes** — 6 unambiguous characters, generated on
  approval (pickup) and on pickup (return). A code works exactly once;
  replays and pickup-code-as-return-code are rejected. Wrong guesses do not
  consume the real code.
- **Trust score** — starts at 80, +2 per on-time return (max +20), −8 per
  late day (max −40 per loan), clamped 0–100. The formula and every
  student's record are shown in the "How trust works" panel.

## Run it

No build step, no dependencies, no network. Open `index.html` in any browser,
or serve the folder with any static host.

The demo uses **synthetic data** (8 fictional students, 12 items) and a fixed
demo date (21 Dec 2026, shown in the header) so the walkthrough is
deterministic. State persists in `localStorage`; **Reset demo** restores the
seed exactly.

Try the story: request the camera tripod for 22 Dec — it is already booked
and the app says so. Request 21 Dec instead, approve it in Owner view → Demo
owner simulation, enter the pickup code in My Loans, then confirm the return
with the return code and watch the trust score rise from 88 to 90.

## Tests

Pure logic (overlap, state machine, one-time codes, trust score, seed
consistency) is covered by dependency-free Node tests:

```
node --test tests/logic.test.js
```

## Tech

Vanilla HTML/CSS/JavaScript. `logic.js` is pure and DOM-free, `seed.js` holds
the synthetic data, `app.js` is the only file touching the DOM and
`localStorage`.

## Honest limits

This is a local prototype, not a live campus service: no accounts, no
backend, no payments or deposits, no chat, no notifications. Handover codes
are stored as a simple hash for the demo — proof-of-handover UX, not
cryptographic security. A production version would need real identity
(student verification), a server-side schedule, and notifications.

## AI disclosure

AI tools (Muse) were used to plan, write, and test this project during the
Cosmo Hacks build window, under the author's direction. The author can
explain the scheduling, state machine, one-time code, and trust-score logic.
All data is synthetic; no real brands, people, or campus records are used.
