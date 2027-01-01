// Front Door v2 screens + gateway v0.28.0 (2026-11-28). Synthetic data only.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const V = require(path.join(root, 'frontdoor-visit.js'));
const gatewayFile = path.join(root, 'releases/2026-11-28-frontdoor-screens/FrontDoor_Gateway.gs');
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

test('every complaint has a clean, complaint-specific question set', () => {
  assert.equal(V.COMPLAINTS.length, 15);
  for (const c of V.COMPLAINTS) {
    const ids = V.questions(c).map(q => q.id);
    assert.equal(new Set(ids).size, ids.length, c + ' has duplicate questions');
    for (const q of V.questions(c)) if (!q.text) assert.ok(q.o.length >= 2, c + ' ' + q.id);
  }
  const heel = JSON.stringify(V.questions('Heel pain'));
  assert.ok(!/nail|drainage|Pus/.test(heel), 'heel pain never offers nail questions');
  assert.ok(/edge of the nail/.test(JSON.stringify(V.questions('Ingrown toenail'))));
});

test('subjective uses only the patient\'s allowed answers', () => {
  const s = V.subjective('Heel pain', '', { side: 'Right', loc: ['Bottom of the heel'], duration: '1–3 months', when: ['First steps in the morning', 'After sitting'], bogus: 'x', char: ['Not an option'] });
  assert.equal(s, 'Patient presents with right heel pain, bottom of the heel. Duration: 1–3 months. Worst first steps in the morning and after sitting.');
  assert.equal(V.subjective('Ingrown toenail', '', { side: 'Left', toe: ['Big toe', '2nd'], edge: 'Inside edge (toward the other foot)' }), 'Patient presents with left ingrown toenail, big toe and 2nd toe, inside edge of the nail.');
  assert.equal(V.subjective('Other', 'Itchy rash', { side: 'Both' }), 'Patient presents with bilateral Itchy rash.');
  assert.equal(V.subjective('', '', {}), '');
  for (const c of V.COMPLAINTS) {
    const all = {}; for (const q of V.questions(c)) all[q.id] = q.text ? 'synthetic note' : q.m ? q.o.slice(0, 2) : q.o[0];
    const s2 = V.subjective(c, 'synthetic', all);
    assert.ok(!/undefined|null|\[object/.test(s2), c + ': ' + s2);
    assert.equal(V.coverage(c, all).N, true);
  }
});

test('gateway v0.28.0 fields: visit subjective and AI note-taking', () => {
  const g = gateway();
  assert.ok(g.FD230_FIELDS.visit.includes('visitSubjective'));
  assert.ok(g.FD230_FIELDS.contract.includes('aiScribeConsent'));
  assert.ok(g.FD230_FIELDS.personal.includes('sex'));
});

test('visit v2 keeps nested answers and uses the subjective as the HPI', () => {
  const answers = { side: 'Right', loc: ['Bottom of the heel', 'Into the arch'], when: ['First steps in the morning'] };
  const subjective = V.subjective('Heel pain', '', answers);
  const d = gateway().save('visit', { visitHistory: { problem: 'Heel pain', description: '', answers }, visitHistoryVersion: 2, visitSubjective: subjective }, true);
  assert.deepEqual(d.visitHistory.answers.loc, ['Bottom of the heel', 'Into the arch']);
  assert.equal(d.visitHistoryVersion, 2);
  assert.equal(d.hpi, subjective);
  assert.deepEqual(d.visitReasons, ['Heel pain']);
  assert.ok(d.sectionProgress.visit.submittedAt);
});

test('classic visit saves are unchanged (version 1 summary)', () => {
  const d = gateway().save('visit', { visitHistory: { problem: 'Heel pain', side: 'Left' }, visitHistoryVersion: 1 }, true);
  assert.equal(d.visitHistoryVersion, 1);
  assert.match(d.hpi, /^Concern: Heel pain\nSide: Left/);
  assert.equal(d.visitSubjective, undefined);
});

test('visit v2 still requires the complaint', () => {
  assert.throws(() => gateway().save('visit', { visitHistory: { problem: '', answers: {} }, visitHistoryVersion: 2, visitSubjective: 'x' }, true), /reason for visiting/);
});

test('AI note-taking stores YES, NO or blank only', () => {
  for (const [given, stored] of [['YES', 'YES'], ['NO', 'NO'], ['', ''], ['maybe', ''], [true, '']]) assert.equal(gateway().save('contract', { aiScribeConsent: given }, false).aiScribeConsent, stored);
});

test('agreement v6 adds the optional AI section and records the choice in the PDF', () => {
  const g = gateway(), a = g.fdg083PublicAgreement_();
  assert.equal(a.version, '2026-11-28.v6');
  assert.equal(a.sections.length, 6);
  assert.match(a.sections[5].title, /AI-assisted note-taking \(optional\)/);
  assert.match(readFileSync(gatewayFile, 'utf8'), /'AI-assisted note-taking: ' \+ \(d\.aiScribeConsent === 'YES' \? 'AGREED' : d\.aiScribeConsent === 'NO' \? 'DECLINED' : 'NOT ANSWERED'\)/);
});

test('page signs with only personal, insurance and contract fields', () => {
  const g = gateway(), list = JSON.parse(pageJs.match(/var SIGN_FIELDS = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  const allowed = g.FD230_FIELDS.personal.concat(g.FD230_FIELDS.insurance);
  for (const k of list) assert.ok(allowed.includes(k), k);
  assert.match(pageJs, /signatureType: 'typed'/);
  assert.match(pageJs, /aiScribeConsent: clean\(FD\.data\.aiScribeConsent\)/);
});

test('page parses, keeps save receipts, and sends follow-ups to the classic page', () => {
  new vm.Script(pageJs);
  assert.match(pageJs, /requestId: rid\(\), expectedRevision: String\(progress\(section\)\.savedAt \|\| ''\)/);
  assert.match(pageJs, /action: 'save-status'/);
  assert.match(pageJs, /location\.replace\('\/frontdoor\.html\?classic=1&'/);
  assert.ok(!/localStorage|sessionStorage|indexedDB/.test(pageJs), 'no patient data in browser storage');
  const classic = readFileSync(path.join(root, 'frontdoor.html'), 'utf8').slice(0, 800);
  assert.match(classic, /if\(p\.get\('classic'\)!=='1'\)\{location\.replace\('\/frontdoor-v2\.html'\+location\.search\+location\.hash\);\}/);
});

test('UnitedHealthcare is described as out of network; only named plans are listed', () => {
  assert.match(pageJs, /out of network with UnitedHealthcare/);
  assert.match(pageJs, /var IN_NETWORK = \['Medicare', 'Aetna', 'Anthem BCBS', 'Cigna', '1199SEIU', 'TRICARE', 'Curative'\];/);
  assert.ok(!/most (PPO|major)/i.test(pageJs));
});

test('state list matches the classic page, including New York', () => {
  const list = JSON.parse(pageJs.match(/var STATES = (\[[\s\S]*?\]\]);/)[1]);
  const classic = readFileSync(path.join(root, 'frontdoor.html'), 'utf8'), sel = classic.slice(classic.indexOf('<select id="state"'), classic.indexOf('</select>', classic.indexOf('<select id="state"')));
  const codes = [...sel.matchAll(/<option value="([A-Z]{2})"/g)].map(m => m[1]);
  assert.deepEqual(list.map(s => s[0]).sort(), codes.sort());
  assert.ok(list.some(s => s[0] === 'NY'));
});

test('a pre-filled address says where it came from until the patient submits', () => {
  assert.match(pageJs, /if \(from === 'INSURANCE'\) return .*from your insurance/);
  assert.match(pageJs, /if \(from === 'CHARM'\) return .*from your records/);
  assert.match(pageJs, /if \(!clean\(d\.address1\) \|\| submitted\('personal'\)\) return '';/);
});
