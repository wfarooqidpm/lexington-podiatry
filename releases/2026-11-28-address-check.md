# Front Door: say where a pre-filled address came from — 2026-11-28

Part of the address cross-check (OS2 wfarooqidpm/lexington-practice-os2#159). On the
"How to reach you" screen, an address filled in from insurance shows "We filled in this
address from your insurance. Please make sure it's where you live now."; one from Charm says
"from your records". The note disappears once the patient has submitted My information.
Uses the gateway's existing `addressPreloadedFrom`; no gateway change.

Tests: `tests/frontdoor-v2.cjs` +1 (13). All 19 website tests pass. Checked in the demo at phone size.
