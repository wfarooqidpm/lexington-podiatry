// SMS consent + AI note-taking wording, gateway v0.29.0 (2026-12-02). Synthetic data only.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const gatewayFile = path.join(root, 'releases/2026-12-02-sms-consent/FrontDoor_Gateway.gs');
const pageJs = readFileSync(path.join(root, 'frontdoor-v2.js'), 'utf8');

function gateway(intake) {
  const ctx = vm.createContext({ Date, PropertiesService: { getScriptProperties: () => ({ getProperty: () => '', setProperty() {}, deleteProperty() {} }) } });
  vm.runInContext(readFileSync(gatewayFile, 'utf8'), ctx, { filename: 'FrontDoor_Gateway.gs' });
  const writes = [];
  Object.assign(ctx, {
    fdg080ValidateToken_: t => t,
    fdg080FindSourceByToken_: () => ({ 'First Name': 'Test', 'Last Name': 'Person' }),
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    fdg230RecoverLocked_: () => {},
    fdg080ReadIntake_: () => ({ data: JSON.parse(JSON.stringify(intake || {})) }),
    fdg230Write_: (source, existing, d) => writes.push(JSON.parse(JSON.stringify(d)))
  });
  ctx.save = (step, data, submit) => { ctx.fdg230Section_({ action: 'section-save', token: 't', step, submit: !!submit, data }); return writes.pop(); };
  return ctx;
}


test('gateway v0.29.0 accepts smsConsent as a contract field and reports it', () => {
  const g = gateway(), src = readFileSync(gatewayFile, 'utf8');
  assert.ok(g.FD230_FIELDS.contract.includes('smsConsent'));
  assert.ok(g.FD230_FIELDS.contract.includes('aiScribeConsent'));
  assert.match(src, /VERSION: 'v0\.29\.0'/);
  assert.match(src, /smsConsent: true/);
});

test('SMS consent stores YES, NO or blank only', () => {
  for (const [given, stored] of [['YES', 'YES'], ['NO', 'NO'], ['', ''], ['maybe', ''], [true, '']]) assert.equal(gateway().save('contract', { smsConsent: given }, false).smsConsent, stored);
});

test('agreement v7: HIPAA wording in AI section, new optional SMS section, PDF line', () => {
  const g = gateway(), a = g.fdg083PublicAgreement_();
  assert.equal(a.version, '2026-12-02.v7');
  assert.equal(a.sections.length, 7);
  assert.match(a.sections[5].title, /AI-assisted note-taking \(optional\)/);
  assert.match(a.sections[5].paragraphs[0], /secure, HIPAA-compliant AI assistant/);
  assert.match(a.sections[6].title, /Text messages \(optional\)/);
  const t = a.sections[6].paragraphs.join(' ');
  for (const re of [/Message frequency varies/, /Message and data rates may apply/, /STOP/, /HELP/, /not shared with third parties or affiliates/, /lexingtonpodiatry\.nyc\/sms-terms/, /lexingtonpodiatry\.nyc\/privacy/, /not a condition of receiving care/]) assert.match(t, re);
  assert.match(readFileSync(gatewayFile, 'utf8'), /'Text messages \(SMS\): ' \+ \(d\.smsConsent === 'YES' \? 'AGREED' : d\.smsConsent === 'NO' \? 'DECLINED' : 'NOT ANSWERED'\)/);
});

test('page: optional, unticked SMS box with required disclosures; AI screen says HIPAA', () => {
  new vm.Script(pageJs);
  assert.match(pageJs, /id="sms"' \+ \(clean\(d\.smsConsent\) === 'YES' \? ' checked' : ''\)/);
  assert.match(pageJs, /smsConsent: \$\('sms'\)\.checked \? 'YES' : 'NO'/);
  for (const re of [/Messaging frequency may vary\./, /Message and data rates may apply\./, /You can opt out any time by texting STOP\./, /For assistance, text HELP or visit our website at/, /https:\/\/lexingtonpodiatry\.nyc\/privacy<\/a> for privacy policy/, /https:\/\/lexingtonpodiatry\.nyc\/sms-terms<\/a> for Terms of Service/]) assert.match(pageJs, re);
  assert.match(pageJs, /href="\/sms-terms"/);
  assert.match(pageJs, /secure, HIPAA-compliant AI assistant/);
  const box = pageJs.match(/id="sms"[\s\S]*?<\/label>/)[0]; assert.match(box, /^id="sms"' \+ \(clean/); assert.match(box, /Optional:/); assert.match(box, /Not required for care/); assert.ok(!/\$\('sms'\)\.checked\)?\s*\{[^}]*bad/.test(pageJs), 'SMS must not block signing');
});
