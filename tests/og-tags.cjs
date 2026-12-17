// Every sitemap page carries Open Graph + Twitter tags that match its own title, description and canonical.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { pages, update } = require("../tools/og-tags.cjs");
const root = path.join(__dirname, "..");
const list = pages();
assert.ok(list.length >= 22, `expected every sitemap page, found ${list.length}`);
for (const f of list) {
  const html = fs.readFileSync(path.join(root, f), "utf8");
  assert.strictEqual(update(html), html, `${f}: Open Graph tags out of date, run node tools/og-tags.cjs`);
  const canon = html.match(/rel="canonical" href="([^"]+)"/)[1];
  assert.ok(html.includes(`<meta property="og:url" content="${canon}">`), f);
  assert.ok(!/www\.lexingtonpodiatry/.test(canon), `${f}: main address only`);
  assert.strictEqual((html.match(/property="og:title"/g) || []).length, 1, `${f}: one og:title`);
}
assert.ok(fs.existsSync(path.join(root, "images/share-card.jpg")), "share card image");
console.log(`og-tags: ${list.length} pages ok`);
