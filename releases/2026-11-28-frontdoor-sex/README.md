# Gateway v0.27.1 — Sex on Front Door — 2026-11-28

Owner request (approved 2026-11-28, first piece of the Front Door redesign):
registration asks Sex (Female/Male, "as listed with your insurance"), and the
answer reaches Charm's gender.

`before/` holds the gateway as recorded live on 2026-11-28 (v0.27.0, identical to
`releases/2026-11-28-patient-match/FrontDoor_Gateway.gs`). The file beside it is the
proposed release. `FrontDoor_BookingBridge.gs` is unchanged.

## Changes
- `FrontDoor_Gateway.gs`
  - `FD230_FIELDS.personal` gains `sex`, so it saves with My information (and with signing).
  - Section saves keep only `Female`/`Male` (`fdg280Sex_`); anything else is stored blank.
  - `fdg357MergeCharm_` fills a blank answer from Charm's gender (OS2 prefill); never
    replaces the patient's own answer.
  - Version `v0.27.1`; `health` reports `frontDoorSex: true`. The booking page accepts it
    (it requires ≥ v0.16).
- `frontdoor.html` (website)
  - New "Sex, as listed with your insurance" dropdown beside Date of birth, prefilled from
    the patient's saved answer, else the booking's Sex.
  - Required on the page to "Save & continue" My information. Completion rules on the
    gateway are unchanged: Sex never blocks signing or completion.
  - Locked with the other demographics after insurance verification.
  - Follow-up (returning) review is unchanged; it does not show the field.

## Depends on (OS2, wfarooqidpm/lexington-practice-os2, branch `frontdoor-sex`)
- My information sync to Charm writes the chosen sex to gender and confirms it by read-back.
- New Charm charts and self-insured policy holders use the Front Door answer, else the booking's.
- Charm prefill returns `sex` (Female/Male) for returning patients.

## Order to deploy (each step needs owner approval)
1. OS2 (adds the Charm side; harmless before the gateway sends `sex`).
2. Gateway: clone live, confirm it matches `before/`, push this file, read back,
   `clasp deploy -i AKfycbxSHMx…HpF` (@39 → @40). Rollback: redeploy @39.
3. Merge the website PR. Until the gateway is updated, the page's `sex` value is ignored
   by the gateway (unknown fields are dropped), so the order is safe.

## Validation
- `tests/frontdoor-sex.cjs`: 5 tests (field list, Female/Male only, Charm fill never
  overrides, health, page select/prefill/collect/required).
- `tests/frontdoor-save-responsiveness.cjs`: synthetic patient now includes Sex.
- All 18 website tests pass. Previewed in demo mode in light and dark.
