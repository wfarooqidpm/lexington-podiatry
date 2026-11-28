// Front Door Sex field (gateway v0.27.1, 2026-11-28). Synthetic data only.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const gatewayFile = path.join(__dirname, '../releases/2026-11-28-frontdoor-sex/FrontDoor_Gateway.gs');
const page = readFileSync(path.join(__dirname, '../frontdoor.html'), 'utf8').replace(/data:[a-z/+]+;base64,[A-Za-z0-9+/=]+/g, 'D');

function gateway() {
  const ctx = vm.createContext({ Date, PropertiesService: { getScriptProperties: () => ({ getProperty: () => '', setProperty() {}, deleteProperty() {} }) } });
  vm.runInContext(readFileSync(gatewayFile, 'utf8'), ctx, { filename: 'FrontDoor_Gateway.gs' });
  return ctx;
}

test('sex is saved with My information', () => {
  const g = gateway();
  assert.ok(g.FD230_FIELDS.personal.includes('sex'));
  for (const k of ['insurance', 'visit', 'contract', 'additional']) assert.ok(!g.FD230_FIELDS[k].includes('sex'));
});

test('section save stores Female/Male only', () => {
  const g = gateway(), writes = [];
  Object.assign(g, {
    fdg080ValidateToken_: t => t,
    fdg080FindSourceByToken_: () => ({ 'First Name': 'Test', 'Last Name': 'Person' }),
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    fdg230RecoverLocked_: () => {},
    fdg080ReadIntake_: () => ({ data: {} }),
    fdg230Write_: (source, existing, d) => writes.push(JSON.parse(JSON.stringify(d)))
  });
  const save = sex => { g.fdg230Section_({ action: 'section-save', token: 't', step: 'personal', data: { sex } }); return writes.pop().sex; };
  assert.equal(save('Female'), 'Female');
  assert.equal(save('male'), 'Male');
  assert.equal(save('Other'), '');
  assert.equal(save(''), '');
});

test('Charm gender fills a blank answer but never replaces the patient\'s', () => {
  const g = gateway();
  assert.equal(g.fdg357MergeCharm_({}, {}, { demographics: { sex: 'Female' } }).sex, 'Female');
  assert.equal(g.fdg357MergeCharm_({}, { sex: 'Male' }, { demographics: { sex: 'Female' } }).sex, 'Male');
  assert.equal(g.fdg357MergeCharm_({}, {}, { demographics: { sex: 'unknown' } }).sex, undefined);
});

test('health reports the new version and capability', () => {
  const src = readFileSync(gatewayFile, 'utf8');
  assert.match(src, /VERSION: 'v0\.27\.1'/);
  assert.match(src, /frontDoorSex: true/);
});

test('page asks Sex with Female/Male, pre-fills it and sends it', () => {
  assert.match(page, /<select id="sex"[^>]*><option value="">Select<\/option><option value="Female">Female<\/option><option value="Male">Male<\/option><\/select>/);
  assert.match(page, /setValue\('sex',fdSex_\(d\.sex\)\|\|fdSex_\(b\.sex\)\)/);
  assert.match(page, /sex:fdSex_\(\$\('sex'\)\.value\)/);
  assert.match(page, /var missing=\['firstName','lastName','dob','sex',/);
  const ctx = vm.createContext({});
  vm.runInContext(page.match(/function fdSex_\(v\)\{[^\n]*/)[0], ctx);
  assert.equal(ctx.fdSex_('female'), 'Female');
  assert.equal(ctx.fdSex_('M'), 'Male');
  assert.equal(ctx.fdSex_('x'), '');
  assert.equal(ctx.fdSex_(null), '');
});
