// The booking page (/booking) and its twin (book.html) carry the same calendar, with every element book.js needs.
const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const read = f => readFileSync(join(__dirname, '..', f), 'utf8');
const chooser = f => read(f).split('id="chooser"')[1].split('<footer')[0];
const js = read('book.js'), page = read('booking.html');

assert.strictEqual(chooser('booking.html'), chooser('book.html'), 'booking.html and book.html must offer the same form');
for (const file of ['book.css', 'book.js', 'visit.css', 'birthdate.js']) {
  const version = f => (read(f).match(new RegExp(file.replace('.', '\\.') + '\\?v=(\\d+)')) || [])[1];
  assert.ok(version('booking.html') && version('booking.html') === version('book.html'), `${file} version differs`);
}
for (const [, id] of js.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(page.includes(`id="${id}"`), `book.js needs #${id}`);
assert.ok(!/type="date"/.test(page));
console.log('booking calendar ok');
