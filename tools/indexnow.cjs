#!/usr/bin/env node
// Tell Bing (IndexNow) which public pages changed, so Bing, and ChatGPT search and Copilot,
// which read Bing, pick them up within hours (owner 2026-12-18, "go").
// Run by .github/workflows/indexnow.yml after every publish to main; by hand:
//   node tools/indexnow.cjs <changed files...>          list the URLs it would send
//   node tools/indexnow.cjs --send <changed files...>   send them
// Only pages listed in sitemap.xml (plus a few public data files) are ever sent, so private
// pages (Front Door, confirm, visit links) never are. Google doesn't take IndexNow: it reads sitemap.xml.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const HOST = "lexingtonpodiatry.nyc";
const SITE = `https://${HOST}`;
const ENDPOINT = "https://www.bing.com/indexnow";
// Public files that aren't pages but that search engines and AI assistants read.
const DATA_FILES = ["llms.txt", "sitemap.xml", "booking-api.json", "booking-options.json"];

function key(root = ROOT) {
  const f = fs.readdirSync(root).find((n) => /^[0-9a-f]{32}\.txt$/.test(n));
  if (!f) throw new Error("no IndexNow key file at the site root");
  const k = f.slice(0, -4);
  if (fs.readFileSync(path.join(root, f), "utf8").trim() !== k) throw new Error(`${f} must contain its own key`);
  return k;
}

// The file GitHub Pages serves for a sitemap URL: / -> index.html, /x -> x.html or x/index.html.
function fileFor(url, root = ROOT) {
  let p = decodeURI(new URL(url).pathname).replace(/^\/+/, "");
  if (p === "" || p.endsWith("/")) return p + "index.html";
  if (path.extname(p)) return p;
  return fs.existsSync(path.join(root, p + ".html")) ? p + ".html" : p + "/index.html";
}

function sitemapUrls(root = ROOT) {
  const xml = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(SITE + "/"));
}

// Changed repo files -> the public URLs to send (sitemap order, no repeats).
function urlsFor(changed, root = ROOT) {
  const set = new Set(changed.map((f) => f.replace(/^\.\//, "")));
  const urls = sitemapUrls(root).filter((u) => set.has(fileFor(u, root)));
  for (const f of DATA_FILES) if (set.has(f)) urls.push(`${SITE}/${f}`);
  return [...new Set(urls)];
}

async function send(urls, root = ROOT, post = fetch) {
  const k = key(root);
  const res = await post(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: k, keyLocation: `${SITE}/${k}.txt`, urlList: urls }),
  });
  return res.status;
}

async function main(argv) {
  const sending = argv.includes("--send");
  const urls = urlsFor(argv.filter((a) => a !== "--send"));
  if (!urls.length) return console.log("IndexNow: no public pages changed, nothing to send.");
  console.log(`IndexNow: ${urls.length} URL(s)\n  ${urls.join("\n  ")}`);
  if (!sending) return;
  let status = 0;
  for (let i = 0; i < 3 && ![200, 202].includes(status); i++) {
    if (i) await new Promise((r) => setTimeout(r, 10000 * i));
    try { status = await send(urls); } catch (e) { console.log(`IndexNow: no answer (${e.name})`); }
  }
  console.log(`IndexNow: Bing answered ${status || "nothing"}`);
  if (![200, 202].includes(status)) process.exitCode = 1;
}

module.exports = { key, fileFor, sitemapUrls, urlsFor, send, DATA_FILES };
if (require.main === module) main(process.argv.slice(2));
