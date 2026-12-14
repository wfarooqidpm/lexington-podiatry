// The invitation visit page (visit.html). The page appears at once from the website while the booking service
// wakes up; the bar is timed from a typical wake-up and finishes when the open times arrive. The private key
// is the part of the address after '#': it is only ever sent to the booking service, in the body of a request.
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
  const KEY = (location.hash.match(/^#v=([A-Za-z0-9_-]{43})$/) || [])[1];
  const COPY = {
    orthotics: ['Orthotics pickup', 'Pick up your ', 'orthotics', 'Your custom pair is ready. Choose a time to come in and we’ll check the fit.'],
    results: ['Results review', 'Let’s go over your ', 'results', 'Choose a time to review them with Dr. Farooqi.'],
    followup: ['Follow-up visit', 'Book your ', 'follow-up', 'Choose a time to see Dr. Farooqi.'],
    reschedule: ['Reschedule', 'Choose a ', 'new time', 'We received a request to change your appointment.'],
  };
  const MODE = { 'In Person': 'At the office', 'Video Consult': 'By video' };
  const $ = id => document.getElementById(id);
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
      $('bar').value = Math.max(4, 95 * (1 - Math.exp(-seconds / 5)));   // quick at first, never "done" early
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

  function headline(kind, first) {
    const [kicker, before, word, welcome] = COPY[kind];
    $('kicker').textContent = kicker;
    const em = document.createElement('em'); em.textContent = word;
    $('headline').replaceChildren(before, em, '.');
    const now = kind === 'reschedule' && data && data.current
      ? ` Your current appointment is ${longDay(data.current.date)} at ${clock(data.current.time)}. It stays booked until you pick a new one.`
      : '';
    $('welcome').textContent = (first && first !== 'there' ? `Hi ${first}, w` + welcome.slice(1) : welcome) + now;
  }

  function booked(visit) {
    const moved = (data && data.kind === 'reschedule') || visit.kind === 'reschedule';
    $('headline').replaceChildren(moved ? 'Your visit is ' : 'You’re ',
      Object.assign(document.createElement('em'), { textContent: moved ? 'moved' : 'booked' }), '.');
    $('welcome').textContent = moved ? 'Your appointment has been moved to the new time. We look forward to seeing you.'
      : 'We look forward to seeing you.';
    const where = visit.mode === 'Video Consult'
      ? 'By video. Our office will send your video link before the visit.'
      : 'At the office: 353 Lexington Ave, Room 1502.';
    say(visit.date ? `${longDay(visit.date)} at ${clock(visit.time)}` : 'Your visit is booked',
      `${visit.date ? where + ' ' : ''}To change or cancel, please call us.`, false);
  }

  function closed(out) {
    if (out.reason === 'booked') return booked(out);
    if (out.reason === 'expired') return say('This link has expired', 'Please call us and we’ll find you a time or send a new link.', false);
    if (out.reason === 'changed') return say('This appointment has already changed', 'Nothing was moved. Please call us and we’ll help you find a time.', false);
    if (out.reason === 'pending') return say('We’re confirming your booking', 'Please don’t book again. Call us and we’ll confirm your time.', false);
    return say('We couldn’t load the times', 'Please try again in a moment, or call us.', true);
  }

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
    $('modeBlock').hidden = data.modes.length < 2;
    $('modes').replaceChildren(...data.modes.map(m => choice(MODE[m] || m, m === mode, () => { mode = m; draw(); })));
    $('days').replaceChildren(...data.days.map(d => choice(
      asDate(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), d.date === day,
      () => { day = d.date; time = ''; draw(); $('timeBlock').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
      asDate(d.date).toLocaleDateString('en-US', { weekday: 'short' }))));
    const picked = data.days.find(d => d.date === day);
    $('timeBlock').hidden = !picked;
    if (picked) {
      $('timeTitle').textContent = `Pick a time on ${longDay(day)}`;
      $('times').replaceChildren(...picked.times.map(t => choice(clock(t), t === time, () => { time = t; draw(); })));
    }
    const ready = Boolean(picked && time && mode);
    $('confirmBar').hidden = !ready;
    if (ready) $('summary').textContent = `${longDay(day)} at ${clock(time)} · ${MODE[mode] || mode}`;
  }

  async function load(notice) {
    loading('Finding open times…');
    let out;
    try { out = await post('/api/open', { v: KEY }); } catch (e) { out = { ok: false }; }
    if (!out.ok) return closed(out);
    clearInterval(timer);
    data = out;
    const was = data.current && data.modes.includes(data.current.mode) ? data.current.mode : '';
    mode = data.modes.length === 1 ? data.modes[0] : (data.modes.includes(mode) ? mode : was);
    day = data.days.some(d => d.date === day) ? day : '';
    time = '';
    headline(data.kind, data.first);
    $('timesNote').textContent = `Times are New York time. Visits are ${data.minutes || 15} minutes.`;
    $('confirm').textContent = data.kind === 'reschedule' ? 'Move my visit' : 'Confirm booking';
    if (!data.days.length) return say('No open times right now', 'Please call us and we’ll find you a time.', false);
    show('chooser');
    $('notice').hidden = !notice;
    $('notice').textContent = notice || '';
    draw();
  }

  async function confirm() {
    const wanted = { v: KEY, date: day, time, mode };
    $('confirm').disabled = true;
    loading('Booking your visit…');
    let out;
    // No answer after sending: it may have been booked, so ask again what the link says instead of resending.
    try { out = await post('/api/book', wanted); } catch (e) { out = null; }
    $('confirm').disabled = false;
    if (!out) return load('We didn’t hear back. If you see times below, your visit was not booked.');
    if (out.ok) return booked(out);
    if (out.reason === 'taken') return load('That time was just taken. Please pick another.');
    if (out.reason === 'same_day') return load('You already have an appointment that day. Pick another day, or call us.');
    if (out.reason === 'unavailable') return load('We couldn’t book that just now. Please try again, or call us.');
    return closed(out);
  }

  $('retry').addEventListener('click', () => load());
  $('confirm').addEventListener('click', confirm);
  if (!KEY) say('Open your invitation link', 'Please use the button in the email we sent you.', false);
  else load();
})();
