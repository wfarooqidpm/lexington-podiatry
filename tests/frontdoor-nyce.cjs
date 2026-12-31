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

test('the plan has its own button and is always called out of network', () => {
  assert.match(js, /IN_NETWORK\.concat\(\[NYCE, 'Other'\]\)/);
  assert.ok(!/IN_NETWORK = \[[^\]]*NYCE/.test(js));
  assert.match(js, /We are out of network with this plan/);
});
