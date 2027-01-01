// FAQ structured data must match each page's visible FAQ word for word (no hidden, search-only text).
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { faqs, update, SKIP } = require("../tools/faq-schema.cjs");
const root = path.join(__dirname, "..");
let pages = 0;
for (const page of fs.readdirSync(root).filter((f) => f.endsWith(".html") && !SKIP.has(f))) {
  const html = fs.readFileSync(path.join(root, page), "utf8");
  assert.strictEqual(update(page, html), html, `${page}: FAQ schema out of date, run node tools/faq-schema.cjs`);
  const m = html.match(/<script type="application\/ld\+json">\s*(\{[^<]*"FAQPage"[^<]*\})\s*<\/script>/);
  const visible = faqs(html);
  if (!visible.length) { assert.ok(!m, `${page}: FAQ schema without a visible FAQ`); continue; }
  const ld = JSON.parse(m[1]);
  assert.deepStrictEqual(ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), visible.map((v) => [v.q, v.a]), page);
  assert.ok(!/</.test(JSON.stringify(ld)), `${page}: HTML left in FAQ schema`);
  pages++;
}
assert.ok(pages >= 18, "expected FAQ schema on the condition pages, home and insurance");
const ins = fs.readFileSync(path.join(root, "insurance.html"), "utf8");
for (const plan of ["Medicare", "Aetna", "Anthem Blue Cross Blue Shield", "Cigna", "1199SEIU", "TRICARE", "Curative"]) assert.ok(ins.includes(plan), plan);
assert.ok(!/most (PPO|major)/i.test(ins), "never 'most PPO plans' or 'most major insurers'");
assert.ok(/We accept NYCE PPO/.test(ins) && /We accept NYSHIP/.test(ins) && /Accepted plans use your plan&rsquo;s out-of-network benefits/.test(ins), "NYCE PPO and NYSHIP are accepted plans, never listed as in network");
assert.ok(/UnitedHealthcare and EmblemHealth are <strong>out of network/.test(ins));
console.log(`faq-schema: ${pages} pages ok`);
