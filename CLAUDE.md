# Lexington Podiatry website — working notes

**Who leads (owner, 2026-12-26):** several Claude chats work on this practice at once, and Claude in the owner's **Claude Duet main channel** is in charge of them. If you are any other Claude:
1. Read the manifest first: `docs/guide/00-manifest.md` in the private repo `lexington-assistant`. It says which piece does what.
2. Don't start work it gives to another piece. The weekly listings check and Google Search Console belong to the lead; the Tuesday website fixes belong to the gap fixer.
3. Write what you changed here into that guide too.
4. If your task overlaps another piece, tell the owner and stop there. Publishing still waits for his yes.

Static site for **Lexington Podiatry**, a solo practice run by **Dr. Wiqar Farooqi, DPM**.
353 Lexington Ave, Rm 1502, New York, NY 10016 (two blocks from Grand Central) · (212) 510-8665
Live at https://lexingtonpodiatry.nyc (the main address; `www.` 301-redirects to it).

Dr. Farooqi describes outcomes; do the work and explain decisions in plain language.

## Publishing
- GitHub Pages, repo `wfarooqidpm/lexington-podiatry`, served from `main` at `/`. **Pushing to `main` publishes the live site.**
- Work on a branch, show a local preview (`python3 -m http.server` from the repo root), and merge only after Dr. Farooqi approves.
- `CNAME` must stay `lexingtonpodiatry.nyc`. DNS: apex A records → GitHub Pages IPs; `www` CNAME → `wfarooqidpm.github.io`. Already correct as of 2026-11-27.

## Booking — do not change behavior
- `booking.html` (served as `/booking`), `booking-single-page.js`, `booking-agent.js`, `booking-options.json`, `booking-api.json`, `frontdoor*.{html,js}`, `visit-history.js`, `appointments/`, and `releases/*.gs` connect to Charm through the practice's scheduling gateway (Google Apps Script).
- Don't change booking behavior. Flag anything near it before touching it, and run `for t in tests/*.cjs; do node $t; done` after any change to those files.
- Booking page goals: simple, clearly labeled, no pop-ups, so people and AI booking agents can complete it.
- The booking page is a month calendar beside the picked day's times (owner 2026-12-26; `book.js`, `.booking` rules in `book.css`, which `reschedule.html` also loads). It opens on the first open day with At the office picked; weeks already over are left out, and a month with under two weeks left shows the next one below it. `book.html` is its twin: change both (`tests/booking-calendar.cjs`).
- Front Door's agreement (`register.js`, `SCREENS.sign`) can be signed by drawing or by typing a name, the patient's choice (owner 2026-12-30: "It should be either"). A redesign dropped drawing without telling him; never remove something he asked for without asking (`tests/frontdoor-signature.cjs`).
- Birth dates (booking page and Front Door `register.js`) are typed Month / Day / Year boxes from `birthdate.js` + `birthdate.css`, never `type="date"` (the phone picker opened on today and patients sent this year as their birth year, 2026-12-13). The booking service checks them again.

## Content rules
- Every page must be genuinely useful on its own. No thin, templated, keyword-stuffed or hidden search-only pages.
- All medical content is a **draft for Dr. Farooqi's review**. Never publish clinical claims he hasn't approved. Show him as the reviewing physician.
- No made-up reviews, testimonials or statistics. Rating claims must match the source (Zocdoc: 4.94 from 142 reviews; Google: 5.0 from 20 reviews (checked 2026-12-10); Zocdoc checked 2026-11-27; re-check before changing).
- Insurance: focus on in-network care, no surprises. Name only the specific in-network plans (currently Medicare, Aetna, Anthem BCBS, Cigna, 1199SEIU, TRICARE, Curative); never "most PPO plans" or "most major insurers". UnitedHealthcare and EmblemHealth are out of network and must be described that way (confirmed by Dr. Farooqi 2026-12-08). Medicare Advantage plans he takes (his word 2026-12-18): Aetna Medicare, HealthSpring (Cigna's Medicare plans, renamed for 2026) and Humana. NYCE PPO (New York City employees; replaced GHI CBP in 2026) and NYSHIP (New York State employees; the card says The Empire Plan) are plans he wants pushed (2026-12-31). Every plan shows a logo, no check marks; a gold border means in network, a green one accepted (owner 2026-12-31). Curative shows its name until we have its logo file. Medicare Advantage plans have their own section. He wants the plans' real logos, not our drawings (2026-12-31): `nyce-ppo.png` has the EmblemHealth and UnitedHealthcare marks from nyceppo.com, `nyship-empire-plan.png` follows the Empire Plan card, `medicare-plan.png` has Wellpoint Federal's (New York's Medicare claims company). Never the Medicare agency's emblem or a picture of its card (42 U.S.C. 1320b-10). Say it short: "We accept NYCE PPO", "We accept NYSHIP" (longer wording made patients nervous). Two lists everywhere: "In-network plans" and "Accepted plans"; these two are never in the first. Keep the one line under Accepted plans that says they use out-of-network benefits and to ask us the cost. Front Door (`register.js`) has buttons for both with no text after picking, and one for UnitedHealthcare that says we are out of network and accept the PPO plans; typed GHI, Emblem, UMR or United is asked about NYCE PPO. GHI Senior Care and HIP HMO are other plans. AARP/UnitedHealthcare pays him only as a Medicare supplement (Medigap), so never list it.
- City and State employees each have a page (owner 2026-12-31): `nyce-ppo-podiatrist.html` and `nyship-podiatrist.html`, linked from the front page band and `insurance.html`. They thank the workers, stay short, and keep the one out-of-network line. `1199seiu-podiatrist.html` is for union healthcare workers (same day: "It has to be very union heavy"): in network, with the union's own history; its dates come from 1199seiu.org/history and the 15 routine visits from the National Benefit Fund's overview. Don't say no referral is needed: not confirmed for every fund.
- No self-serving review-star markup (`aggregateRating`/`review`) in structured data.

