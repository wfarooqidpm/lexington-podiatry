// Front Door: GHI is the City of New York employee plan, NYCE PPO since January 1, 2026 (Dr. Farooqi, 2026-12-31).
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const js = readFileSync(path.join(__dirname, '..', 'register.js'), 'utf8');
const fns = js.match(/  function namesNyce[\s\S]*?function plainGhi.*\n/)[0];
const { namesNyce, maybeNyce, plainGhi } = new Function(fns + 'return {namesNyce, maybeNyce, plainGhi};')();

test('which names are the City plan, which ones to ask about, which are something else', () => {
  for (const s of ['NYCE PPO', 'NYC Employees PPO', 'UnitedHealthcare NYCE PPO', 'GHI CBP', 'City of New York employee plan']) assert.ok(namesNyce(s), s);
  for (const s of ['GHI', 'GHI - New York (Group Health Inc.)', 'EmblemHealth', 'UMR', 'UnitedHealthcare', 'UHC']) assert.ok(maybeNyce(s) && !namesNyce(s), s);
  for (const s of ['GHI Senior Care', 'HIP HMO', 'Aetna', 'GHI (not NYCE PPO)', 'Emblem Medicare']) assert.ok(!namesNyce(s) && !maybeNyce(s), s);
  assert.ok(plainGhi('GHI') && !plainGhi('UnitedHealthcare') && !plainGhi('EmblemHealth'));
});

test('NYCE PPO, NYSHIP and UnitedHealthcare have buttons; only UnitedHealthcare says anything when picked', () => {
  assert.match(js, /IN_NETWORK\.concat\(\[NYCE, NYSHIP, UHC, 'Other'\]\)/);
  assert.ok(!/IN_NETWORK = \[[^\]]*(NYCE|NYSHIP|United)/.test(js));
  assert.ok(!/id="(nyce|nyship)"/.test(js));   // owner 2026-12-31: "we don't need to give them green text or any text"
  assert.match(js, /out of network with UnitedHealthcare\. We accept the PPO plans/);
});

test('The Empire Plan is NYSHIP; Empire alone is Anthem', () => {
  const namesNyship = new Function(js.match(/  function namesNyship.*\n/)[0] + 'return namesNyship;')();
  for (const s of ['NYSHIP', 'The Empire Plan', 'NYSHIP Empire Plan', 'New York State employees']) assert.ok(namesNyship(s), s);
  for (const s of ['Empire BCBS', 'Empire', 'NYCE PPO', 'UnitedHealthcare', 'NYSHIP HMO']) assert.ok(!namesNyship(s), s);
});
