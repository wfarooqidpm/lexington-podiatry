// Change or cancel an existing appointment (reschedule.html; ?do=cancel from the confirmation email's Cancel button). Name, birth date and email go to the practice's booking
// service, which emails a private reschedule link to the chart's own address when all three match. The answer
// is the same whether or not they match, so this page never says whether someone is a patient.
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
  const $ = id => document.getElementById(id);
  const opened = Date.now();
  const EMAIL = /^[^@\s]{1,64}@[^@\s]{1,190}\.[A-Za-z]{2,}$/;
  const WANT = new URLSearchParams(location.search).get('do') === 'cancel' ? 'cancel' : '';
  const BUTTON = 'Email me a private link';

  function done(title, text) {
    $('who').hidden = true;
    $('message').hidden = false;
    $('messageTitle').textContent = title;
    $('messageText').textContent = text;
  }

  function fix(text, id) {
    $('fix').hidden = !text;
    $('fix').textContent = text || '';
    ['first', 'last', 'email'].forEach(x => $(x).removeAttribute('aria-invalid'));
    if (id && $(id)) { $(id).setAttribute('aria-invalid', 'true'); $(id).focus(); }
  }

  async function send(e) {
    e.preventDefault();
    const first = $('first').value.trim(), last = $('last').value.trim(), email = $('email').value.trim();
    if (!first || !last) return fix('Please enter the patient’s first and last name.', first ? 'last' : 'first');
    const dob = Birthdate.read('dob');
    if (!dob.iso) return fix(dob.error || 'Please enter the date of birth.', 'dob-m');
    if (!EMAIL.test(email)) return fix('Please enter the email address we have on file.', 'email');
    fix('');
    $('send').disabled = true;
    $('send').textContent = 'Sending…';
    let out = null;
    try {
      const r = await fetch(API + '/api/public/reschedule', { method: 'POST', credentials: 'omit', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ first, last, dob: dob.iso, email, want: WANT, website: $('website').value,
          seconds: (Date.now() - opened) / 1000 }) });
      out = await r.json();
    } catch (err) { out = null; }
    $('send').disabled = false;
    $('send').textContent = BUTTON;
    if (out && out.ok) {
      return done('Check your email',
        'If those details match an upcoming appointment, a private link is on its way to that address. Open it to ' +
        (WANT === 'cancel' ? 'cancel your visit, or pick a new time instead. ' : 'pick a new time, or cancel. ') +
        'Nothing changes until you choose. No email in a few minutes? Check your Spam or Promotions folder, or call us.');
    }
    if (out && out.reason === 'check') return fix('Please check the name, date of birth and email.');
    if (out && out.reason === 'busy') return fix('Too many requests for now. Please call us.');
    fix('We couldn’t send that just now. Please try again in a moment, or call us.');
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (WANT === 'cancel') {
      $('kicker').textContent = 'Cancel';
      $('headline').replaceChildren('Cancel your ', Object.assign(document.createElement('em'), { textContent: 'appointment' }));
      $('lead').textContent = 'Tell us who the appointment is for. We’ll email a private link to the address on file, ' +
        'where you can cancel, or pick a new time instead. Nothing changes until you do.';
    }
    $('dobSlot').innerHTML = Birthdate.html('dob', 'Date of birth', '');
    Birthdate.wire('dob');
    $('who').addEventListener('submit', send);
  });
})();
