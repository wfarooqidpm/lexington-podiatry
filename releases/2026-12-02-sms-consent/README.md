# SMS consent + HIPAA wording for AI note-taking · gateway v0.29.0 — 2026-12-02

Owner request (2026-12-02): add text-message consent to Front Door for the RingCentral/TCR
10DLC registration, and say the AI note-taking assistant is secure and HIPAA-compliant.

## What patients get (Front Door v2)
- **AI note-taking screen:** now says "secure, HIPAA-compliant AI assistant" and "Your information
  is encrypted, handled under HIPAA and protected like the rest of your record. It is never used
  for advertising or sold."
- **Review & sign:** a new optional checkbox, unticked by default: "Optional: text me at <phone>
  from Lexington Podiatry about appointment reminders, forms and replies to my messages. Message
  frequency varies. Msg & data rates may apply. Reply STOP to opt out, HELP for help. Not required
  for care. SMS terms · Privacy". Ticking sends `smsConsent: 'YES'`; leaving it unticked sends `'NO'`.
- Follow-up patients still use the classic page, which has no SMS box yet.

## Gateway v0.29.0 (`FrontDoor_Gateway.gs`; `before/` = live v0.28.0, @41)
- `FD230_FIELDS.contract` + `smsConsent`. Only `YES` or `NO` is stored (anything else blank).
- Agreement `2026-12-02.v7`: section 6 (AI note-taking) gets the HIPAA wording; new section 7,
  "Text messages (optional)", with frequency, rates, STOP/HELP, not a condition of care,
  "SMS consent is not shared with third parties or affiliates", and links to /sms-terms and /privacy.
- Signed PDF adds "Text messages (SMS): AGREED / DECLINED / NOT ANSWERED" (plus the phone number
  when agreed), which is the consent record carriers can ask for.
- `health` reports `smsConsent: true`.

## Validation
- `tests/sms-consent.cjs`: field accepted, YES/NO/blank only, agreement v7 sections and required
  disclosures, PDF line, page checkbox unticked and optional, HIPAA wording on the AI screen.
- All 20 website tests pass. Demo walk-through at phone size: AI screen and Review & sign render,
  no page errors.

## Deploy order
1. Gateway: clone live, confirm it matches `before/`, `clasp push`, read back, deploy @41 → @42.
   Rollback: redeploy @41 and push `before/`.
2. Merge the website PR (publishes the page changes).
