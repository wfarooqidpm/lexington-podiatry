# Front Door v2 screens + gateway v0.28.0 — 2026-11-28

Owner approved the redesign (revision 2 mockups, `docs/frontdoor-redesign/` on the redesign
branch) and asked for it to be built. This is piece 2: the new patient screens.

## What patients get
`/frontdoor-v2.html` (+ `frontdoor-v2.js`, `frontdoor-v2.css`, `frontdoor-visit.js`):
1. Welcome: appointment and a four-step checklist that ticks off saved steps.
2. About you (name, DOB, Sex as two big buttons) and How to reach you (phone, email,
   address, optional emergency contact). One field per line.
3. Insurance: screenshot from an insurance app, photo of the card, type it in, pay myself,
   or bring the card. A picture is uploaded (`section-upload`) and read (`insurance-analyze`,
   same OCR as before), then shown back to confirm. The six in-network plans are one tap;
   UnitedHealthcare shows the out-of-network notice. Policyholder and second insurance optional.
   Large phone photos are shrunk to a JPEG under the 4 MB limit before upload.
4. What brings you in: the complaint, then one relevant question at a time (15 sets, NLDOCAT
   order, all optional) that builds the subjective paragraph.
5. AI note-taking: optional Yes / No / ask at the visit.
6. Review & sign: plain-language summary, full agreement behind "Read the full agreement",
   the existing optional medication-history and telemedicine authorizations (pre-ticked as
   before; telemedicine required for video visits), "I agree", typed name.
7. You're ready, with optional health history (allergies, medications, conditions, surgeries,
   pharmacy search).

Saving uses the classic page's receipts (`requestId` + `expectedRevision`, `save-status`
check after an uncertain response, retry on "Saving is busy"). Nothing is kept in browser storage.

## Routing
`frontdoor.html` now forwards to `frontdoor-v2.html` (same query string) unless `classic=1`.
v2 sends follow-up patients back to `frontdoor.html?classic=1&t=…`, so follow-ups keep the
classic review until piece 5. Every existing link keeps working; booking is unchanged.
Known cost: a follow-up's registration loads twice (once to learn it is a follow-up).
Rollback: remove the one redirect line at the top of `frontdoor.html`.

## Gateway v0.28.0 (`FrontDoor_Gateway.gs`; `before/` = live v0.27.1)
- `FD230_FIELDS.visit` + `visitSubjective`; `FD230_FIELDS.contract` + `aiScribeConsent`.
- Visit version 2: `visitHistory = {problem, description, answers}`; the HPI is the patient's
  subjective paragraph. Version 1 (classic page) is unchanged. The complaint is still required.
- `aiScribeConsent` stores only `YES` or `NO` (anything else blank).
- Agreement `2026-11-28.v6`: the live five-section agreement plus section 6, "AI-assisted
  note-taking (optional)". The signed PDF records "AI-assisted note-taking: AGREED / DECLINED /
  NOT ANSWERED". Classic-page signers get NOT ANSWERED.
- `health` reports `frontDoorScreens: true`.
- OS2 needs no change: it reads `hpi`, which reaches Daily ("patient description") and the
  Charm intake ("Patient's Description").

## Needs Dr. Farooqi before going live
- The AI note-taking wording (patient screen and agreement section 6). It depends on which AI
  scribe product is used, its BAA, and whether audio is kept. Suggested: lawyer or carrier review.
- The 15 visit question sets (`frontdoor-visit.js`) and the plain-language contract summary.

## Validation
- `tests/frontdoor-v2.cjs`: 12 tests (question sets, subjective, gateway fields, visit v2 and v1,
  complaint required, AI values, agreement v6 + PDF line, sign field list, receipts, routing,
  no browser storage, insurance wording, state list).
- All 19 website tests pass. Demo walk-through at phone size in light and dark: every screen,
  screenshot upload + read-back, visit questions, AI choice, signing guards, health history;
  classic page still loads with `classic=1`.

## Deploy order (owner approval needed)
1. Gateway: clone live, confirm it matches `before/`, push, read back, deploy @40 → @41.
2. Merge the website PR (publishes v2 and the redirect).

## Deployment
Deployed 2026-11-28 (owner approved in session, including the AI note-taking wording, the
question sets and the contract summary):
- Gateway: fresh clone of live matched `before/` (v0.27.1; bridge and manifest unchanged);
  `clasp push`; read-back matched; public endpoint `AKfycbxSHMx…HpF` @40 → @41
  ("Front Door v2 screens · v0.28.0"). Rollback: redeploy @40 and push `before/`.
- Live checks: `health` reports v0.28.0 and `frontDoorScreens: true`; `booking-config` OK;
  new-patient slots load; an invalid link returns the usual error.
- Website: this PR merged after the gateway.
- No patient lookup, booking, email or Charm write was run. Not yet seen: a real patient
  completing v2 (the next new-patient booking).