## Colors and sizes
- Soft charcoal and gold (owner 2026-12-26: "too oatmealish", then "black and gold", "the black is too black"): buttons and dark bands `#3B3834`, never pure black; gold for highlights; white behind. Colors live in `theme.css` (all pages, loads last), `visit.css`/`book.css` (booking) and `frontdoor-v2.css` (registration). How to change the look everywhere: `docs/guide/10-changing-the-look.md` in `lexington-assistant`. Emails, letters and Charm's templates use the same ones (`app/officestyle.py` in `lexington-assistant`): change them together. The bill page is billing, and billing always looks and feels different (navy and cream, `bill.css`): never put these colors there or its colors here (owner 2026-12-26).
- No tiny text beside big pictures: body 16px, nothing under 12px.
- Pages match the front page (owner 2026-12-26): same menu (Conditions, Surgery, Services, About, Insurance, Visit), same "Call (212) 510-8665" button beside Book, same dropdowns (`.faq` rules, `.plus` sign). Copy the front page's parts; don't draw new ones. A menu change goes on every page with `nav.links`.
- No prices on the site (owner 2026-12-26). Custom orthotics take 2 to 3 weeks.

## SEO conventions
- Main address only (`https://lexingtonpodiatry.nyc/...`) in canonicals, sitemap and JSON-LD; never `www.`.
- Every condition/service page needs a unique title, meta description, self-referencing canonical, a sitemap entry, and a link from the homepage "Conditions we treat" section.
- Public pages load images from `/images/` (since 2026-12-10) so Google Images can index them; keep new pictures there, not as base64 `data:` URIs. Booking/Front Door pages still embed some data URIs, so search those with scripts that strip `data:` URIs.
- Structured data: `sameAs`/`hasMap` point to the Google Business Profile (`https://www.google.com/maps?cid=14271669624860430084`) and Instagram. Don't add Zocdoc links: the goal is direct booking on the site.
- Condition pages end their FAQ with a "Related care" row of links to related pages; keep it when adding a page.

## Search engines and AI assistants
- When a page's words change, set its `<lastmod>` in `sitemap.xml` to that day. That date is how Google learns of it; nothing else tells Google.
- Office hours (confirmed 2026-12-08): Mon 10-6, Tue 8-4, Wed 9-5, Thu 11-7, Fri 9-3. Keep `hours.html`, JSON-LD `openingHours` and `llms.txt` in step.
- `llms.txt` is a plain summary for AI assistants: keep it to facts already on the site, and update it when services, hours or insurance change.
- IndexNow: the key file is the 32-character hex `*.txt` at the root. Since 2026-12-18 every push to `main` notifies Bing (which also feeds ChatGPT search and Copilot) by itself: `.github/workflows/indexnow.yml` waits for Pages to publish, then `tools/indexnow.cjs` sends the changed sitemap pages and public data files (`llms.txt`, `sitemap.xml`, `booking-*.json`). A new public page reaches it only through `sitemap.xml`; keep private pages out of the sitemap. By hand: `node tools/indexnow.cjs --send <files>`.


## The bill page (`bill.html`, `bill.js`, `bill.css`)
- A patient's bill, opened from the link in the bill email (`/bill#b=<key>`) with their birth date. The numbers, the PDF and the messages come from the practice's own server (repo `lexington-assistant`: `app/billpublic.py`, `app/billpage.py`); the payment box is Helcim's (HelcimPay.js: card, Google Pay or bank account). Pay asks bank or card first (over $1,000 the bank leads); one small line under those buttons (`CARD_LINE`) tells patients what paying by credit card gives up, as New York asks each time (General Business Law 519-a). The owner didn't want a separate notice screen (2026-12-26): keep it to that line. A bank payment takes days: the page says "on its way" (`state: coming`) and offers no second Pay button until it clears or the bank sends it back (`returned`).
- Each service reads like the insurer's own page (owner 2026-12-28): Charge, Contracted adjustment, Insurance paid (a plain amount, also while the insurer's money is on the way; only discounts carry a minus), Your share with its deductible, coinsurance and copay, You paid, You owe. The server sends the rows and names the insurance column (`table.labels`). Your share, You paid and You owe sit in a box of their own (`.own`).
- It also takes a visit's **copay** or other desk charges (owner 2026-12-31: one page for every payment, in the pop-up, and "a clear distinction"). The link carries `&k=copay` or `&k=charges`; `showCopay` draws it from the server's `copay` words. A copay is "Your visit copay", what is left after insurance is "Your balance after insurance": never mix the two. OS3 only links copays here while `bill.html` has `data-copay`.
- Private: `noindex`, not in the sitemap, no analytics. The key stays after the `#`; nothing is kept in the browser.
- Its look is billing's own (owner 2026-12-26): navy with cream boxes, a navy headline band and real buttons, to "inspire trust and confidence" and feel "premium"; the gold logo, its lettering (`fonts/jost-medium.ttf`) and the page background are the same as the rest of the site, which is charcoal and gold (plain white was "boring", teal and green "terrible"). It lives in `bill.css`, on top of `visit.css`; the emails and PDFs from billing@ match it (`app/billstyle.py` in `lexington-assistant`). Patients read "billing statement", not "bill".
- The bill email looks for this page (it must answer at `/bill` and load `bill.js`) and falls back to Helcim's own page when it is gone, so don't rename the files.
