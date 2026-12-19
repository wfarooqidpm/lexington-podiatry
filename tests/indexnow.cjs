// IndexNow after a publish: only sitemap pages and the public data files are ever sent.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { key, fileFor, sitemapUrls, urlsFor, send } = require("../tools/indexnow.cjs");
const root = path.join(__dirname, "..");
const S = "https://lexingtonpodiatry.nyc";

// The key file is there and holds its own key.
assert.ok(/^[0-9a-f]{32}$/.test(key()), "IndexNow key");

// Every sitemap URL maps to a real file in the repo.
const urls = sitemapUrls();
assert.ok(urls.length >= 20, "sitemap URLs");
for (const u of urls) assert.ok(fs.existsSync(path.join(root, fileFor(u))), `${u} -> ${fileFor(u)} missing`);
assert.strictEqual(fileFor(`${S}/`), "index.html");
assert.strictEqual(fileFor(`${S}/booking`), "booking.html");
assert.strictEqual(fileFor(`${S}/insurance.html`), "insurance.html");

// Changed files -> URLs.
assert.deepStrictEqual(
  urlsFor(["insurance.html", "medicare-podiatrist.html", "llms.txt", "sitemap.xml", "styles.css"]),
  [`${S}/medicare-podiatrist.html`, `${S}/insurance.html`, `${S}/llms.txt`, `${S}/sitemap.xml`]);
assert.deepStrictEqual(urlsFor(["index.html"]), [`${S}/`]);
assert.deepStrictEqual(urlsFor(["booking.html"]), [`${S}/booking`]);
// Private pages, scripts, pictures and repo files are never sent.
assert.deepStrictEqual(urlsFor(["register.html", "confirm.html", "visit.html", "frontdoor.html",
  "chat.js", "images/brand-glyph.png", "CLAUDE.md", "tests/indexnow.cjs", ".github/workflows/indexnow.yml"]), []);

// The request Bing gets.
(async () => {
  let seen;
  const status = await send([`${S}/insurance.html`], root, async (url, init) => { seen = { url, init }; return { status: 200 }; });
  assert.strictEqual(status, 200);
  assert.strictEqual(seen.url, "https://www.bing.com/indexnow");
  const body = JSON.parse(seen.init.body);
  assert.strictEqual(body.host, "lexingtonpodiatry.nyc");
  assert.strictEqual(body.keyLocation, `${S}/${body.key}.txt`);
  assert.deepStrictEqual(body.urlList, [`${S}/insurance.html`]);
  console.log("indexnow: ok");
})().catch((e) => { console.error(e); process.exitCode = 1; });
