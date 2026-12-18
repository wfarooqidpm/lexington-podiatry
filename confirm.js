// Confirm a visit (confirm.html). The key comes from the "Confirm my visit" email, after '#' in the address, so it
// never reaches this website. The page asks the practice's booking service what the key would book, shows it, and
// books it only when the patient presses Confirm. Nothing is kept in the browser.
(() => {
  // A page that arrives without its styling looks broken to patients (seen Dec 14 on a pickup link). If a
  // stylesheet of this site didn't load (a dropped request or a stale cached copy), ask for it once more.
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
  const KEY = (location.hash.match(/^#c=([A-Za-z0-9_-]{43})$/) || [])[1];
  const $ = id => document.getElementById(id);
  let timer = null, step = 'peek';

  const show = id => ['loading', 'message', 'review'].forEach(x => { $(x).hidden = x !== id; });
  const asDate = d => new Date(d + 'T12:00:00');
  const longDay = d => asDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const when = v => `${longDay(v.date)} at ${clock(v.time)}`;
  const where = v => v.mode === 'Video Consult'
    ? 'By video. We’ll send your video link before the visit.'
    : 'At the office: 353 Lexington Ave, Room 1502, two blocks from Grand Central.';

  function loading(text) {
    show('loading');
    $('loadingText').textContent = text;
    $('loadingHint').hidden = true;
    const started = Date.now();
    clearInterval(timer);
    timer = setInterval(() => {
      const seconds = (Date.now() - started) / 1000;
      $('bar').value = Math.max(4, 95 * (1 - Math.exp(-seconds / 5)));
      if (seconds > 4) $('loadingHint').hidden = false;
    }, 200);
  }

  function say(title, text, opts) {
    clearInterval(timer);
    show('message');
    $('messageTitle').textContent = title;
    $('messageText').textContent = text;
    $('retry').hidden = !(opts && opts.retry);
    $('messageLink').hidden = !(opts && opts.book);
  }

  function headline(start, word, end) {
    $('headline').replaceChildren(start, Object.assign(document.createElement('em'), { textContent: word }), end);
  }

  async function post(go) {
    const stop = new AbortController();
    const limit = setTimeout(() => stop.abort(), 75000);
    try {
      const r = await fetch(API + '/api/public/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ c: KEY, go }), signal: stop.signal, credentials: 'omit', cache: 'no-store' });
      return await r.json();
    } finally { clearTimeout(limit); }
  }

  function booked(v) {
    if (v.test) {   // a reviewer's "Test Reviewer" request: the patient's screen, nothing booked
      headline('Test ', 'confirmed', '.');
      $('welcome').textContent = 'This was a test request. No time was held and nothing was booked.';
      return say(when(v), where(v));
    }
    headline('You’re ', 'booked', '.');
    $('welcome').textContent = 'We look forward to seeing you.';
    say(when(v), `${where(v)} To change or cancel, please call us.`);
  }

  function refused(out) {
    if (out.reason === 'taken') {
      return say('That time was just taken', 'Someone booked it before it was confirmed. Please pick another time.', { book: true });
    }
    if (out.reason === 'replaced') {
      return say('A newer request replaced this one', 'Please use the newest email we sent, or pick a time again.', { book: true });
    }
    if (out.reason === 'pending') {
      return say('Almost done', 'This visit is being booked right now. Please check again in a minute.', { retry: true });
    }
    if (out.reason === 'unavailable') {
      return say('We couldn’t reach our booking system', 'Please try again in a moment, or call us.', { retry: true });
    }
    say('This link has expired', 'Links last 24 hours, and the time is held for 30 minutes. Please pick a time again.', { book: true });
  }

  async function run() {
    if (!KEY) return say('This link isn’t complete', 'Please open the link from your email again, or pick a time here.', { book: true });
    loading(step === 'go' ? 'Booking your visit…' : 'Finding your visit…');
    let out = null;
    try { out = await post(step === 'go'); } catch (e) { out = null; }
    if (!out) return say('We couldn’t reach our booking system', 'Please try again in a moment, or call us.', { retry: true });
    if (out.ok && out.state === 'confirmed') return booked(out);
    if (!out.ok) return refused(out);
    clearInterval(timer);
    show('review');
    headline(out.first ? `${out.first}, confirm your ` : 'Confirm your ', 'visit', '.');
    $('when').textContent = when(out);
    $('where').textContent = where(out);
    if (out.test) $('welcome').textContent = 'Test request: pressing Confirm books nothing.';
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('go').addEventListener('click', () => { step = 'go'; run(); });
    $('retry').addEventListener('click', run);
    run();
  });
})();
