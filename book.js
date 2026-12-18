// The booking page (book.html). Open times come from the practice's booking service; the visit request goes
// there too, in the body of one POST. Nothing typed here is kept in the browser or put in the address.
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
  const MODE = { 'In Person': 'At the office', 'Video Consult': 'By video' };
  const FIELDS = ['first', 'last', 'dob', 'phone', 'email'];   // dob = the Month / Day / Year boxes (birthdate.js)
  const SAY = { name: 'Please check the name.', dob: 'Please check the date of birth.', phone: 'Please enter a 10-digit phone number.',
    email: 'Please check the email address.', mode: 'Please pick how you’d like to meet.' };
  const $ = id => document.getElementById(id);
  const opened = Date.now();
  let data = null, mode = '', day = '', time = '', timer = null;

  const show = id => ['loading', 'message', 'chooser'].forEach(x => { $(x).hidden = x !== id; });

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

  function say(title, text, retry) {
    clearInterval(timer);
    show('message');
    $('messageTitle').textContent = title;
    $('messageText').textContent = text;
    $('retry').hidden = !retry;
  }

  async function post(path, body) {
    const stop = new AbortController();
    const limit = setTimeout(() => stop.abort(), 75000);
    try {
      const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: stop.signal, credentials: 'omit', cache: 'no-store' });
      return await r.json();
    } finally { clearTimeout(limit); }
  }

  const asDate = d => new Date(d + 'T12:00:00');
  const longDay = d => asDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

  function choice(label, pressed, pick, small) {
    const b = document.createElement('button');
    b.type = 'button';
    if (small) b.appendChild(Object.assign(document.createElement('span'), { textContent: small }));
    b.append(label);
    b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', pick);
    return b;
  }

  function draw() {
    $('modes').replaceChildren(...data.modes.map(m => choice(MODE[m] || m, m === mode, () => { mode = m; draw(); })));
    $('days').replaceChildren(...data.days.map(d => choice(
      asDate(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), d.date === day,
      () => { day = d.date; time = ''; draw(); $('timeBlock').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
      asDate(d.date).toLocaleDateString('en-US', { weekday: 'short' }))));
    const picked = data.days.find(d => d.date === day);
    $('timeBlock').hidden = !picked;
    if (picked) {
      $('timeTitle').textContent = `Pick a time on ${longDay(day)}`;
      $('times').replaceChildren(...picked.times.map(t => choice(clock(t), t === time, () => {
        const first = !time; time = t; draw();
        if (first) $('who').scrollIntoView({ block: 'start', behavior: 'smooth' });
      })));
    }
    const ready = Boolean(picked && time && mode);
    $('who').hidden = !ready;
    $('confirmBar').hidden = !ready;
    if (ready) $('summary').textContent = `${longDay(day)} at ${clock(time)} · ${MODE[mode] || mode}`;
  }

  async function load(notice) {
    loading('Finding open times…');
    let out;
    try { out = await post('/api/public/open', {}); } catch (e) { out = { ok: false }; }
    if (!out.ok) return say('We couldn’t load the times', 'Please try again in a moment, or call us.', true);
    clearInterval(timer);
    data = out;
    const q = new URLSearchParams(location.search);
    const asked = { video: 'Video Consult', 'in-person': 'In Person' }[q.get('mode')];
    mode = data.modes.includes(mode) ? mode : (data.modes.includes(asked) ? asked : '');
    day = data.days.some(d => d.date === day) ? day : '';
    time = '';
    if (!data.days.length) return say('No open times right now', 'Please call us and we’ll find you a time.', false);
    // A link may pick the time already (?date=2026-12-14&time=10:30), e.g. from the site's chat or an AI assistant.
    // Only dates and times travel in the address; the patient still types their details and confirms here.
    const wantDay = q.get('date'), wantTime = q.get('time');
    if (!notice && wantDay && /^\d{4}-\d{2}-\d{2}$/.test(wantDay)) {
      const open = data.days.find(d => d.date === wantDay);
      if (open && open.times.includes(wantTime)) { day = wantDay; time = wantTime; }
      else {
        if (open) day = wantDay;
        notice = 'That time was just taken. Please pick another.';
      }
    }
    show('chooser');
    $('notice').hidden = !notice;
    $('notice').textContent = notice || '';
    draw();
    if (time) $(mode ? 'who' : 'modes').scrollIntoView({ block: 'start' });
  }

  function value(id) { return id === 'dob' ? Birthdate.read('dob').iso : $(id).value.trim(); }

  function check() {
    FIELDS.forEach(f => f !== 'dob' && $(f).removeAttribute('aria-invalid'));
    const born = Birthdate.read('dob', true);
    const bad = FIELDS.find(f => f !== 'dob' && !value(f)) || (born.error ? 'dob' : '') ||
      (value('phone').replace(/\D/g, '').length < 10 ? 'phone' : '') ||
      (!/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(value('email')) ? 'email' : '');
    return bad;
  }

  function wrong(field) {
    const id = { name: 'first', mode: '' }[field] ?? field;
    if (id === 'dob') {
      const born = Birthdate.read('dob', true);
      if (!born.error) Birthdate.read('dob', false);
      $('dob-' + (!$('dob-m').value ? 'm' : !$('dob-d').value ? 'd' : 'y')).focus();
      $('fix').hidden = false;
      $('fix').textContent = born.error || SAY.dob;
      return;
    }
    if (id) { $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); }
    $('fix').hidden = false;
    $('fix').textContent = SAY[field] || (field === 'first' || field === 'last' ? SAY.name : 'Please fill in every box.');
  }

  function done(visit) {
    // The booking service sometimes asks for an email confirmation first (a form filled in very fast or by a tool,
    // such as an AI assistant using this page): then nothing is booked until the patient presses Confirm in it.
    if (visit.confirm === 'email') {
      $('headline').replaceChildren('Check your ', Object.assign(document.createElement('em'), { textContent: 'email' }), '.');
      $('welcome').textContent = 'One more step and you’re booked.';
      return say(`${longDay(visit.date)} at ${clock(visit.time)}`,
        `We emailed you a Confirm button. Press it by ${visit.held_until || 'the time in the email'} and the visit is booked; ` +
        'until then nothing is booked. No email in a few minutes? Please call us.', false);
    }
    $('headline').replaceChildren('Your time is ', Object.assign(document.createElement('em'), { textContent: 'reserved' }), '.');
    $('welcome').textContent = 'We look forward to seeing you.';
    const where = visit.mode === 'Video Consult'
      ? 'By video. We’ll send your video link before the visit.'
      : 'At the office: 353 Lexington Ave, Room 1502.';
    say(`${longDay(visit.date)} at ${clock(visit.time)}`,
      `${where} We’ll email you to confirm. Don’t see it in a few minutes? Search your email for “Lexington Podiatry” and check your Spam or Promotions folder. To change or cancel, please call us.`, false);
  }

  async function confirm() {
    $('fix').hidden = true;
    const bad = check();
    if (bad) return wrong(bad);
    const body = { first: value('first'), last: value('last'), dob: value('dob'), dob_ok: $('dob-baby').checked, sex: $('sex').value,
      phone: value('phone'), email: value('email'), date: day, time, mode, website: $('website').value,
      seconds: (Date.now() - opened) / 1000 };
    $('confirm').disabled = true;
    loading('Booking your visit…');
    let out;
    try { out = await post('/api/public/book', body); } catch (e) { out = null; }
    $('confirm').disabled = false;
    if (!out) return say('We didn’t hear back', 'Your visit may not be booked. Please call us so we can check.', false);
    if (out.ok) return done(out);
    if (out.reason === 'check') { show('chooser'); return wrong(out.field); }
    if (out.reason === 'taken') return load('That time was just taken. Please pick another.');
    if (out.reason === 'busy') return say('Please call us', 'We’ve had several requests with these details today. Call us and we’ll book you.', false);
    return say('We couldn’t book that just now', 'Nothing was booked. Please try again in a moment, or call us.', true);
  }

  Birthdate.wire('dob');
  $('retry').addEventListener('click', () => load());
  $('confirm').addEventListener('click', confirm);
  $('who').addEventListener('submit', e => { e.preventDefault(); confirm(); });
  load();
})();
