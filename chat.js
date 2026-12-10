// "Ask us": the practice's chat on public pages. Answers come from the practice's booking service, which
// replies only from what this website says and can show open times as buttons; a button opens the booking
// page with that time picked, where the visitor enters their details and confirms. The conversation lives
// only in this page's memory (nothing is saved in the browser or put in the address) and is gone on reload.
(() => {
  if (window.__askUs) return;
  window.__askUs = true;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const API = local ? 'http://localhost:8099' : 'https://shagufta-booking-343259593981.us-east1.run.app';
  const PHONE = '(212) 510-8665';
  const STARTERS = ['Do you take my insurance?', 'I’d like to book a visit', 'What are your hours?', 'Where is the office?'];
  const HELLO = 'Hi! I can answer questions about the practice, insurance and hours, and find you an open time.';
  const turns = [];
  let busy = false;

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/chat.css?v=1';
  document.head.appendChild(css);

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const bubble = el('button', 'askus-open');
  bubble.type = 'button';
  bubble.setAttribute('aria-expanded', 'false');
  bubble.setAttribute('aria-controls', 'askus-panel');
  bubble.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v10H9l-5 4z"/></svg><span>Ask us</span>';

  const panel = el('div', 'askus-panel');
  panel.id = 'askus-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Chat with Lexington Podiatry');
  const head = el('div', 'askus-head');
  const title = el('div', 'askus-title');
  title.append(el('b', '', 'Lexington Podiatry'), el('span', '', 'Questions & booking'));
  const close = el('button', 'askus-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close chat');
  close.textContent = '×';
  head.append(title, close);
  const log = el('div', 'askus-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  const form = el('form', 'askus-form');
  const input = el('textarea');
  input.rows = 1;
  input.maxLength = 600;
  input.placeholder = 'Type your question…';
  input.setAttribute('aria-label', 'Your question');
  const send = el('button', 'askus-send', 'Send');
  send.type = 'submit';
  form.append(input, send);
  const note = el('p', 'askus-note', 'Please don’t share personal or medical details here. Emergency? Call 911.');
  panel.append(head, log, form, note);
  document.body.append(bubble, panel);

  const asDate = d => new Date(d + 'T12:00:00');
  const clock = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const scroll = () => { log.scrollTop = log.scrollHeight; };

  function say(who, text) {
    const m = el('div', `askus-msg askus-${who}`, text);
    log.appendChild(m);
    scroll();
    return m;
  }

  function times(list, matched) {
    if (!list.length) return say('bot', `I couldn’t find an open time online. Please call ${PHONE} and we’ll fit you in.`);
    const box = el('div', 'askus-times');
    if (!matched) box.appendChild(el('p', '', 'Nothing open then. Here are the soonest times:'));
    let last = '';
    list.forEach(t => {
      if (t.date !== last) {
        last = t.date;
        box.appendChild(el('p', 'askus-day', asDate(t.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })));
      }
      const a = el('a', 'askus-time', clock(t.time));
      a.href = t.url;
      box.appendChild(a);
    });
    const more = el('a', 'askus-more', 'See all open times');
    more.href = '/booking';
    box.appendChild(more);
    log.appendChild(box);
    scroll();
  }

  function starters() {
    const box = el('div', 'askus-starters');
    STARTERS.forEach(s => {
      const b = el('button', '', s);
      b.type = 'button';
      b.addEventListener('click', () => { box.remove(); ask(s); });
      box.appendChild(b);
    });
    log.appendChild(box);
  }

  async function ask(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    send.disabled = true;
    log.querySelector('.askus-starters')?.remove();
    say('me', text);
    turns.push({ role: 'user', text });
    const wait = say('bot askus-wait', '');
    wait.innerHTML = '<i></i><i></i><i></i>';
    let out;
    const stop = new AbortController();
    const limit = setTimeout(() => stop.abort(), 60000);
    try {
      const r = await fetch(API + '/api/public/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: turns.slice(-12) }), signal: stop.signal, credentials: 'omit', cache: 'no-store' });
      out = await r.json();
    } catch (e) { out = null; }
    clearTimeout(limit);
    wait.remove();
    const reply = (out && out.reply) || `Sorry, I can’t answer right now. Please call ${PHONE} or book online.`;
    say('bot', reply);
    turns.push({ role: 'model', text: reply });
    if (out && out.asked_times) times(out.times || [], out.matched !== false);
    busy = false;
    send.disabled = false;
  }

  function open(yes) {
    panel.hidden = !yes;
    bubble.hidden = yes;
    bubble.setAttribute('aria-expanded', String(yes));
    if (yes) {
      if (!log.children.length) { say('bot', HELLO); starters(); }
      input.focus();
    } else bubble.focus();
  }

  function place() {   // sit above the phone booking bar when a page has one
    const bar = document.querySelector('.mobile-bar');
    const h = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty('--askus-lift', `${Math.round(h)}px`);
  }

  bubble.addEventListener('click', () => open(true));
  close.addEventListener('click', () => open(false));
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  form.addEventListener('submit', e => { e.preventDefault(); const t = input.value; input.value = ''; input.style.height = ''; ask(t); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  input.addEventListener('input', () => { input.style.height = ''; input.style.height = Math.min(input.scrollHeight, 110) + 'px'; });
  addEventListener('resize', place);
  place();
})();
