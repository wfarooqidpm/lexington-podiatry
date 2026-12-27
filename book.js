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
  let data = null, mode = '', day = '', time = '', page = 0, timer = null;   // page = which calendar page is on show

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

  const monthName = m => asDate(m + '-01').toLocaleDateString('en-US', { month: 'long' });
  const PARTS = [['Morning', 0, 12], ['Afternoon', 12, 17], ['Evening', 17, 24]];

  function choice(label, pressed, pick, say) {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(label);
    if (say) b.setAttribute('aria-label', say);
    b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', pick);
    return b;
  }

  const monthTitle = m => `${monthName(m)} ${m.slice(0, 4)}`;
  const dayOfWeek = (m, n) => asDate(`${m}-${String(n).padStart(2, '0')}`).getDay();
  const lastDay = m => new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0).getDate();

  // The first day shown of a month: weeks before the first open day of all are over, so they are left out.
  function startOf(m) {
    const [y, mo, n] = data.days[0].date.split('-').map(Number);
    return m === data.days[0].date.slice(0, 7) ? Math.max(1, n - new Date(y, mo - 1, n).getDay()) : 1;
  }

  // One month to a page, except when the first month is nearly over: then the next one is shown under it.
  function pages() {
    const months = [...new Set(data.days.map(d => d.date.slice(0, 7)))];
    const nearlyOver = lastDay(months[0]) - startOf(months[0]) < 14;
    return nearlyOver && months[1] ? [months.slice(0, 2), ...months.slice(2).map(m => [m])] : months.map(m => [m]);
  }

  // A month as a wall calendar: a day with open times is a button, every other day is a plain grey number.
  function monthGrid(m) {
    const from = startOf(m);
    const cells = Array.from({ length: dayOfWeek(m, from) }, () => document.createElement('span'));
    for (let n = from; n <= lastDay(m); n++) {
      const date = `${m}-${String(n).padStart(2, '0')}`;
      const open = data.days.find(d => d.date === date);
      if (!open) { cells.push(Object.assign(document.createElement('span'), { textContent: n })); continue; }
      const count = `${open.times.length} open time${open.times.length === 1 ? '' : 's'}`;
      cells.push(choice(String(n), date === day, () => {
        if (day !== date) time = '';
        day = date;
        draw();
        $('days').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
        $('timeBlock').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, `${longDay(date)}, ${count}`));
    }
    const grid = Object.assign(document.createElement('div'), { className: 'month' });
    grid.append(...cells);
    return grid;
  }

  function drawCalendar() {
    const all = pages(), shown = all[page];
    $('monthTitle').textContent = monthTitle(shown[0]);
    [['prevMonth', all[page - 1], -1], ['nextMonth', all[page + 1], 1]].forEach(([id, to, step]) => {
      $(id).style.visibility = to ? 'visible' : 'hidden';
      $(id).textContent = !to ? '' : step < 0 ? `‹ ${monthName(to[to.length - 1])}` : `${monthName(to[0])} ›`;
      $(id).onclick = () => { page += step; drawCalendar(); };
    });
    $('days').replaceChildren(...shown.flatMap((m, i) =>
      i ? [Object.assign(document.createElement('h2'), { textContent: monthTitle(m) }), monthGrid(m)] : [monthGrid(m)]));
  }

  function draw() {
    $('modes').replaceChildren(...data.modes.map(m => choice(MODE[m] || m, m === mode, () => { mode = m; draw(); })));
    drawCalendar();
    const picked = data.days.find(d => d.date === day);
    $('timeTitle').textContent = longDay(day);
    $('times').replaceChildren(...PARTS.flatMap(([name, from, to]) => {
      const times = picked.times.filter(t => parseInt(t, 10) >= from && parseInt(t, 10) < to);
      if (!times.length) return [];
      const row = Object.assign(document.createElement('div'), { className: 'part' });
      row.append(...times.map(t => choice(clock(t), t === time, () => {
        const first = !time; time = t; draw();
        if (first) $('who').scrollIntoView({ block: 'start', behavior: 'smooth' });
      })));
      return [Object.assign(document.createElement('h3'), { textContent: name }), row];
    }));
    const ready = Boolean(time && mode);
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
    data = { ...out, days: out.days.filter(d => d.times.length) };
    const q = new URLSearchParams(location.search);
    const asked = { video: 'Video Consult', 'in-person': 'In Person' }[q.get('mode')];
    mode = data.modes.includes(mode) ? mode : (data.modes.includes(asked) ? asked : data.modes[0]);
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
    // The page opens on a day that has times: the one asked for, else the next open one after it, else the first.
    if (!day) day = (data.days.find(d => wantDay && d.date >= wantDay) || data.days[0]).date;
    page = pages().findIndex(p => p.includes(day.slice(0, 7)));
    show('chooser');
    $('notice').hidden = !notice;
    $('notice').textContent = notice || '';
    draw();
    if (time) $('who').scrollIntoView({ block: 'start' });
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
