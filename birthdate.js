/* Birth date as three typed boxes (Month / Day / Year) instead of the phone's date picker.
 * The picker opened on today's date and buried the year, so patients sent this year as their birth year.
 * Number keypad on phones, 4-digit year, the date read back in words with the age, and plain checks:
 * a real calendar day, not in the future, not over 120 years ago, and a tick to confirm a baby under 1.
 * Used by the booking page (book.js) and Front Door (register.js). Nothing is stored in the browser.
 *   Birthdate.html(id, label, value)  -> markup ('YYYY-MM-DD' value, or '')
 *   Birthdate.wire(id)                -> attach typing behaviour (call once the markup is on the page)
 *   Birthdate.read(id)                -> {iso, error}  iso is '' while incomplete or wrong
 *   Birthdate.check(iso)              -> '' or the reason a date can't be a birth date
 */
(function () {
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return {y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate()}; }
  function age(y, m, d) { var t = today(); return t.y - y - ((t.m < m || (t.m === m && t.d < d)) ? 1 : 0); }

  // '' if iso (YYYY-MM-DD) can be a patient's birth date; otherwise what to tell them.
  function check(iso, babyOk) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!p) return 'Please enter the month, day and 4-digit year.';
    var y = +p[1], m = +p[2], d = +p[3];
    if (m < 1 || m > 12) return 'The month should be 1 to 12.';
    var last = new Date(y, m, 0).getDate();
    if (d < 1 || d > last) return MONTHS[m - 1] + ' has ' + last + ' days' + (m === 2 && d === 29 ? ' in ' + y : '') + '.';
    var t = today();
    if (y > t.y || (y === t.y && (m > t.m || (m === t.m && d > t.d)))) return 'That date hasn’t happened yet. Please check the year.';
    if (age(y, m, d) > 120) return 'Please check the year.';
    if (age(y, m, d) < 1 && !babyOk) return 'baby';
    return '';
  }

  function html(id, label, value) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '') || ['', '', '', ''];
    function box(part, name, ph, len, auto, v) {
      return '<label class="bd-box bd-' + part + '"><span>' + name + '</span><input type="text" id="' + id + '-' + part + '" inputmode="numeric" pattern="[0-9]*" maxlength="' + len +
        '" placeholder="' + ph + '" autocomplete="' + auto + '" value="' + esc(v) + '" aria-describedby="' + id + '-say"></label>';
    }
    return '<fieldset class="bd" id="' + id + '" data-birthdate><legend>' + esc(label || 'Date of birth') + '</legend>' +
      '<div class="bd-boxes">' + box('m', 'Month', 'MM', 2, 'bday-month', p[2]) + box('d', 'Day', 'DD', 2, 'bday-day', p[3]) +
      box('y', 'Year', 'YYYY', 4, 'bday-year', p[1]) + '</div>' +
      '<p class="bd-say" id="' + id + '-say" aria-live="polite"></p>' +
      '<label class="bd-baby" id="' + id + '-babyrow" hidden><input type="checkbox" id="' + id + '-baby"> Yes, the patient is under 1 year old</label></fieldset>';
  }

  function parts(id) {
    var m = $(id + '-m').value.replace(/\D/g, ''), d = $(id + '-d').value.replace(/\D/g, ''), y = $(id + '-y').value.replace(/\D/g, '');
    return {m: m, d: d, y: y, full: !!(m && d && y.length === 4)};
  }
  function iso(p) { return p.full ? p.y + '-' + pad(+p.m) + '-' + pad(+p.d) : ''; }

  // Reads the boxes; show=true also marks them and says what's wrong (on submit).
  function read(id, show) {
    var p = parts(id), v = iso(p), baby = $(id + '-baby').checked;
    var err = !p.m && !p.d && !p.y ? 'Please enter the date of birth.' : (!p.full ? (p.y.length && p.y.length < 4 ? 'Please enter all 4 digits of the year.' : 'Please enter the month, day and 4-digit year.') : check(v, baby));
    if (err === 'baby') err = 'This date makes the patient under 1 year old. If that’s right, tick the box; if not, please fix the year.';
    paint(id, show ? err : '');
    return {iso: err ? '' : v, error: err};
  }

  function paint(id, err) {
    var p = parts(id), v = iso(p), say = $(id + '-say'), fs = $(id);
    var problem = err || (p.full ? check(v, $(id + '-baby').checked) : '');
    $(id + '-babyrow').hidden = !(p.full && check(v, false) === 'baby');
    if (problem === 'baby') problem = 'This date makes the patient under 1 year old. Is that right?';
    fs.classList.toggle('bad', !!problem);
    ['m', 'd', 'y'].forEach(function (k) { $(id + '-' + k).setAttribute('aria-invalid', String(!!err)); });
    if (problem) { say.textContent = problem; say.className = 'bd-say bad'; return; }
    if (p.full) {
      var y = +p.y, m = +p.m, d = +p.d, a = age(y, m, d);
      say.textContent = MONTHS[m - 1] + ' ' + d + ', ' + y + ' · ' + (a < 1 ? 'under 1 year old' : a + (a === 1 ? ' year' : ' years') + ' old');
      say.className = 'bd-say ok';
    } else { say.textContent = ''; say.className = 'bd-say'; }
  }

  function wire(id) {
    var fs = $(id); if (!fs || fs.getAttribute('data-wired')) return; fs.setAttribute('data-wired', '1');
    var order = ['m', 'd', 'y'];
    order.forEach(function (k, i) {
      var el = $(id + '-' + k);
      el.addEventListener('input', function () {
        var digits = el.value.replace(/\D/g, '');
        if (digits !== el.value) el.value = digits;
        // Jump to the next box once this one can't take another digit (a month of 2-9 or a day of 4-9 is complete at once).
        var done = k === 'y' ? false : (digits.length === 2 || (digits.length === 1 && +digits > (k === 'm' ? 1 : 3)));
        if (done && i < 2) { var next = $(id + '-' + order[i + 1]); next.focus(); next.select(); }
        paint(id, '');
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !el.value && i > 0) { var prev = $(id + '-' + order[i - 1]); prev.focus(); }
        if ((e.key === '/' || e.key === '-' || e.key === '.') && i < 2) { e.preventDefault(); if (el.value) $(id + '-' + order[i + 1]).focus(); }
      });
      el.addEventListener('blur', function () { if (k !== 'y' && el.value.length === 1 && +el.value > 0) el.value = '0' + el.value; });
      // A whole date pasted or autofilled into one box ("04/12/1988", "1988-04-12") is spread over the three.
      el.addEventListener('paste', function (e) {
        var t = (e.clipboardData || window.clipboardData).getData('text') || '';
        var a = /^\s*(\d{1,2})[\/.\-\s](\d{1,2})[\/.\-\s](\d{4})\s*$/.exec(t), b = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(t);
        if (!a && !b) return;
        e.preventDefault();
        $(id + '-m').value = pad(+(a ? a[1] : b[2])); $(id + '-d').value = pad(+(a ? a[2] : b[3])); $(id + '-y').value = a ? a[3] : b[1];
        $(id + '-y').focus(); paint(id, '');
      });
    });
    $(id + '-baby').addEventListener('change', function () { paint(id, ''); });
    paint(id, '');
  }

  window.Birthdate = {html: html, wire: wire, read: read, check: function (v) { var e = check(v, true); return e; }};
})();
