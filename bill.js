// The patient's bill (bill.html). Each visit is an invoice of its own; with more than one, a list of them all with "Pay all"
// at the top (owner 2026-12-26). The email's buttons open one invoice (&v=<place in the list>) or the list. The key sits after the # in the emailed link, so it never reaches a server log.
// The same page takes a visit's copay (owner 2026-12-31: "a unified page where we can pay"): &k=copay or &k=charges in the link,
// `copay` in the server's answer. Its words keep it apart from the balance after insurance.
// The date of birth is asked for on every opening and is kept only in this page's memory, never in the browser's storage.
(() => {
  // A page that arrives without its styling looks broken to patients: ask once more for a stylesheet that didn't load.
  document.querySelectorAll('link[rel=stylesheet]').forEach(l => {
    const href = l.getAttribute('href') || '';
    if (/^https?:/.test(href)) return;
    try { if (l.sheet && l.sheet.cssRules.length) return; } catch (e) { return; }
    const again = l.cloneNode();
    again.href = href.split('?')[0] + '?r=' + Date.now();
    l.after(again);
  });
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API = local ? 'http://localhost:8099' : 'https://shagufta-booking-343259593981.us-east1.run.app';
  const HELCIM = 'https://secure.helcim.app';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const hash = new URLSearchParams(location.hash.slice(1));
  const KEY = hash.get('b') || '', KINDS = {paid: 'I already paid', explain: 'Please explain this', error: 'Something looks wrong'};
  const DESK = {copay: 'Your visit copay', charges: 'Your visit charges'}[hash.get('k')] || '';      // not a statement: what we asked for at the visit
  const OPEN = DESK ? 'Open' : 'Open my statement', OPENING = DESK ? 'Opening…' : 'Opening your statement…';
  // at: the invoice on the screen by its place in the list, null = the list
  let dob = '', bill = null, at = /^\d+$/.test(hash.get('v') || '') ? Number(hash.get('v')) : null, kind = KINDS[hash.get('tell')] ? hash.get('tell') : '', words = '', first = true;

  const usd = n => (n < 0 ? '−' : '') + '$' + Math.abs(n || 0).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const day = (iso, long) => {
    const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return p ? new Date(+p[1], +p[2] - 1, +p[3]).toLocaleDateString('en-US', {month: long ? 'long' : 'short', day: 'numeric', year: 'numeric'}) : '';
  };

  async function ask(action, more) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 120000);
    try {
      const r = await fetch(API + '/api/bill', {method: 'POST', headers: {'Content-Type': 'application/json'}, signal: stop.signal,
        body: JSON.stringify({action, key: KEY, dob, ...more})});
      return await r.json();
    } catch (e) {
      return {ok: false, error: 'We couldn’t connect. Please check your internet and try again.'};
    } finally { clearTimeout(timer); }
  }

  function message(title, text) {
    $('gate').hidden = $('bill').hidden = true;
    $('message').hidden = false;
    $('messageTitle').textContent = title;
    $('messageText').textContent = text;
  }

  // ---------- opening ----------
  async function open(e) {
    e.preventDefault();
    const d = Birthdate.read('dob', true);
    if (d.error) return;
    dob = d.iso;
    $('fix').hidden = true;
    $('open').disabled = true;
    $('open').textContent = OPENING;
    const r = await ask('view');
    $('open').disabled = false;
    $('open').textContent = OPEN;
    if (r.gone) return message('This link has ended', r.error);
    if (!r.ok) { $('fix').hidden = false; $('fix').textContent = r.error; return; }
    $('gate').hidden = true;
    $('bill').hidden = false;
    show(r);
    if (kind && first) $('tell').scrollIntoView({block: 'start'});
    first = false;
  }

  // ---------- drawing ----------
  const PART = {ins: 'Insurance paid', pt: 'You paid', off: 'Contracted adjustment', courtesy: 'Courtesy', other: 'Other credit', open: 'With insurance', owes: 'You owe'};
  const COLS = [['charge', 'Charge'], ['off', PART.off], ['courtesy', PART.courtesy], ['ins', PART.ins], ['part', 'Your share'], ['pt', PART.pt], ['due', PART.owes]];
  const YOURS = ['part', 'pt', 'due'];                 // the patient's own columns, in a box (owner 2026-12-28)
  const has = (row, k) => row[k] !== undefined && (row[k] !== 0 || k === 'due');
  const money = (row, k, label, box) => {
    const own = box && YOURS.includes(k), top = own && k === YOURS.find(x => has(row, x));      // top: where the box starts on a phone
    return `<td class="n ${k === 'part' ? 'mine' : k}${own ? ' own' : ''}${top ? ' boxtop' : ''}${has(row, k) ? '' : ' nil'}" data-l="${esc(label)}">${has(row, k) ? usd(k === 'off' || k === 'courtesy' ? -row[k] : row[k]) : '–'}</td>`;
  };

  function lines(t) {
    const cols = COLS.filter(([k]) => k === 'charge' || k === 'due' || t.total[k]).map(([k, w]) => [k, (t.labels || {})[k] || w]);      // the server names insurance's column
    const box = cols.some(([k]) => k === 'part'), th = k => box && YOURS.includes(k) ? (k === 'part' ? ' own mine' : ' own') : '';
    return `<h3>Services</h3><table class="t lines"><thead><tr><th>Code</th><th>Description</th>${cols.map(c => `<th class="n${th(c[0])}">${esc(c[1])}</th>`).join('')}</tr></thead>
      <tbody>${t.rows.map(r => `<tr>${r.whole ? `<td></td><td>${esc(r.what)}</td>`
        : `<td class="code">${esc(r.code)}${r.mods ? ` <small>${esc(r.mods)}</small>` : ''}</td><td>${esc(r.what)}${r.units !== 1 ? ` × ${esc(r.units)}` : ''}${r.share ? `<small>${esc(r.share)}</small>` : ''}</td>`}
        ${cols.map(c => money(r, ...c, box)).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><td></td><td>Total</td>${cols.map(c => money(t.total, ...c, box)).join('')}</tr></tfoot></table>`;
  }

  function visit(v) {
    const bar = v.bar.filter(p => p[1] > 0), pay = v.state === 'due' ? `<button class="main" data-pay="${v.n}">Pay ${usd(v.amount)}</button>` : state(v);
    return `<article class="visit" id="visit-${v.n}"><div class="vhead"><div><h2>Visit on ${esc(day(v.day, true))}</h2>
        ${v.payer ? `<p>Billed to ${esc(v.payer)}</p>` : ''}</div><div class="vpay">${pay}</div></div>
      <p class="say" role="status" hidden></p>
      ${note(v)}
      ${v.why ? `<p class="why">${esc(v.why)}</p>` : ''}
      ${v.state === 'paid' && !v.posted ? '<p class="why">Your payment reached us. The table below will show it once it is on your account, usually within a day.</p>' : ''}
      ${bar.length ? `<div class="bar" aria-hidden="true">${bar.map(p => `<i class="${esc(p[0])}" data-w="${p[1]}"></i>`).join('')}</div>
        <ul class="key">${bar.map(p => `<li><i class="sw ${esc(p[0])}"></i>${PART[p[0]] || 'Other'} <b>${usd(p[1])}</b></li>`).join('')}</ul>` : ''}
      ${v.table ? lines(v.table) : '<p class="why">We’re checking the numbers on this invoice. Please call us with any question.</p>'}</article>`;
  }

  // a payment straight from the bank takes days, and the bank can still say no (owner 2026-12-26)
  const note = v => v.state === 'coming' ? `<p class="why">Thank you, you paid from your bank account on ${esc(day(v.coming.day, true))}. That usually takes 3 to 5 business days to clear, and until then the invoice may still show it as owed. There is nothing more to do.</p>`
    : v.returned && v.state === 'due' ? `<p class="why back">Your bank didn’t complete the payment you made on ${esc(day(v.returned, true))}, so this is still open. Please pay again, or call us with any question.</p>` : '';
  const HSA = '<p class="hsa">HSA and FSA cards welcome.</p>';
  const state = v => v.state === 'paid' ? `<span class="state">Paid ${esc(day(v.paid.day))}. Thank you</span>`
    : v.state === 'coming' ? `<span class="state">${usd(v.coming.amount)} on its way</span>` : '<span class="state none">Nothing to pay right now</span>';

  // every invoice on one screen: the total with "Pay all", then a line for each
  const list = r => `<p class="say all" id="allSay" role="status" hidden></p>
    <ul class="invoices">${[...r.visits].sort((a, b) => (b.state === 'due') - (a.state === 'due') || (a.day < b.day ? 1 : -1)).map(v => `<li id="visit-${v.n}">
      <div class="iv"><h2>Visit on ${esc(day(v.day, true))}</h2>${v.payer ? `<p>Billed to ${esc(v.payer)}</p>` : ''}</div>
      ${v.state === 'due' ? `<b class="ia">${usd(v.amount)}</b>` : state(v)}
      <div class="ib"><button class="plain" data-see="${v.n}">See invoice</button>${v.state === 'due' ? `<button class="main" data-pay="${v.n}">Pay ${usd(v.amount)}</button>` : ''}</div>
      <p class="say" role="status" hidden></p>${note(v)}</li>`).join('')}</ul>`;

  function title(t) { $('headline').textContent = t; document.title = t + ' | Lexington Podiatry'; }

  // the copay (or other charges) of one visit: no insurance table, because insurance hasn't been through it yet
  function showCopay(r) {
    const v = r.visits[0];
    at = 0;
    title(r.copay.title);
    $('lead').textContent = r.copay.lead;
    $('bill').innerHTML = `<div class="top"><div><p class="owe"><span>${esc(v.state === 'due' ? r.copay.due : 'Left to pay')}</span><b>${usd(v.amount)}</b></p></div>
        <p class="who"><b>${esc(r.name)}</b></p></div>
      <article class="visit" id="visit-0"><div class="vhead"><div><h2>Visit on ${esc(day(v.day, true))}</h2><p>${esc(r.copay.label)}</p></div>
          <div class="vpay">${v.state === 'due' ? `<button class="main" data-pay="0">Pay ${usd(v.amount)}</button>` : state(v)}</div></div>
        <p class="say" role="status" hidden></p>${note(v)}
        ${r.copay.lines.length > 1 ? `<ul class="asked">${r.copay.lines.map(x => `<li><span>${esc(x[0])}</span><b>${usd(x[1])}</b></li>`).join('')}</ul>` : ''}
        ${r.copay.why ? `<p class="why">${esc(r.copay.why)}</p>` : ''}</article>
      ${v.state === 'due' ? HSA : ''}<section class="tell" id="tell"></section>`;
    $('bill').querySelectorAll('[data-pay]').forEach(b => { b.onclick = () => choose(0, b); });
    drawTell();
  }

  function show(r) {
    bill = r;
    if (r.copay) return showCopay(r);
    title(r.visits.length && r.visits.every(v => v.payer) ? 'Your balance after insurance' : 'Billing statement');
    if (r.visits.length === 1) at = r.visits[0].n;
    const one = at === null ? null : r.visits.find(v => v.n === at), due = r.visits.filter(v => v.state === 'due'), rest = one ? due.filter(v => v !== one) : [];
    if (!one) at = null;
    const owe = one ? one.amount : r.total;
    const also = ((one ? [one] : r.visits).find(v => v.also && v.state === 'due') || {}).also;      // said once, under the invoices
    $('lead').textContent = 'Billed ' + day(r.billed, true) + '. ' + (one ? 'What was charged, what your insurance did, and what is left for you.' : 'One invoice for each visit. Pay them together or one at a time.');
    $('bill').innerHTML = `<div class="top"><div><p class="owe"><span>${one ? (owe > 0 ? 'You owe for this visit' : 'Balance for this visit') : (owe > 0 ? 'You owe in all' : 'Your balance')}</span><b>${usd(owe)}</b></p>
          ${!one && due.length > 1 ? `<button class="main" id="payAll">Pay all ${usd(owe)}</button>` : ''}</div>
        <p class="who"><b>${esc(r.name)}</b></p></div>
      ${one && r.visits.length > 1 ? `<p class="others">${rest.length ? `You have ${rest.length} other open invoice${rest.length > 1 ? 's' : ''}, ${usd(r.total)} in all.` : 'You have other invoices.'}
        <button class="linkish" id="seeAll">${rest.length && owe > 0 ? 'See all and pay together' : 'See all invoices'}</button></p>` : ''}
      ${one ? visit(one) : list(r)}
      ${owe > 0 ? HSA : ''}
      ${also ? `<p class="notice">${esc(also)}</p>` : ''}
      ${one && one.table ? '<p class="links"><button class="linkish" id="pdf">Download this invoice as a PDF</button></p><p class="fix" id="pdfSay" role="status" hidden></p>' : ''}
      <section class="tell" id="tell"></section>`;
    $('bill').querySelectorAll('[data-w]').forEach(el => { el.style.flex = el.dataset.w + ' 1 0'; });
    $('bill').querySelectorAll('[data-pay]').forEach(b => { b.onclick = () => choose(Number(b.dataset.pay), b); });
    $('bill').querySelectorAll('[data-see]').forEach(b => { b.onclick = () => go(Number(b.dataset.see)); });
    if ($('payAll')) $('payAll').onclick = () => choose(null, $('payAll'));
    if ($('seeAll')) $('seeAll').onclick = () => go(null);
    if ($('pdf')) $('pdf').onclick = pdf;
    drawTell();
  }

  function go(n) {
    at = n;
    show(bill);
    $('headline').scrollIntoView({block: 'center'});
  }

  // ---------- writing back ----------
  function drawTell(done) {
    const box = $('tell'), sent = bill.notes.map(n => `<p class="sent">You wrote to us on ${esc(day(n.at))}: ${esc(KINDS[n.kind].toLowerCase())}.${n.answered ? '' : ' We’ll get back to you.'}</p>`).join('');
    box.innerHTML = `<h2>Something to tell us first?</h2>${done ? '<p class="notice">Thank you, we have your message. We’ll reply by email or phone. You don’t need to pay until you hear from us.</p>' : `
      <p class="quiet">It goes straight to our billing desk.</p>${sent}
      <div class="choices">${Object.entries(KINDS).map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === kind}">${t}</button>`).join('')}</div>
      ${kind ? `<label for="words">${{paid: 'When and how did you pay? (optional)', explain: 'What should we explain?', error: 'What looks wrong?'}[kind]}</label>
        <textarea id="words" maxlength="1000">${esc(words)}</textarea><p class="fix" id="tellSay" role="alert" hidden></p>
        <button class="main" id="tellSend">Send to the billing desk</button>` : ''}`}`;
    box.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { words = $('words') ? $('words').value : words; kind = b.dataset.k; drawTell(); $('words').focus(); }; });
    if ($('tellSend')) $('tellSend').onclick = async () => {
      words = $('words').value.trim();
      const say = t => { $('tellSay').hidden = false; $('tellSay').textContent = t; };
      if (kind !== 'paid' && words.length < 3) return say('Please write a few words so we know what to look at.');
      $('tellSend').disabled = true;
      const r = await ask('tell', {kind, words, n: at});
      if (!r.ok) { $('tellSend').disabled = false; return say(r.error); }
      kind = words = '';
      drawTell(true);
    };
  }

  // ---------- paying by card, Google Pay or from a bank account (n: one invoice, null: all of them together) ----------
  const sayOn = (n, text, bad) => {
    const el = (n !== null && $('visit-' + n) || $('bill')).querySelector('.say');
    el.hidden = !text; el.textContent = text || ''; el.classList.toggle('bad', !!bad);
    return el;
  };
  let script;
  const helcim = () => script = script || new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = HELCIM + '/helcim-pay/services/start.js';
    s.onload = () => (window.appendHelcimPayIframe ? ok() : no());
    s.onerror = () => { script = null; s.remove(); no(); };
    document.head.append(s);
  });

  async function reload(n, text) {
    const r = await ask('view');
    if (r.ok) show(r);
    if (text) sayOn(n, text);
  }

  // First the way to pay: a larger balance leads with the bank (a card costs the practice about 3%), and New York wants
  // every patient told, each time and before paying, what using a credit card for a medical bill gives up, and wants them to
  // say they understand (General Business Law 519-a). Our server won't open the card box without that (owner 2026-12-26).
  const owed = n => n === null ? bill.total : bill.visits.find(v => v.n === n).amount;
  function panel(n, html, picks) {
    document.querySelectorAll('.how').forEach(el => el.remove());
    if (!html) return;
    const el = document.createElement('div');
    el.className = 'how';
    el.innerHTML = html;
    sayOn(n, '').after(el);
    Object.entries(picks).forEach(([k, act]) => { const b = el.querySelector(`[data-by=${k}]`); if (b) b.onclick = act; });
    el.querySelector('h3').focus();
    el.scrollIntoView({block: 'nearest'});
  }

  // New York (General Business Law 519-a) asks for this each time a medical bill is paid by credit card.
  const CARD_LINE = 'Paid by credit card, this is no longer medical debt under New York law, and you accept losing its protections on wages, liens, credit reporting and interest. Debit, HSA and FSA cards aren’t affected.';

  function choose(n, button) {
    const way = by => () => { panel(); pay(n, button, by); }, sum = owed(n);
    const lead = bill.bank && bill.bank_first > 0 && sum > bill.bank_first;
    panel(n, `<h3 tabindex="-1">${bill.bank ? `How would you like to pay ${usd(sum)}?` : `Pay ${usd(sum)}`}</h3>
      <div class="choices">${lead ? '<button type="button" class="main" data-by="bank">Pay from my bank account</button><button type="button" class="linkish" data-by="card">Use a card, HSA or FSA instead</button>'
        : `${bill.bank ? '<button type="button" data-by="bank">Bank account</button>' : ''}<button type="button" data-by="card">Card or Google Pay</button>`}</div>
      <p class="fine">${CARD_LINE}</p>`, {bank: way('bank'), card: way('card')});
  }

  async function pay(n, button, by) {
    const label = button.textContent, asked = owed(n), how = {by, agreed: by === 'card'};
    const buttons = [...$('bill').querySelectorAll('[data-pay], #payAll')];          // one payment box at a time
    const back = () => { buttons.forEach(b => { b.disabled = false; }); button.textContent = label; };
    buttons.forEach(b => { b.disabled = true; });
    button.textContent = 'Opening…';
    sayOn(n, '');
    const r = n === null ? await ask('payall', how) : await ask('pay', {n, ...how});
    if (!r.ok) { back(); return sayOn(n, r.error, true); }
    if (r.paid) return reload(n);
    if (r.changed || Math.abs(r.amount - asked) > 0.004) return reload(n, 'The amount changed since you opened this page. Please check it, then press Pay again.');
    const hosted = () => {              // the payment box can't open here: Helcim's own page takes the same payment
      back();
      const el = sayOn(n, 'Please pay on our payment company’s secure page: ');
      const a = document.createElement('a');
      a.href = r.url; a.rel = 'noreferrer'; a.textContent = 'Continue to pay ' + usd(r.amount);
      el.append(a);
    };
    if (!r.token || !r.url.startsWith('https://')) return hosted();
    try { await helcim(); } catch (e) { return hosted(); }
    let done = false;
    const heard = async ev => {
      if (ev.origin !== HELCIM || !ev.data || ev.data.eventName !== 'helcim-pay-js-' + r.token) return;
      const st = ev.data.eventStatus;
      if (st === 'SUCCESS' && !done) {
        done = true;
        window.removeEventListener('message', heard);
        try { window.removeHelcimPayIframe(); } catch (e) { /* already closed */ }
        button.textContent = 'Confirming…';
        for (const wait of [0, 3000, 6000]) {          // Helcim is asked, not this browser
          await new Promise(ok => setTimeout(ok, wait));
          const got = await (n === null ? ask('paidall') : ask('paid', {n}));
          if (got.paid || got.pending) return reload(n);
        }
        buttons.forEach(b => { b.hidden = true; });    // never invite a second payment
        sayOn(n, 'We have your payment and are still recording it, so please don’t pay again.');
      } else if (st === 'ABORTED' && !done) {
        window.removeEventListener('message', heard);
        try { window.removeHelcimPayIframe(); } catch (e) { /* already closed */ }
        back();
        sayOn(n, 'The payment wasn’t accepted and nothing was charged. Please try again or pay another way.', true);
      } else if (st === 'HIDE') {
        try { window.removeHelcimPayIframe(); } catch (e) { /* already closed */ }
        if (!done) { window.removeEventListener('message', heard); back(); }
      }
    };
    window.addEventListener('message', heard);
    button.textContent = 'Payment box open';
    window.appendHelcimPayIframe(r.token, true);
  }

  async function pdf() {
    $('pdf').disabled = true;
    $('pdf').textContent = 'Making the PDF…';
    const r = await ask('pdf', {n: at});
    $('pdf').disabled = false;
    $('pdf').textContent = 'Download this invoice as a PDF';
    $('pdfSay').hidden = r.ok;
    if (!r.ok) { $('pdfSay').textContent = r.error; return; }
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(r.pdf), c => c.charCodeAt(0))], {type: 'application/pdf'}));
    const a = document.createElement('a');
    a.href = url; a.download = `Lexington Podiatry invoice ${bill.visits.find(v => v.n === at).day}.pdf`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  if (!/^[A-Za-z0-9_-]{43}$/.test(KEY)) message('Please open this page from the email', 'Use the button in the email we sent you, or call us at (212) 510-8665.');
  else {
    if (DESK) { title(DESK); $('lead').textContent = 'Enter the patient’s date of birth to see it and pay.'; $('open').textContent = OPEN; }
    $('dobSlot').innerHTML = Birthdate.html('dob', 'Patient’s date of birth', '');
    Birthdate.wire('dob');
    $('gate').hidden = false;
    $('gate').addEventListener('submit', open);
  }
})();
