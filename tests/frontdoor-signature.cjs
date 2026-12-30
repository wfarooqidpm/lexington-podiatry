// Front Door: the agreement can be signed by drawing or by typing, the patient's choice (Dr. Farooqi, 2026-12-30:
// "It should be either"). The Nov 28 redesign dropped drawing by mistake; this keeps both.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const js = readFileSync(path.join(__dirname, '..', 'register.js'), 'utf8');

test('the signing screen offers both ways', () => {
  assert.match(js, /data-how="drawn"/);
  assert.match(js, /data-how="typed"/);
  assert.match(js, /<canvas id="sigPad"/);
  assert.match(js, /signatureType: drawn \? 'drawn' : 'typed'/);
  assert.match(js, /if \(drawn\) data\.signatureImage = pad\.png\(\)/);
});

test('an empty box is never sent, and the drawing stays out of browser storage', () => {
  assert.match(js, /if \(drawn && !pad\.signed\(\)\)/);
  assert.doesNotMatch(js, /localStorage|sessionStorage/);
});
