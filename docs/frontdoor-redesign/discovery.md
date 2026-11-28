# Front Door: how it works today, and the proposed redesign (2026-11-28)

Discovery and proposal only. No code, gateway or OS2 behaviour was changed.
Mockups: `docs/frontdoor-redesign/index.html` (run `python3 -m http.server` from the repo root).
No real patient records were read; the live page was viewed in its built-in demo mode (`?demo=1`, fictional "Alex Morgan").

## 1. The page today

- `frontdoor.html`: 387 KB, or 261 KB and ~3,300 lines once embedded images are removed. It is one page with roughly 20 layers of
  versioned patches (`fd230` … `fd358`) that override earlier functions at runtime, for example `visit-history.js` wraps `fd230Build`, `collect` and `fd230Save`.
  It also holds a separate follow-up mode (`#followUpReview`) with its own cards and padlocks.
- `frontdoor-connection.js`: a hidden iframe bridge (`booking-bridge`) that carries the gateway calls.
- `frontdoor-dark.css`: dark-mode overrides.
- Sections shown to a new patient, in order: 1 My information, 2 Insurance, 3 Today's visit, 4 Contract, then "+ Medical information" (optional).
  Inside Contract there are separate "Policies & consent", "Your estimate" and "Review & sign" panels.
- 116 inputs are loaded on the page. On a phone (375 px wide), the first input sits 1,137 px down, which is about 1.4 screens of hero, demo notice,
  step circles and appointment card. Unfinished steps show as red circles labelled "Not entered". A saved draft reads "Saved · not submitted".

### Saving (gateway `FrontDoor_Gateway.gs` v0.27.0)
- `FD230_FIELDS` sections: personal, insurance, visit, contract, additional. `sex` is **not** in `personal` yet.
- `section-save` merges only that section's fields, under a script lock, with request receipts and revisions. `save-status` replays
  lost responses safely. `sign-contract` also saves personal and insurance as drafts, validates, builds the agreement PDF outside the lock,
  and marks the source row `PATIENT COMPLETED — READY FOR CHARM`.
- `section-sync` makes OS2 (`intake-section-sync`, `fd230SyncSection_`) copy a section to Charm.
- **Readiness gate:** completion (`FRONT DOOR COMPLETE`) = signed agreement PDF **and** a submitted visit section with a reason.
  Signing needs the visit saved, a typed name, agreement accepted, and no-show, privacy, treatment and financial acknowledgements
  (plus telemedicine for video visits). "Insurance, uploads, address, and clinical questions never gate signing" (gateway comment).
  Personal counts as complete only with name, DOB, phone, email and full address.
- The booking's Sex is already available to the page (`fdg080PublicBooking_`); the gateway fills the Front Door sheet's `Sex` column from website bookings.

## 2. How each booking source reaches Front Door (OS2)

| Source | Entry | Invitation | Notes |
|---|---|---|---|
| Website | `booking.html` redirects to `/frontdoor.html?t=<token>` | Email `fdbl100SendWebsiteFrontDoorEmail_` | The best-covered path |
| Zocdoc | `processZocdocFrontDoor_v120` trigger reads Zocdoc calendar events | Automatic email "Your appointment is reserved — Complete your Front Door" (yellow Zocdoc notice + $50 fee for new patients) | Unclear identity, overlap or missing contact → MANUAL REVIEW, no email |
| Google | `FrontDoor_Google.js` five-minute handler (installed 2026-09-30) | Automatic email on import | |
| Phone / direct in Charm | Staff press a button on the desk screen (`createPhoneFrontDoorLink_v170`), which emails unless told not to | Only when staff do it | The `lex339` notification worker can prepare a card for Charm-direct appointments, but its confirmation flag was documented OFF (2026-10-04). Current live flag state not checked |
| WebMD | **No code in either repo** | None | Presumably entered by hand in Charm, so it falls under "phone" |

### Reminders
- `FrontDoor_Reminders.js` v0.17.0: 3-day and 1-day "complete your forms" emails for **new** patients who are not complete.
  **No trigger calls it.** It runs only when someone presses Run on `runFrontDoorRemindersNow_v170` by hand.
- `AppointmentNotification*` (lex339): confirmation, reschedule, cancel and evening-before reminder emails from Charm read-back.
  The flags default OFF; none of the 2026-10-04 notes records them being switched on. Charm's own emails and texts remain the live reminders.
- Zocdoc attendance checks (evening and morning) are live; they deal with confirming the visit, not registration.
- No texting service exists; every invitation is an email.

## 3. Why it feels clunky / where people likely drop off
1. A long scroll before the first question, with four numbered steps plus estimate plus medical, all on one 116-field page.
2. Red "Not entered" circles and wording such as "Saved · not submitted" read as errors.
3. Fields already known from the booking are shown as forms to check line by line, not as a summary to confirm.
4. Insurance offers three methods plus self-pay plus coverage search, with many status messages.
5. The contract is a wall of legal text split over three panels (policies, estimate, review and sign), plus a drawn signature.
6. Outreach gaps: phone and Charm-direct bookings depend on staff; reminders are manual; email only.
7. We have no counts of where people stop. Proposal: an aggregate-only funnel by source, with no names.

## 4. Proposal (see mockups)
- Four short screens (About you with Sex, Insurance, Reason, Review & sign), then a "You're ready" screen with optional health history.
  The same saving, signing and Charm sync run behind them.
- Follow-ups: one "same or changed?" screen.
- Outreach: the same invitation for every source, automatic invitations for Charm-direct new appointments,
  automatic 3-day and 1-day reminders that stop on completion, optional texts, and a check-in QR code.
- Build in pieces, Sex field first.

## Decisions needed from Dr. Farooqi
1. Texting service (paid, small)? 2. Typed signature only? 3. Health history stays optional? 4. Drop the estimate step?
5. Auto-invite Charm-direct bookings? 6. Approve the plain-language summary wording for the signing screen.
Also: how WebMD bookings reach the office.

## Revision 2 (2026-11-28, owner feedback)
- About you: one field per line over two screens (About you; How to reach you); Sex as two large buttons.
- Insurance app screenshots: already accepted today (PNG/JPG/PDF, read by Google Drive OCR in the
  gateway's `insurance-analyze`); the redesign makes it a first-class option, with a "we read your card" confirm screen.
- Visit questions: complaint-specific NLDOCAT sets for all 15 complaints (draft clinical wording), one question
  at a time, all optional, building a subjective paragraph.
- AI scribe consent: a separate optional Yes/No before signing; wording depends on the product, BAA and audio retention.
- Shagufta = Lexington Assistant (`~/lexington-assistant`). Proposed Desk "Intake" window; "Send contract to Charm"
  via the "Shagufta for Charm" extension (Charm's API refuses document uploads, 401); "Use in note" pre-fills the
  note card's Chief complaint/HPI. Needs a read path from Shagufta to Front Door data (decision 3).
