/* Front Door in OS3 (register.html, 2026-12-04): the same screens as Front Door v2, served by the practice's
 * own registration service instead of OS2. The link key stays after # (never sent to the website), the
 * patient's birth date opens it, and returning patients whose agreement is already signed only review.
 * No patient data is kept in browser storage. */
var API_URL = ['localhost', '127.0.0.1'].indexOf(location.hostname) >= 0 ? 'http://localhost:8099/api/fd'
  : 'https://shagufta-booking-343259593981.us-east1.run.app/api/fd';
var FDR = (function () {
  'use strict';
  var CLIENT = 'os3-1';
  var IN_NETWORK = ['Medicare', 'Aetna', 'Anthem BCBS', 'Cigna', '1199SEIU', 'TRICARE', 'Curative'];
  // The City of New York employee plan (owner 2026-12-31). It replaced GHI CBP on January 1, 2026; the card carries the
  // UnitedHealthcare and EmblemHealth logos, so patients call it GHI, Emblem or United. We are out of network with it.
  var NYCE = 'NYCE PPO', NYCE_LABEL = 'NYCE PPO (NYC employees, was GHI)';
  // New York State employees. Cards say The Empire Plan; "Empire" alone is the old name of Anthem Blue Cross.
  var NYSHIP = 'NYSHIP Empire Plan', NYSHIP_LABEL = 'NYSHIP (NY State employees)';
  var UHC = 'UnitedHealthcare';
  function namesNyship(s) { return /\bnyship\b|\bempire plan\b|(new york|ny) state.{0,20}employee/i.test(s) && !/\bhmo\b/i.test(s); }
  function namesNyce(s) { return /\bnyce\b|(nyc|new york city|city of new york).{0,20}employee|\bghi\b.{0,20}(cbp|comprehensive benefit)/i.test(s) && !otherGhi(s); }
  function otherGhi(s) { return /not nyce|senior|medicare|medicaid|\bhip\b|\bhmo\b/i.test(s); }
  function maybeNyce(s) { return /\bghi\b|group health inc|emblem|\bumr\b|united\s*health|^uhc\b/i.test(s) && !otherGhi(s) && !namesNyce(s); }
  function plainGhi(s) { return /\bghi\b|group health inc/i.test(s) && maybeNyce(s); }
  var STATES = [["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["DC","District of Columbia"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"],["AS","American Samoa"],["GU","Guam"],["MP","Northern Mariana Islands"],["PR","Puerto Rico"],["VI","U.S. Virgin Islands"],["AA","Armed Forces Americas"],["AE","Armed Forces Europe"],["AP","Armed Forces Pacific"]];
  var CONDITIONS = [['Hypertension','High blood pressure'],['Hyperlipidemia','High cholesterol'],['Diabetes Mellitus Type 1','Diabetes, type 1'],['Diabetes Mellitus Type 2','Diabetes, type 2'],['Prediabetes','Prediabetes'],['Heart Disease','Heart disease'],['Stroke or TIA','Stroke / TIA'],['Peripheral Arterial Disease','Poor circulation (PAD)'],['Peripheral Neuropathy','Neuropathy'],['Blood Clot DVT PE','Blood clot (DVT/PE)'],['Bleeding Disorder','Bleeding or clotting disorder'],['Kidney Disease','Kidney disease'],['Liver Disease','Liver disease'],['Thyroid Disease','Thyroid disease'],['Gout','Gout'],['Rheumatoid Arthritis','Rheumatoid arthritis'],['Osteoarthritis','Osteoarthritis'],['Osteoporosis','Osteoporosis'],['Asthma','Asthma'],['COPD','COPD / emphysema'],['Sleep Apnea','Sleep apnea'],['Cancer','Cancer'],['Pacemaker or Defibrillator','Pacemaker / defibrillator'],['Seizure Disorder','Seizure disorder']];
  var ICON = {
    app: '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10 6h4M10 18h4"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    kb: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></svg>',
    wal: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h2M3 10h18"/></svg>',
    card: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h4M7 11h10"/></svg>',
    tick: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  var V = window.FDVisit2;
  /* Signing also submits the visible personal and insurance answers (gateway FD230_FIELDS). */
  var SIGN_FIELDS = ['firstName','lastName','dob','sex','phone','email','address1','address2','city','state','zip','emergencyName','emergencyPhone',
    'paymentChoice','insuranceAssistanceRequested','insuranceCarrier','charmPracticePayerId','payerId','insurancePlan','memberId','groupId','insuranceCardStatus','photoIdStatus',
    'hasSecondaryInsurance','secondaryCarrier','secondaryMemberId','secondaryGroupId','subscriberIsPatient','subscriberFirstName','subscriberLastName','subscriberDob'];
  var FD = {token: '', dob: '', needSign: true, demo: false, booking: {}, data: {}, agreement: null, signed: false, uploads: [], options: [], queue: Promise.resolve(), screen: '', ins: {}, visit: {i: 0}, read: null, how: '', ink: []};

  /* ---------- small helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function sex(v) { var s = clean(v).toLowerCase(); return s === 'female' || s === 'f' ? 'Female' : s === 'male' || s === 'm' ? 'Male' : ''; }
  function progress(k) { return ((FD.data.sectionProgress || {})[k]) || {}; }
  function submitted(k) { return !!progress(k).submittedAt; }
  function isNew() { var t = clean(FD.booking.patientType).toUpperCase(); return !(t === 'RETURNING' || t === 'FOLLOW UP' || t === 'FOLLOW-UP' || t === 'FOLLOWUP'); }
  function isVirtual() { return /VIDEO|VIRTUAL|TELE/.test(clean(FD.booking.visitMode).toUpperCase()); }
  function first() { return clean(FD.data.firstName || FD.booking.firstName); }
  function stateValue(v) { v = clean(v).toUpperCase(); if (!v) return 'NY'; var hit = STATES.filter(function (s) { return s[0] === v || s[1].toUpperCase() === v; })[0]; return hit ? hit[0] : ''; }
  function total() { return FD.needSign ? 5 : 4; }
  function rid() { return 'save-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- gateway ---------- */
  function post(body, timeout) {
    if (FD.demo && body.action !== 'demo-questions') return Promise.resolve(demoPost(body));
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null, timer;
    return new Promise(function (resolve, reject) {
      timer = setTimeout(function () { var e = new Error('We could not confirm the save yet.'); e.uncertain = true; reject(e); if (controller) controller.abort(); }, timeout || 25000);
      fetch(API_URL, {method: 'POST', headers: {'Content-Type': 'application/json'}, credentials: 'omit', cache: 'no-store',
        body: JSON.stringify(Object.assign({key: FD.token, dob: FD.dob}, body)), signal: controller ? controller.signal : undefined})
        .then(function (r) { return r.json(); })
        .then(function (r) { if (!r.success) { var e = new Error(r.error || 'Could not save yet. Please try again.'); e.definite = true; e.dob = !!r.dob; e.busy = /^Saving is busy/.test(r.error || ''); throw e; } resolve(r); })
        .catch(function (e) { if (!e.definite) e.uncertain = true; reject(e); });
    }).finally(function () { clearTimeout(timer); });
  }
  function getJSON(params) {
    if (FD.demo) return Promise.resolve(demoGet(params));
    return post(params, 20000);
  }
  function remember(res) {
    if (res && res.sectionProgress) FD.data.sectionProgress = Object.assign({}, FD.data.sectionProgress || {}, res.sectionProgress);
    if (res && res.contractSigned) FD.signed = true;
    return res;
  }
  /** Section saves keep the classic page's receipts: a lost response is checked, never blindly replayed. */
  function save(section, data, submit) {
    var run = function () {
      var body = {action: 'section-save', token: FD.token, step: section, submit: !!submit, clientVersion: CLIENT, data: data, uploads: [], requestId: rid(), expectedRevision: String(progress(section).savedAt || '')};
      Object.assign(FD.data, data);
      function attempt(n) {
        return post(body).catch(function (e) {
          if (e.busy && n < 2) return wait(750 * (n + 1)).then(function () { return attempt(n + 1); });
          if (e.uncertain) return post({action: 'save-status', token: FD.token, step: section, requestId: body.requestId}, 10000).then(function (r) { if (r.saved && r.requestId === body.requestId) return r; throw e; }, function () { throw e; });
          throw e;
        });
      }
      return attempt(0).then(remember);
    };
    var p = FD.queue.then(run, run);
    FD.queue = p.catch(function () {});
    return p;
  }
  function upload(file, kind) {
    return toUpload(file, kind).then(function (u) {
      return post({action: 'section-upload', token: FD.token, step: 'insurance', clientVersion: CLIENT, data: {}, uploads: [u]}, 45000).then(function (r) {
        FD.uploads = Array.from(new Set((FD.uploads || []).concat(r.uploadsOnFile || [])));
        return u;
      });
    });
  }
  /** Phone photos and screenshots are shrunk to a readable JPEG under the 4 MB limit. */
  function toUpload(file, kind) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('Choose a picture first.'));
      if (file.type === 'application/pdf') {
        if (file.size > 4 * 1024 * 1024) return reject(new Error('PDF files must be 4 MB or smaller.'));
        var r = new FileReader(); r.onload = function () { resolve({kind: kind, name: file.name, mime: file.type, base64: String(r.result)}); }; r.onerror = function () { reject(new Error('That file could not be read.')); }; r.readAsDataURL(file); return;
      }
      if (!/^image\//.test(file.type)) return reject(new Error('Please choose a picture (JPG or PNG) or a PDF.'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 2000, w = img.naturalWidth, h = img.naturalHeight, scale = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var data = c.toDataURL('image/jpeg', 0.85);
        if (data.length * 0.75 > 4 * 1024 * 1024) return reject(new Error('That picture is too large. Please try a screenshot.'));
        resolve({kind: kind, name: (file.name || 'card').replace(/\.[^.]+$/, '') + '.jpg', mime: 'image/jpeg', base64: data, preview: data});
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('That picture could not be opened. Please try a screenshot (PNG or JPG).')); };
      img.src = url;
    });
  }

  /* ---------- page frame ---------- */
  var ORDER = {dob: 0, welcome: 0, about: 10, contact: 20, insurance: 34, readback: 42, manual: 42, allergies: 48, visit: 52, ai: 84, sign: 92, health: 96, done: 100};
  function hero(kicker, title, lede) {
    $('kicker').textContent = kicker; $('title').innerHTML = title; $('lede').textContent = lede || '';
    $('prog').style.width = (ORDER[FD.screen] || 0) + '%';
    $('back').classList.toggle('hidden', !BACK[FD.screen]);
  }
  function show(name, push) {
    FD.screen = name;
    if (push !== false) try { history.pushState({s: name}, '', location.pathname + location.search + location.hash); } catch (e) {}
    var main = $('main');
    main.innerHTML = (FD.demo ? '<div class="demo">Demo preview: a fictional patient. Nothing is saved or sent.</div>' : '') + '<div class="screen" id="screen"></div>';
    SCREENS[name]($('screen'));
    window.scrollTo(0, 0);
    var h = $('title'); if (h && push !== false) { h.setAttribute('tabindex', '-1'); h.focus({preventScroll: true}); }
  }
  var BACK = {about: 'welcome', contact: 'about', insurance: 'contact', readback: 'insurance', manual: 'insurance', allergies: 'insurance', visit: 'allergies', ai: 'visit', sign: 'ai'};
  function errorNote(el, e) { el.className = 'note bad'; el.textContent = (e && e.message) || 'Something went wrong. Please try again.'; }
  function busy(btn, on, label) { if (!btn) return; if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || 'Saving…'; btn.disabled = true; } else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; } }
  function field(id, label, value, opts) {
    opts = opts || {};
    return '<div class="field"><label for="' + id + '">' + label + (opts.hint ? ' <span>' + opts.hint + '</span>' : '') + '</label><input id="' + id + '" type="' + (opts.type || 'text') + '" value="' + esc(value) + '"' + (opts.auto ? ' autocomplete="' + opts.auto + '"' : '') + (opts.mode ? ' inputmode="' + opts.mode + '"' : '') + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + '></div>';
  }
  function pressGroup(container, attr, onPick) {
    container.addEventListener('click', function (e) {
      var b = e.target.closest('[' + attr + ']'); if (!b || !container.contains(b)) return;
      Array.prototype.forEach.call(container.querySelectorAll('[' + attr + ']'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      onPick(b.getAttribute(attr), b);
    });
  }
  // Birth dates are Month / Day / Year boxes (birthdate.js), not the phone's date picker.
  function dobField(id, label, value) { return '<div class="field">' + Birthdate.html(id, label, value) + '</div>'; }
  function dobValue(id) { return Birthdate.read(id).iso; }
  function invalid(ids) { var firstBad = null; ids.forEach(function (id) { var el = $(id); if (!el) return;
    if (el.hasAttribute('data-birthdate')) { if (Birthdate.read(id, true).error && !firstBad) { firstBad = $(id + '-' + (!$(id + '-m').value ? 'm' : !$(id + '-d').value ? 'd' : 'y')); } return; }
    var bad = !clean(el.value); el.setAttribute('aria-invalid', String(bad)); if (bad && !firstBad) firstBad = el; }); if (firstBad) firstBad.focus(); return !!firstBad; }

  /* ---------- screens ---------- */
  var SCREENS = {};
  SCREENS.welcome = function (el) {
    var name = first();
    hero('Front Door', (name ? 'Hi ' + esc(name) + '. ' : '') + 'You’re booked.<br><em>' + (FD.needSign ? 'Five' : 'Four') + ' quick steps.</em>', 'About 6 minutes. Your answers save as you go, so you can stop and come back with the same link.');
    var steps = [['personal', 'About you', 'Mostly filled in from your booking', '1 min'], ['insurance', 'Insurance', 'A photo, or a screenshot from your app', '1 min'], ['visit', 'What brings you in', 'Allergies, then your main concern', '2–3 min'], ['contract', 'Review & sign', '', '1 min'], ['additional', 'Pharmacy & health', 'Optional: your pharmacy, medications and history', '2 min']].filter(function (s) { return FD.needSign || s[0] !== 'contract'; });
    var done = {personal: submitted('personal'), insurance: submitted('insurance'), visit: submitted('visit'), contract: FD.signed || !FD.needSign, additional: submitted('additional')};
    el.innerHTML = appointmentCard('Your appointment') +
      '<div class="card"><ol class="steps">' + steps.map(function (s, i) { return '<li><span class="n' + (done[s[0]] ? ' done' : '') + '" aria-hidden="true">' + (done[s[0]] ? ICON.tick.replace('<svg', '<svg style="width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:3"') : i + 1) + '</span><span class="t">' + s[1] + (s[2] ? '<small>' + s[2] + '</small>' : '') + '<span class="sr">' + (done[s[0]] ? ' (done)' : '') + '</span></span><span class="m">' + (done[s[0]] ? 'Done' : s[3]) + '</span></li>'; }).join('') + '</ol></div>' +
      '<div class="actions"><button class="btn" id="go">' + (done.personal || done.insurance || done.visit ? 'Continue' : 'Start') + '</button></div>';
    $('go').onclick = function () { show(nextScreen()); };
  };
  /* The pharmacy and health page opens by itself (owner 2026-12-22: the form used to go past it); it can be skipped. */
  function afterSign() { return submitted('additional') ? 'done' : 'health'; }
  function nextScreen() {
    if (!submitted('personal')) return 'about';
    if (!submitted('insurance')) return 'insurance';
    if (!allergiesDone()) return 'allergies';
    if (!submitted('visit')) return 'visit';
    if (!FD.signed && FD.needSign) return 'ai';
    return afterSign();
  }
  function appointmentCard(label) {
    return '<div class="card tint"><div class="label">' + label + '</div><div class="when">' + esc(FD.booking.appointmentDisplay || 'Your appointment') + '</div><div class="muted">' + (isVirtual() ? 'Video visit with Dr. Farooqi' : '353 Lexington Ave, Rm 1502 · 2 blocks from Grand Central') + '</div>' + (isVirtual() ? '' : '<div style="margin-top:6px"><a class="small" href="https://maps.google.com/?q=353+Lexington+Ave+New+York+NY+10016" target="_blank" rel="noopener">Directions</a></div>') + '</div>';
  }

  SCREENS.about = function (el) {
    var d = FD.data, b = FD.booking, s = sex(d.sex) || sex(b.sex);
    hero('Step 1 of ' + total() + ' · part 1 of 2', 'About you', 'We filled in what you gave us when you booked. Please check it.');
    el.innerHTML = '<div class="card">' + field('firstName', 'First name', d.firstName || b.firstName, {auto: 'given-name'}) + field('lastName', 'Last name', d.lastName || b.lastName, {auto: 'family-name'}) +
      dobField('dob', 'Date of birth', d.dob || b.dob) +
      '<div class="field"><div class="lab" id="sexLabel">Sex <span>as listed with your insurance</span></div><div class="pair2" role="group" aria-labelledby="sexLabel" id="sexGroup"><button type="button" class="choice" data-sex="Female" aria-pressed="' + (s === 'Female') + '">Female</button><button type="button" class="choice" data-sex="Male" aria-pressed="' + (s === 'Male') + '">Male</button></div></div></div>' +
      '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Looks right · continue</button></div>';
    var chosen = s;
    Birthdate.wire('dob');
    pressGroup($('sexGroup'), 'data-sex', function (v) { chosen = v; $('sexGroup').removeAttribute('aria-invalid'); });
    $('go').onclick = function () {
      if (invalid(['firstName', 'lastName', 'dob'])) { $('msg').className = 'note bad'; $('msg').textContent = 'Please fill in the highlighted details.'; return; }
      if (!chosen) { $('msg').className = 'note bad'; $('msg').textContent = 'Please choose Female or Male, as listed with your insurance.'; $('sexGroup').querySelector('button').focus(); return; }
      var data = {firstName: clean($('firstName').value), lastName: clean($('lastName').value), dob: dobValue('dob'), sex: chosen};
      Object.assign(FD.data, data);
      save('personal', data, false).catch(function () {});
      show('contact');
    };
  };

  SCREENS.contact = function (el) {
    var d = FD.data, b = FD.booking;
    hero('Step 1 of ' + total() + ' · part 2 of 2', 'How to reach you', '');
    el.innerHTML = '<div class="card">' + field('phone', 'Mobile phone', d.phone || b.phone, {type: 'tel', auto: 'tel', mode: 'tel'}) + field('email', 'Email', d.email || b.email, {type: 'email', auto: 'email'}) + '</div>' +
      '<div class="card"><div class="label">Home address</div>' + addressSourceNote(d) + field('address1', 'Street address', d.address1, {auto: 'address-line1'}) + field('address2', 'Apartment or suite', d.address2, {auto: 'address-line2', hint: 'optional'}) + field('city', 'City', d.city, {auto: 'address-level2'}) +
      '<div class="field"><label for="state">State</label><select id="state" autocomplete="address-level1"><option value="">Select</option>' + STATES.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('') + '</select></div>' +
      field('zip', 'ZIP code', d.zip, {auto: 'postal-code', mode: 'numeric'}) + '</div>' +
      '<div class="card"><div class="label">Emergency contact <span style="text-transform:none;letter-spacing:0;font-weight:400">(optional)</span></div>' + field('emergencyName', 'Name', d.emergencyName) + field('emergencyPhone', 'Phone', d.emergencyPhone, {type: 'tel', mode: 'tel'}) + '</div>' +
      '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Continue</button></div>';
    $('state').value = stateValue(d.state);
    $('go').onclick = function () {
      var msg = $('msg');
      if (invalid(['phone', 'email', 'address1', 'city', 'state', 'zip'])) { msg.className = 'note bad'; msg.textContent = 'Please fill in the highlighted details.'; return; }
      if (clean($('phone').value).replace(/\D/g, '').length < 10) { $('phone').setAttribute('aria-invalid', 'true'); msg.className = 'note bad'; msg.textContent = 'Please enter a 10-digit phone number.'; return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean($('email').value))) { $('email').setAttribute('aria-invalid', 'true'); msg.className = 'note bad'; msg.textContent = 'Please check your email address.'; return; }
      var data = {firstName: first() || clean(FD.data.firstName), lastName: clean(FD.data.lastName || FD.booking.lastName), dob: FD.data.dob || FD.booking.dob, sex: sex(FD.data.sex) || sex(FD.booking.sex),
        phone: clean($('phone').value), email: clean($('email').value), address1: clean($('address1').value), address2: clean($('address2').value), city: clean($('city').value), state: $('state').value, zip: clean($('zip').value),
        emergencyName: clean($('emergencyName').value), emergencyPhone: clean($('emergencyPhone').value)};
      var btn = this; busy(btn, true);
      save('personal', data, true).then(function () { show('insurance'); }).catch(function (e) { busy(btn, false); errorNote(msg, e); });
    };
  };

  /* Address cross-check (2026-11-28): say where a pre-filled address came from, so the patient checks it. */
  function addressSourceNote(d) {
    if (!clean(d.address1) || submitted('personal')) return '';
    var from = clean(d.addressPreloadedFrom).toUpperCase();
    if (from === 'INSURANCE') return '<div class="note warn" style="margin:0 0 14px">We filled in this address from your insurance. Please make sure it’s where you live now.</div>';
    if (from === 'CHARM') return '<div class="note warn" style="margin:0 0 14px">We filled in this address from your records. Please make sure it’s still correct.</div>';
    return '';
  }
  function insuranceOnFile() { var d = FD.data; return clean(d.paymentChoice).toUpperCase() !== 'SELF_PAY' && clean(d.insuranceCarrier) && clean(d.memberId) && clean(d.insuranceCarrier) !== 'Self-pay'; }
  SCREENS.insurance = function (el) {
    var d = FD.data;
    hero('Step 2 of ' + total() + '', 'Insurance', 'Lexington Podiatry is in network with Medicare, Aetna, Anthem BCBS, Cigna, 1199SEIU, TRICARE and Curative. We also accept NYCE PPO and NYSHIP.');
    var onFile = insuranceOnFile() && !FD.ins.changing;
    el.innerHTML = (onFile ? '<div class="card"><div class="label">We have this on file</div><div class="kv"><span>Insurance</span><b>' + esc(d.insuranceCarrier) + '</b></div><div class="kv"><span>Member ID</span><b>' + esc(d.memberId) + '</b></div>' + (d.groupId ? '<div class="kv"><span>Group</span><b>' + esc(d.groupId) + '</b></div>' : '') + (maybeNyce(d.insuranceCarrier) ? '<div class="note warn"><b>Is this the City of New York employee plan?</b> It is called NYCE PPO now, and your card should say so. <button type="button" class="link" id="nowNyce">Yes, update it to NYCE PPO</button></div>' : '') + '<div class="actions"><button class="btn" id="keep">That’s right · continue</button></div><div class="center"><button class="link" id="change">My insurance changed</button></div></div>' : '') +
      (onFile ? '' :
      '<input type="file" id="pick" accept="image/*,application/pdf" class="sr" tabindex="-1">' +
      '<button class="choice icon" id="shot"><span class="ic">' + ICON.app + '</span><span>Screenshot from my insurance app<small>Open your insurer’s app, show your digital ID card, take a screenshot, then choose it here.</small></span></button>' +
      '<button class="choice icon" id="photo"><span class="ic">' + ICON.cam + '</span><span>Photo of my insurance card<small>The front of the card is enough.</small></span></button>' +
      '<button class="choice icon" id="type"><span class="ic">' + ICON.kb + '</span><span>Type it in<small>Choose your plan and add your member ID.</small></span></button>' +
      '<button class="choice icon" id="self"><span class="ic">' + ICON.wal + '</span><span>Pay myself<small>' + esc(cashLine()) + '</small></span></button>' +
      '<div class="center"><button class="link" id="bring">I’ll bring my card to the visit</button></div>') +
      '<div class="note" id="msg" role="status"></div>';
    if (onFile) {
      $('keep').onclick = function () { var btn = this; busy(btn, true); save('insurance', insuranceData({insuranceCardStatus: d.insuranceCardStatus || 'verified'}), true).then(function () { show('allergies'); }).catch(function (e) { busy(btn, false); errorNote($('msg'), e); }); };
      if ($('nowNyce')) $('nowNyce').onclick = function () { FD.ins.changing = true; FD.data.insuranceCarrier = NYCE; FD.data.insurancePlan = ''; show('manual'); };
      $('change').onclick = function () { FD.ins.changing = true; show('insurance', false); };
      return;
    }
    var pick = $('pick');
    $('shot').onclick = function () { pick.removeAttribute('capture'); pick.accept = 'image/*,application/pdf'; pick.click(); };
    $('photo').onclick = function () { pick.setAttribute('capture', 'environment'); pick.accept = 'image/*'; pick.click(); };
    pick.onchange = function () { var f = pick.files && pick.files[0]; if (f) readCard(f); pick.value = ''; };
    $('type').onclick = function () { FD.read = null; show('manual'); };
    $('self').onclick = function () { var btn = this; busy(btn, true, 'Saving…'); save('insurance', {paymentChoice: 'SELF_PAY', insuranceAssistanceRequested: false, insuranceCarrier: 'Self-pay', payerId: '', charmPracticePayerId: '', insurancePlan: '', memberId: '', groupId: '', insuranceCardStatus: 'not_applicable', hasSecondaryInsurance: false}, true).then(function () { show('allergies'); }).catch(function (e) { busy(btn, false); errorNote($('msg'), e); }); };
    $('bring').onclick = function () { var btn = this; busy(btn, true, 'Saving…'); save('insurance', {paymentChoice: 'INSURANCE', insuranceAssistanceRequested: true, insuranceCardStatus: 'bring'}, false).then(function () { show('allergies'); }).catch(function (e) { busy(btn, false); errorNote($('msg'), e); }); };
  };
  function cashLine() { var p = FD.cashPrice || {}; return String(p.status || '').toUpperCase() === 'READY' && p.amount != null && p.amount !== '' ? '$' + Number(p.amount) + ' first visit · procedures are separate' : 'The office will tell you the visit price'; }
  function readCard(file) {
    var msg = $('msg'); msg.className = 'note'; msg.textContent = 'Reading your card securely…';
    Array.prototype.forEach.call(document.querySelectorAll('.choice'), function (b) { b.disabled = true; });
    var stored;
    upload(file, 'insurance_front').then(function (u) {
      stored = u;
      return post({action: 'insurance-analyze', token: FD.token, step: '2', clientVersion: CLIENT, data: {}, uploads: [{kind: u.kind, name: u.name, mime: u.mime, base64: u.base64}]}, 45000).catch(function () { return {extracted: {}}; });
    }).then(function (r) {
      FD.read = {preview: stored.preview || '', x: (r && r.extracted) || {}};
      show('readback');
    }).catch(function (e) {
      Array.prototype.forEach.call(document.querySelectorAll('.choice'), function (b) { b.disabled = false; });
      errorNote(msg, e);
    });
  }
  SCREENS.readback = function (el) {
    var x = (FD.read && FD.read.x) || {};
    hero('Step 2 of ' + total() + '', 'Is this right?', 'We read your card. Fix anything that’s wrong; your picture is saved for our staff either way.');
    el.innerHTML = (FD.read && FD.read.preview ? '<img class="thumb" alt="Your insurance card" src="' + FD.read.preview + '">' : '') + insuranceForm({insuranceCarrier: x.insuranceCarrier, memberId: x.memberId, groupId: x.groupId, insurancePlan: x.insurancePlan}, x.memberId ? '' : 'We couldn’t read every detail. Please fill in what’s missing.') +
      '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Looks right · continue</button></div>';
    bindInsuranceForm('upload');
  };
  SCREENS.manual = function (el) {
    hero('Step 2 of ' + total() + '', 'Your insurance', 'Type it exactly as it appears on your card.');
    el.innerHTML = insuranceForm(FD.data, '') + '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Continue</button></div>';
    bindInsuranceForm(clean(FD.data.insuranceCardStatus) || 'bring');
  };
  function insuranceForm(v, hint) {
    var carrier = clean(v.insuranceCarrier), known = namesNyce(carrier + ' ' + clean(v.insurancePlan)) ? NYCE : namesNyship(carrier + ' ' + clean(v.insurancePlan)) ? NYSHIP : IN_NETWORK.concat(UHC).filter(function (c) { return c.toLowerCase() === carrier.toLowerCase(); })[0];
    return '<div class="card">' + (hint ? '<div class="note warn" style="margin:0 0 14px">' + esc(hint) + '</div>' : '') +
      '<div class="field"><div class="lab" id="carrierLabel">Insurance company</div><div class="chips" role="group" aria-labelledby="carrierLabel" id="carriers">' + IN_NETWORK.concat([NYCE, NYSHIP, UHC, 'Other']).map(function (c) { var on = known ? c === known : (c === 'Other' && !!carrier); return '<button type="button" class="chip" data-carrier="' + esc(c) + '" aria-pressed="' + on + '">' + esc(c === NYCE ? NYCE_LABEL : c === NYSHIP ? NYSHIP_LABEL : c) + '</button>'; }).join('') + '</div></div>' +
      '<div class="field' + (carrier && !known ? '' : ' hidden') + '" id="otherWrap"><label for="otherCarrier">Insurance name on your card</label><input id="otherCarrier" type="text" list="payers" value="' + esc(known ? '' : carrier) + '"><datalist id="payers"></datalist></div>' +
      '<div class="note warn hidden" id="askNyce" style="margin-bottom:14px" role="group" aria-labelledby="askNyceQ"><b id="askNyceQ">Is this the City of New York employee plan?</b><br>It covers City employees, retirees not yet on Medicare, and their families. It was called GHI until 2026 and is now NYCE PPO. The card says NYCE PPO, with the UnitedHealthcare and EmblemHealth logos.<div class="chips" style="margin-top:10px"><button type="button" class="chip" id="isNyce">Yes, NYCE PPO</button><button type="button" class="chip" id="notNyce" aria-pressed="false">No, a different plan</button></div></div>' +
      '<div class="note warn hidden" id="uhc">We are out of network with UnitedHealthcare. We accept the PPO plans.</div>' +
      field('memberId', 'Member ID', v.memberId, {auto: 'off'}) + field('groupId', 'Group number', v.groupId, {hint: 'if on your card'}) + field('insurancePlan', 'Plan name', v.insurancePlan, {hint: 'optional'}) +
      '<label class="check"><input type="checkbox" id="otherHolder"' + (FD.data.subscriberIsPatient === false ? ' checked' : '') + '><span>This insurance is in someone else’s name (a parent or spouse)</span></label>' +
      '<div id="holder" class="' + (FD.data.subscriberIsPatient === false ? '' : 'hidden') + '" style="margin-top:12px">' + field('subscriberFirstName', 'Policyholder first name', FD.data.subscriberFirstName) + field('subscriberLastName', 'Policyholder last name', FD.data.subscriberLastName) + dobField('subscriberDob', 'Policyholder date of birth', FD.data.subscriberDob) + '</div>' +
      '<label class="check"><input type="checkbox" id="second"' + (FD.data.hasSecondaryInsurance ? ' checked' : '') + '><span>I also have a second insurance</span></label>' +
      '<div id="secondWrap" class="' + (FD.data.hasSecondaryInsurance ? '' : 'hidden') + '" style="margin-top:12px">' + field('secondaryCarrier', 'Second insurance company', FD.data.secondaryCarrier) + field('secondaryMemberId', 'Second member ID', FD.data.secondaryMemberId) + '</div>' +
      '</div>';
  }
  function currentCarrier() { var on = document.querySelector('#carriers [aria-pressed=true]'); if (!on) return ''; var c = on.getAttribute('data-carrier'); return c === 'Other' ? clean($('otherCarrier').value) : c; }
  function bindInsuranceForm(cardStatus) {
    loadOptions();
    Birthdate.wire('subscriberDob');
    var saidNo = false;
    function toggle(id, on) { $(id).classList.toggle('hidden', !on); }
    function uhc() {
      var c = currentCarrier();
      toggle('askNyce', c !== NYCE && c !== UHC && maybeNyce(c + ' ' + clean($('insurancePlan').value)));
      toggle('uhc', c !== NYCE && !namesNyship(c) && /united\s*health|^uhc\b/i.test(c));
    }
    function toNyce() { saidNo = false; $('msg').className = 'note'; $('msg').textContent = ''; $('carriers').querySelector('[data-carrier="' + NYCE + '"]').click(); }
    $('isNyce').onclick = toNyce;
    $('notNyce').onclick = function () { saidNo = true; $('msg').className = 'note'; $('msg').textContent = ''; this.setAttribute('aria-pressed', 'true'); };
    $('otherCarrier').addEventListener('change', function () { if (namesNyce(this.value)) toNyce(); });
    pressGroup($('carriers'), 'data-carrier', function (c) { $('otherWrap').classList.toggle('hidden', c !== 'Other'); if (c === 'Other') $('otherCarrier').focus(); uhc(); });
    $('otherCarrier').addEventListener('input', function () { saidNo = false; $('notNyce').setAttribute('aria-pressed', 'false'); uhc(); }); uhc();
    $('otherHolder').onchange = function () { $('holder').classList.toggle('hidden', !this.checked); };
    $('second').onchange = function () { $('secondWrap').classList.toggle('hidden', !this.checked); };
    $('go').onclick = function () {
      var msg = $('msg'), carrier = currentCarrier();
      if (!carrier) { msg.className = 'note bad'; msg.textContent = 'Please choose your insurance company.'; $('carriers').querySelector('button').focus(); return; }
      if (carrier !== NYCE && namesNyce(carrier)) carrier = NYCE;
      if (namesNyship(carrier)) carrier = NYSHIP;
      if (plainGhi(carrier + ' ' + clean($('insurancePlan').value))) {   // GHI alone doesn't say which plan, and the two go to different places
        if (!saidNo) { msg.className = 'note bad'; msg.textContent = 'Please tell us if this is the City of New York employee plan (NYCE PPO).'; $('isNyce').focus(); return; }
        carrier += ' (not NYCE PPO)';
      }
      if (invalid(['memberId'])) { msg.className = 'note bad'; msg.textContent = 'Please enter your member ID.'; return; }
      var other = $('otherHolder').checked;
      if (other && invalid(['subscriberFirstName', 'subscriberLastName', 'subscriberDob'])) { msg.className = 'note bad'; msg.textContent = 'Please add the policyholder’s details.'; return; }
      var data = insuranceData({insuranceCarrier: carrier, memberId: clean($('memberId').value), groupId: clean($('groupId').value), insurancePlan: clean($('insurancePlan').value) || (carrier === NYCE || carrier === NYSHIP ? carrier : ''), insuranceCardStatus: cardStatus,
        subscriberIsPatient: !other, subscriberFirstName: other ? clean($('subscriberFirstName').value) : '', subscriberLastName: other ? clean($('subscriberLastName').value) : '', subscriberDob: other ? dobValue('subscriberDob') : '',
        hasSecondaryInsurance: $('second').checked, secondaryCarrier: $('second').checked ? clean($('secondaryCarrier').value) : '', secondaryMemberId: $('second').checked ? clean($('secondaryMemberId').value) : ''});
      var btn = this; busy(btn, true);
      save('insurance', data, true).then(function () { FD.ins.changing = false; show('allergies'); }).catch(function (e) { busy(btn, false); errorNote(msg, e); });
    };
  }
  function insuranceData(v) {
    var d = Object.assign({paymentChoice: 'INSURANCE', insuranceAssistanceRequested: false, payerId: ''}, {insuranceCarrier: FD.data.insuranceCarrier, memberId: FD.data.memberId, groupId: FD.data.groupId, insurancePlan: FD.data.insurancePlan, charmPracticePayerId: FD.data.charmPracticePayerId}, v);
    if (v.insuranceCarrier !== undefined) {
      var hits = FD.options.filter(function (o) { return o.name.toLowerCase() === clean(v.insuranceCarrier).toLowerCase(); });
      d.charmPracticePayerId = hits.length === 1 ? hits[0].practicePayerId : '';
    }
    return d;
  }
  function loadOptions() {
    if (FD.options.length) return fillOptions();
    getJSON({action: 'insurance-options'}).then(function (r) {
      if (r && r.success && Array.isArray(r.options)) FD.options = r.options.filter(function (o) { return o && typeof o.practicePayerId === 'string' && /^\d{1,40}$/.test(o.practicePayerId) && clean(o.name); }).map(function (o) { return {practicePayerId: o.practicePayerId, name: clean(o.name)}; });
      fillOptions();
    }).catch(function () {});
  }
  function fillOptions() { var l = $('payers'); if (!l) return; var seen = {}; l.innerHTML = FD.options.filter(function (o) { var k = o.name.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; }).map(function (o) { return '<option value="' + esc(o.name) + '">'; }).join(''); }

  /* Allergies are the one health question everyone must answer (owner 2026-12-22); the rest of the health
   * history stays optional, on the last page. */
  function allergiesDone() { return submitted('allergies') || (submitted('additional') && (!!FD.data.noKnownAllergies || !!clean(FD.data.allergies))); }
  SCREENS.allergies = function (el) {
    var d = FD.data, pick = d.noKnownAllergies ? 'no' : clean(d.allergies) ? 'yes' : '';
    hero('Step 3 of ' + total() + ' · part 1 of 2', 'Do you have any allergies?', 'Medicines, latex, adhesive tape, foods or anything else. Dr. Farooqi needs this before treating you.');
    el.innerHTML = '<div class="card"><div class="pair2" role="group" aria-labelledby="title" id="allGroup"><button type="button" class="choice" data-all="no" aria-pressed="' + (pick === 'no') + '">No known allergies</button><button type="button" class="choice" data-all="yes" aria-pressed="' + (pick === 'yes') + '">Yes, I do</button></div>' +
      '<div class="field' + (pick === 'yes' ? '' : ' hidden') + '" id="allWrap" style="margin-top:14px"><label for="allergies">What are you allergic to, and what happens?</label><textarea id="allergies" maxlength="1000" rows="3" placeholder="For example: penicillin, rash">' + esc(d.allergies) + '</textarea></div></div>' +
      '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Continue</button></div>';
    pressGroup($('allGroup'), 'data-all', function (v) { pick = v; $('allWrap').classList.toggle('hidden', v !== 'yes'); $('msg').className = 'note'; $('msg').textContent = ''; if (v === 'yes') $('allergies').focus(); });
    $('go').onclick = function () {
      var btn = this, msg = $('msg'), text = clean($('allergies').value); msg.className = 'note'; msg.textContent = '';
      if (!pick) { msg.className = 'note bad'; msg.textContent = 'Please choose “No known allergies” or “Yes, I do”.'; return; }
      if (pick === 'yes' && !text) { msg.className = 'note bad'; msg.textContent = 'Please tell us what you’re allergic to.'; $('allergies').focus(); return; }
      busy(btn, true, 'Saving…');
      save('allergies', {noKnownAllergies: pick === 'no', allergies: pick === 'no' ? '' : text}, true)
        .then(function () { show(!submitted('visit') ? 'visit' : FD.needSign && !FD.signed ? 'ai' : afterSign()); }).catch(function (e) { busy(btn, false); errorNote(msg, e); });
    };
  };

  /* What brings you in (owner 2026-12-07): the complaint in the patient's own words, then the questions
   * Dr. Farooqi's assistant picks for it, one at a time. Every question is required except the last. */
  SCREENS.visit = function (el) {
    var h = FD.data.visitHistory || {}, st = FD.visit;
    if (!st.loaded) {
      st.loaded = true; st.cc = Number(FD.data.visitHistoryVersion) === 3 ? clean(h.problem) : ''; st.plan = null;
      st.answers = Number(FD.data.visitHistoryVersion) === 3 && h.answers ? JSON.parse(JSON.stringify(h.answers)) : {};
      st.i = 0; st.editing = !st.cc;
    }
    hero('Step 3 of ' + total() + ' · part 2 of 2', 'What brings you in?', 'Please answer every question. It takes about two minutes, and it lets Dr. Farooqi spend your visit on you instead of on paperwork.');
    el.innerHTML = '<div id="vq"></div><div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Continue</button></div>';
    if (st.cc && !st.plan) { plan(st.cc, true); } else drawVisit(false);
    $('go').onclick = function () {
      var msg = $('msg'), btn = this; msg.className = 'note'; msg.textContent = '';
      var left = unanswered();
      if (!st.plan || st.editing) { msg.className = 'note bad'; msg.textContent = 'Please tell us what brings you in, then press Next.'; var c = $('cc'); if (c) c.focus(); return; }
      if (left >= 0) { st.i = left; drawVisit(true); msg.className = 'note bad'; msg.textContent = 'Please answer: ' + st.plan.questions[left].q; return; }
      busy(btn, true, 'Saving…');
      save('visit', visitData(), true).then(function () { show(FD.needSign && !FD.signed ? 'ai' : afterSign()); }).catch(function (e) { busy(btn, false); errorNote(msg, e); });
    };
  };
  function has(v) { return Array.isArray(v) ? v.length > 0 : v != null && clean(v) !== ''; }
  function unanswered() { var qs = (FD.visit.plan || {}).questions || []; for (var j = 0; j < qs.length; j++) if (!qs[j].optional && !has(FD.visit.answers[qs[j].id])) return j; return -1; }
  function visitData() { var st = FD.visit; return {visitHistory: {problem: st.cc, answers: st.answers}, visitHistoryVersion: 3}; }
  var visitTimer;
  function draftVisit() { clearTimeout(visitTimer); visitTimer = setTimeout(function () { if (FD.visit.plan) save('visit', visitData(), false).catch(function () {}); }, 1500); }
  function plan(cc, restoring) {
    var st = FD.visit; st.thinking = true; drawVisit(false);
    post({action: FD.demo ? 'demo-questions' : 'visit-questions', cc: cc}, 45000).then(function (r) {
      st.thinking = false; st.plan = r.plan; st.cc = r.plan.cc; st.editing = false;
      var keep = {}; r.plan.questions.forEach(function (q) { if (has(st.answers[q.id])) keep[q.id] = st.answers[q.id]; }); st.answers = keep;
      var left = unanswered(); st.i = left >= 0 ? left : r.plan.questions.length - 1; st.pending = [];
      drawVisit(true); if (!restoring) draftVisit();
    }).catch(function (e) { st.thinking = false; st.editing = true; drawVisit(false); var msg = $('msg'); if (msg) errorNote(msg, e); });
  }
  function shown(a) { return esc([].concat(a).join(', ')); }
  function drawVisit(glide) {
    var st = FD.visit, box = $('vq'); if (!box) return; var h = '', qs = (st.plan || {}).questions || [];
    if (st.editing || !st.plan) {
      h += '<div class="card' + (glide ? ' glide' : '') + '"><h2 class="q"><label for="cc">In your own words, what’s the main problem?</label></h2>' +
        '<textarea id="cc" maxlength="300" rows="3" placeholder="For example: pain in my left heel for a few months, or an ingrown toenail on my right big toe">' + esc(st.cc) + '</textarea>' +
        (st.thinking ? '<p class="hint" role="status">Reading your answer and picking the right questions… a few seconds.</p>' : '<p class="hint">Say where, and anything else you’d like Dr. Farooqi to know. The next questions skip what you’ve already told us.</p>') +
        '<div class="actions" style="margin-top:10px"><button type="button" class="btn" data-plan="1"' + (st.thinking ? ' disabled' : '') + '>' + (st.thinking ? 'One moment…' : 'Next') + '</button></div></div>';
    } else {
      var rows = ['<button type="button" class="done-row" data-change="1"><span>Main concern</span><b>' + esc(st.cc) + ' · <u>change</u></b></button>'];
      for (var j = 0; j < qs.length; j++) { if (j === st.i || !has(st.answers[qs[j].id])) continue; rows.push('<button type="button" class="done-row" data-back="' + j + '"><span>' + esc(qs[j].q.replace(/\?$|…$/, '')) + '</span><b>' + shown(st.answers[qs[j].id]) + '</b></button>'); }
      h += '<div class="card" style="padding:6px 16px">' + rows.join('') + '</div>';
      var cur = qs[st.i], n = qs.filter(function (q) { return !q.optional; }).length;
      if (cur) {
        var a = st.answers[cur.id], own = cur.multi ? [].concat(a || []).filter(function (x) { return cur.options.indexOf(x) < 0; })[0] : (a != null && cur.options.indexOf(a) < 0 ? a : '');
        h += '<div class="card' + (glide ? ' glide' : '') + '" id="vcur"><div class="label">' + (cur.optional ? 'Last question · optional' : 'Question ' + (st.i + 1) + ' of ' + n) + '</div><h2 class="q" id="qq">' + esc(cur.q) + '</h2>';
        if (cur.text) h += '<textarea id="vtext" aria-labelledby="qq" maxlength="1000" placeholder="Type here, or leave it empty">' + esc(a || '') + '</textarea><div class="actions" style="margin-top:10px"><button type="button" class="btn ghost" data-save="1">' + (has(a) ? 'Save' : 'Nothing else') + '</button></div>';
        else {
          var picked = cur.multi ? [].concat(st.pending.length ? st.pending : (a || [])) : [a];
          h += '<div class="chips" role="group" aria-labelledby="qq">' + cur.options.map(function (o) { return '<button type="button" class="chip" data-o="' + esc(o) + '" aria-pressed="' + (picked.indexOf(o) >= 0) + '">' + esc(o) + '</button>'; }).join('') +
            '<button type="button" class="chip" data-own="1" aria-pressed="' + (!!own || !!st.ownOpen) + '">Something else</button></div>';
          if (own || st.ownOpen) h += '<div class="field" style="margin-top:10px"><label for="vown">In your words</label><input id="vown" type="text" maxlength="200" value="' + esc(own) + '"></div>';
          if (cur.multi) h += '<p class="hint">Choose all that apply.</p>';
          if (cur.multi || own || st.ownOpen) h += '<div class="actions" style="margin-top:10px"><button type="button" class="btn ghost" data-save="1">Next</button></div>';
        }
        h += '</div>';
      } else h += '<div class="note ok">That’s everything. Thank you, Dr. Farooqi will have this before your visit.</div>';
    }
    box.innerHTML = h;
    var go = $('go'); if (go) go.classList.toggle('hidden', !st.plan || !!st.editing || unanswered() >= 0);
    var done = qs.length ? qs.filter(function (q) { return has(st.answers[q.id]); }).length / qs.length : 0; $('prog').style.width = (52 + done * 28) + '%';
    if (glide) { var c = $('vcur') || box.querySelector('.glide'); if (c) { c.scrollIntoView({behavior: 'smooth', block: 'center'}); var t = c.querySelector('h2'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({preventScroll: true}); } } }
    var ccBox = $('cc'); if (ccBox) ccBox.oninput = function () { st.cc = ccBox.value; };
  }
  function nextQuestion() { var st = FD.visit, qs = st.plan.questions; st.pending = []; st.ownOpen = false; var left = unanswered(); st.i = left >= 0 ? left : qs.length - 1; if (left < 0 && has(st.answers[qs[qs.length - 1].id])) st.i = qs.length; drawVisit(true); draftVisit(); }
  document.addEventListener('click', function (e) {
    if (FD.screen !== 'visit') return;
    var b = e.target.closest('#vq [data-plan],#vq [data-change],#vq [data-back],#vq [data-o],#vq [data-own],#vq [data-save]'); if (!b) return;
    var st = FD.visit, q = st.plan && st.plan.questions[st.i], msg = $('msg'); if (msg) { msg.className = 'note'; msg.textContent = ''; }
    if (b.dataset.plan) { var cc = clean(($('cc') || {}).value); if (cc.length < 3 || !/[a-z]{2}/i.test(cc)) { msg.className = 'note bad'; msg.textContent = 'Please tell us in a few words what brings you in.'; $('cc').focus(); return; } st.cc = cc; plan(cc, false); return; }
    if (b.dataset.change) { st.editing = true; drawVisit(true); return; }
    if (b.dataset.back != null) { st.i = +b.dataset.back; st.pending = []; st.ownOpen = false; drawVisit(true); return; }
    if (!q) return;
    if (b.dataset.own) { st.ownOpen = true; drawVisit(false); var f = $('vown'); if (f) f.focus(); return; }
    if (b.dataset.o != null) {
      var o = b.dataset.o;
      if (q.multi) { if (!st.pending.length) st.pending = [].concat(st.answers[q.id] || []).filter(function (x) { return q.options.indexOf(x) >= 0; }); var k = st.pending.indexOf(o); if (k >= 0) st.pending.splice(k, 1); else st.pending.push(o); drawVisit(false); var nb = document.querySelector('#vq [data-o="' + CSS.escape(o) + '"]'); if (nb) nb.focus(); }
      else { st.answers[q.id] = o; st.ownOpen = false; drawVisit(false); setTimeout(nextQuestion, 200); }
      return;
    }
    if (b.dataset.save) {
      if (q.text) { var t = clean($('vtext').value); if (t) st.answers[q.id] = t; else delete st.answers[q.id]; st.i = q.optional ? st.plan.questions.length : st.i; drawVisit(true); draftVisit(); return; }
      var mine = clean(($('vown') || {}).value), pick = q.multi ? (st.pending.length ? st.pending.slice() : [].concat(st.answers[q.id] || []).filter(function (x) { return q.options.indexOf(x) >= 0; })) : [];
      var ans = q.multi ? pick.concat(mine ? [mine] : []) : mine;
      if (!has(ans)) { msg.className = 'note bad'; msg.textContent = q.multi ? 'Please choose at least one, or tap Something else.' : 'Please choose an answer, or type one.'; return; }
      st.answers[q.id] = ans; nextQuestion();
    }
  });

  SCREENS.ai = function (el) {
    var cur = clean(FD.data.aiScribeConsent);
    hero('Step 4 of ' + total() + ' · part 1 of 2', 'AI note-taking', '');
    el.innerHTML = '<div class="card"><p style="margin:0 0 10px;font-size:17px">Dr. Farooqi may use a secure, HIPAA-compliant AI assistant that listens during your visit to help write your medical note.</p><ul class="pts"><li>Dr. Farooqi reviews and signs every note himself.</li><li>It is used only to write your note. Your information is encrypted, handled under HIPAA and protected like the rest of your record. It is never used for advertising or sold.</li><li>It’s your choice. Saying no doesn’t change your care, and you can change your mind at any time, even during the visit.</li></ul></div>' +
      '<div class="card"><div class="lab" id="aiq" style="font-weight:500;margin-bottom:10px">Is that okay with you?</div><div class="pair2" role="group" aria-labelledby="aiq" id="aiGroup"><button type="button" class="choice" data-ai="YES" aria-pressed="' + (cur === 'YES') + '">Yes, that’s fine</button><button type="button" class="choice" data-ai="NO" aria-pressed="' + (cur === 'NO') + '">No, thanks</button></div></div>' +
      '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Continue</button></div><div class="center"><button class="link" id="later">I’d like to ask Dr. Farooqi first</button></div>';
    var chosen = cur;
    pressGroup($('aiGroup'), 'data-ai', function (v) { chosen = v; });
    function next(v) { FD.data.aiScribeConsent = v; save('contract', {aiScribeConsent: v}, false).catch(function () {}); show('sign'); }
    $('go').onclick = function () { if (!chosen) { $('msg').className = 'note bad'; $('msg').textContent = 'Please choose yes or no, or tap “ask Dr. Farooqi first”.'; return; } next(chosen); };
    $('later').onclick = function () { next(''); };
  };

  function fullName() { return [first(), clean(FD.data.lastName || FD.booking.lastName)].join(' ').trim(); }
  /** The box to sign in. Strokes are kept as shares of the box's width (`ink`, only in this page's memory), so
   * turning the phone or going back a screen doesn't lose the signature. */
  function signaturePad(canvas, ink) {
    var g = canvas.getContext('2d'), line = null, INK = '#2B2926', W = 900;
    function stroke(ctx, w) {
      ctx.lineWidth = w * 0.0075; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = INK;
      ink.forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s[0][0] * w, s[0][1] * w);
        if (s.length === 1) ctx.lineTo(s[0][0] * w + 0.1, s[0][1] * w);
        s.forEach(function (p, i) { if (i) ctx.lineTo(p[0] * w, p[1] * w); });
        ctx.stroke();
      });
    }
    function fit() {
      var w = canvas.clientWidth, k = Math.min(3, window.devicePixelRatio || 1); if (!w) return;
      canvas.width = Math.round(w * k); canvas.height = Math.round(canvas.clientHeight * k);
      g.clearRect(0, 0, canvas.width, canvas.height); stroke(g, canvas.width);
    }
    function at(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width]; }
    canvas.onpointerdown = function (e) {
      if (line || e.button > 0) return;
      e.preventDefault(); line = {id: e.pointerId, s: [at(e)]}; ink.push(line.s);
      try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      fit();
    };
    canvas.onpointermove = function (e) { if (!line || e.pointerId !== line.id) return; e.preventDefault(); line.s.push(at(e)); fit(); };
    canvas.onpointerup = canvas.onpointercancel = function (e) { if (line && e.pointerId === line.id) line = null; };
    window.addEventListener('resize', function again() { if (canvas.isConnected) fit(); else window.removeEventListener('resize', again); });
    return {
      fit: fit,
      clear: function () { ink.length = 0; line = null; fit(); },
      /* a tap or a dot isn't a signature */
      signed: function () { var xs = [], n = 0; ink.forEach(function (s) { n += s.length; s.forEach(function (p) { xs.push(p[0]); }); }); return n > 5 && Math.max.apply(null, xs) - Math.min.apply(null, xs) > 0.08; },
      png: function () {
        var c = document.createElement('canvas'), tall = 0;
        ink.forEach(function (s) { s.forEach(function (p) { tall = Math.max(tall, p[1]); }); });
        c.width = W; c.height = Math.min(1100, Math.ceil(tall * W) + 12); stroke(c.getContext('2d'), W);
        return c.toDataURL('image/png');
      }
    };
  }

  SCREENS.sign = function (el) {
    var zocdoc = clean(FD.booking.source).toUpperCase() === 'ZOCDOC', selfPay = clean(FD.data.paymentChoice).toUpperCase() === 'SELF_PAY', ai = clean(FD.data.aiScribeConsent);
    var d = FD.data, med = Object.prototype.hasOwnProperty.call(d, 'medicationHistoryConsent') ? !!d.medicationHistoryConsent : true, tele = Object.prototype.hasOwnProperty.call(d, 'telemedicineConsent') ? !!d.telemedicineConsent : true;
    hero('Step 4 of ' + total() + ' · part 2 of 2', 'Review &amp; sign', 'The important parts, in plain words. The full agreement is below.');
    el.innerHTML = '<div class="card"><ul class="pts">' +
      '<li>We’ll ask you to confirm the evening before. An unconfirmed time may be released to another patient.</li>' +
      '<li>After you confirm, a missed visit without notice has a $50 no-show fee.' + (zocdoc ? ' If you can’t come, please also cancel in Zocdoc.' : '') + '</li>' +
      '<li>You consent to evaluation and treatment by Dr. Farooqi and the staff working under his direction.</li>' +
      (selfPay ? '<li>You’re paying for this visit yourself. Additional services are separate.</li>' : '<li>We bill your insurance. You’re responsible for copays, deductibles and anything your plan doesn’t cover.</li>') +
      '<li>We protect your health information, as described in our privacy notice.</li>' +
      '<li>AI note-taking: <b>' + (ai === 'YES' ? 'yes' : ai === 'NO' ? 'no' : 'ask at the visit') + '</b> · <button type="button" class="link" id="aiChange" style="padding:0;min-height:0">change</button></li></ul>' +
      '<details class="full"><summary>Read the full agreement</summary><div class="agreement" id="agreement"></div></details></div>' +
      '<div class="card"><label class="check"><input type="checkbox" id="med"' + (med ? ' checked' : '') + '><span>Optional: let Dr. Farooqi get my medication history from pharmacies and prescription networks.</span></label>' +
      '<label class="check"><input type="checkbox" id="tele"' + (tele ? ' checked' : '') + '><span>' + (isVirtual() ? 'I consent to this video visit and to telemedicine when appropriate. <b>Required for a video visit.</b>' : 'Optional: I consent to telemedicine (video or phone) when appropriate.') + '</span></label>' +
      '<label class="check"><input type="checkbox" id="sms"' + (clean(d.smsConsent) === 'YES' ? ' checked' : '') + '><span>Optional: I agree to receive text messages from Lexington Podiatry at ' + esc(clean(d.phone || FD.booking.phone) || 'my mobile number') + ' about appointment reminders, forms and replies to my messages. Messaging frequency may vary. Message and data rates may apply. You can opt out any time by texting STOP. For assistance, text HELP or visit our website at <a href="/" target="_blank" rel="noopener">lexingtonpodiatry.nyc</a>. Visit <a href="/privacy" target="_blank" rel="noopener">https://lexingtonpodiatry.nyc/privacy</a> for privacy policy and <a href="/sms-terms" target="_blank" rel="noopener">https://lexingtonpodiatry.nyc/sms-terms</a> for Terms of Service. Not required for care.</span></label></div>' +
      '<div class="card"><label class="check"><input type="checkbox" id="agree"><span>I have read and agree to the Patient Registration, Treatment Consent &amp; Financial Agreement.</span></label>' +
      '<div class="field" style="margin-top:12px"><div class="lab" id="sigLab">Your signature</div>' +
      '<div class="pair2" id="sigHow" role="group" aria-labelledby="sigLab"><button type="button" class="choice" data-how="drawn">Draw it</button><button type="button" class="choice" data-how="typed">Type my name</button></div></div>' +
      '<div class="field" id="sigDraw"><div class="lab" id="padLab">Sign in the box <span>with your finger or mouse</span></div>' +
      '<div class="pad"><canvas id="sigPad" role="img" aria-labelledby="padLab"></canvas><button type="button" class="link" id="sigClear">Clear</button></div></div>' +
      '<div class="field"><label for="sigName" id="sigNameLab"></label><input id="sigName" type="text" autocomplete="name" placeholder="' + esc(fullName()) + '"></div>' +
      '<p class="hint">Signed today, ' + esc(new Date().toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric'})) + '.</p></div>' +
      '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Sign &amp; continue</button></div>';
    var a = FD.agreement, box = $('agreement');
    box.innerHTML = a && Array.isArray(a.sections) ? '<p class="small muted">' + esc(a.title || '') + ' · version ' + esc(a.version || '') + '</p>' + a.sections.map(function (s) { return '<h4>' + esc(s.title) + '</h4>' + (s.paragraphs || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join(''); }).join('') : '<p>Please reload the page to see the agreement.</p>';
    $('aiChange').onclick = function () { show('ai'); };
    var pad = signaturePad($('sigPad'), FD.ink);
    /* Drawn or typed, the patient's choice (Dr. Farooqi, 2026-12-30): keep both. */
    function how(v) {
      FD.how = v; var typed = v === 'typed', input = $('sigName');
      Array.prototype.forEach.call($('sigHow').children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-how') === v)); });
      $('sigDraw').classList.toggle('hidden', typed); input.classList.toggle('sig', typed);
      $('sigNameLab').textContent = typed ? 'Type your full name to sign' : 'Printed name';
      /* a typed name is the signature itself, so it is never filled in for them */
      if (!typed && !clean(input.value)) { input.value = fullName(); input.dataset.filled = '1'; }
      if (typed && input.dataset.filled) input.value = '';
      if (typed) delete input.dataset.filled;
      if (!typed) pad.fit();
    }
    $('sigName').oninput = function () { delete this.dataset.filled; this.removeAttribute('aria-invalid'); };
    $('sigHow').onclick = function (e) { var b = e.target.closest('[data-how]'); if (b) how(b.getAttribute('data-how')); };
    $('sigClear').onclick = function () { pad.clear(); };
    how(FD.how || (window.matchMedia && matchMedia('(pointer:coarse)').matches ? 'drawn' : 'typed'));
    $('go').onclick = function () {
      var msg = $('msg'), name = clean($('sigName').value), drawn = FD.how === 'drawn';
      if (!FD.agreement) { msg.className = 'note bad'; msg.textContent = 'Please reload the page so the agreement is shown before signing.'; return; }
      if (!$('agree').checked) { msg.className = 'note bad'; msg.textContent = 'Please tick the box to agree.'; $('agree').focus(); return; }
      if (isVirtual() && !$('tele').checked) { msg.className = 'note bad'; msg.textContent = 'A video visit needs telemedicine consent.'; $('tele').focus(); return; }
      if (drawn && !pad.signed()) { msg.className = 'note bad'; msg.textContent = 'Please sign in the box, or choose “Type my name”.'; $('sigHow').scrollIntoView({block: 'center'}); return; }
      if (name.length < 2) { $('sigName').setAttribute('aria-invalid', 'true'); msg.className = 'note bad'; msg.textContent = drawn ? 'Please add your printed name.' : 'Please type your full name to sign.'; $('sigName').focus(); return; }
      var data = {};
      SIGN_FIELDS.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(FD.data, k)) data[k] = FD.data[k]; });
      Object.assign(data, {confirmationPolicyAccepted: true, noShowPolicyAccepted: true, privacyAcknowledged: true, treatmentConsent: true, financialPolicyAcknowledged: true, billingAuthorizationAccepted: !selfPay, agreementAccepted: true,
        medicationHistoryConsent: $('med').checked, telemedicineConsent: $('tele').checked, aiScribeConsent: clean(FD.data.aiScribeConsent), smsConsent: $('sms').checked ? 'YES' : 'NO', signatureName: name, signatureType: drawn ? 'drawn' : 'typed'});
      if (drawn) data.signatureImage = pad.png();
      var btn = this; busy(btn, true, 'Signing…'); msg.className = 'note'; msg.textContent = 'Saving your signed agreement…';
      FD.queue.then(function () { return post({action: 'sign-contract', token: FD.token, step: 'contract', submit: true, clientVersion: CLIENT, data: data, uploads: []}, 60000); })
        .then(remember).then(function (r) { if (r.contractSigned) return r; return pollSigned(0); })
        .then(function () { FD.ink = []; show(afterSign()); })
        .catch(function (e) { busy(btn, false); errorNote(msg, e.uncertain ? new Error('We could not confirm your signature yet. Please tap Sign again; you won’t be signed twice.') : e); });
    };
  };
  function pollSigned(n) {
    return wait(5000).then(function () { return post({action: 'contract-status', token: FD.token, step: 'contract', clientVersion: CLIENT, data: {}}, 15000); }).then(function (r) {
      remember(r); if (r.contractSigned) return r;
      if (n < 12 && r.pending) return pollSigned(n + 1);
      throw new Error('Your answers are saved, but the signed agreement isn’t confirmed yet. Please tap Sign again.');
    });
  }

  SCREENS.done = function (el) {
    var name = first(), hasCard = (FD.uploads || []).indexOf('insurance_front') >= 0, selfPay = clean(FD.data.paymentChoice).toUpperCase() === 'SELF_PAY';
    hero('All done', 'You’re ready' + (name ? ', ' + esc(name) : '') + '.', '');
    var healthDone = submitted('additional');
    el.innerHTML = '<div class="tick">' + ICON.tick + '</div>' + appointmentCard('See you') +
      '<div class="card"><div class="label">Please bring</div><ul class="pts"><li>A photo ID</li>' + (selfPay ? '' : '<li>Your insurance card, or your insurer’s app' + (hasCard ? ' (we have your picture on file)' : '') + '</li>') + '</ul></div>' +
      (healthDone ? '<div class="note ok">Thanks, we have your pharmacy and health answers.</div>' : '<div class="card"><div class="label">Optional · about 3 minutes</div><p style="margin:0 0 12px">You skipped your pharmacy, medications and health history. Add them now to save time at check-in.</p><button class="btn ghost" id="health">Add them now</button></div>') +
      '<p class="center muted small">Need to change your time? Call <a href="tel:+12125108665">(212) 510-8665</a>.</p>';
    if (!healthDone) $('health').onclick = function () { show('health'); };
  };

  SCREENS.health = function (el) {
    var d = FD.data, hist = Array.isArray(d.medicalHistory) ? d.medicalHistory : [];
    hero('Step ' + total() + ' of ' + total() + ' · optional', 'Your pharmacy and health', (FD.needSign ? 'Your forms are signed. ' : '') + 'Fill in what you can. Anything you skip, we’ll ask at check-in.');
    function block(id, label, noneLabel, none, value, ph) {
      return '<div class="card"><div class="lab" style="font-weight:500;margin-bottom:8px">' + label + '</div><label class="check"><input type="checkbox" id="' + id + 'None"' + (none ? ' checked' : '') + '><span>' + noneLabel + '</span></label><div id="' + id + 'Wrap" class="' + (none ? 'hidden' : '') + '" style="margin-top:8px"><textarea id="' + id + '" aria-label="' + esc(label) + '" placeholder="' + esc(ph) + '">' + esc(value) + '</textarea></div></div>';
    }
    el.innerHTML = '<div class="card"><div class="lab" style="font-weight:500;margin-bottom:8px">Which pharmacy do you use?</div>' + (d.pharmacy ? '<p style="margin:0 0 10px"><b>' + esc(d.pharmacy) + '</b><br><span class="muted">' + esc(d.pharmacyAddress || '') + '</span></p>' : '') + field('phName', 'Pharmacy name', '', {ph: 'e.g. CVS'}) + field('phZip', 'ZIP code', d.zip, {mode: 'numeric'}) + '<button class="btn ghost" id="phFind" type="button">Find pharmacy</button><div id="phList" style="margin-top:10px"></div></div>' +
      block('medications', 'Medications', 'I don’t take any medications', !!d.noCurrentMedications, d.medications, 'Name and dose, one per line') +
      '<div class="card"><div class="lab" id="pmh" style="font-weight:500;margin-bottom:8px">Do you have any of these?</div><div class="chips" role="group" aria-labelledby="pmh" id="conds">' + CONDITIONS.map(function (c) { return '<button type="button" class="chip" data-cond="' + esc(c[0]) + '" aria-pressed="' + (hist.indexOf(c[0]) >= 0) + '">' + esc(c[1]) + '</button>'; }).join('') + '<button type="button" class="chip" data-none="1" aria-pressed="' + (submitted('additional') && !!d.noMedicalHistory) + '">None of these</button></div>' + field('medicalOther', 'Anything else', d.medicalOther, {hint: 'optional'}).replace('class="field"', 'class="field" style="margin-top:14px"') + '</div>' +
      block('surgicalHistory', 'Past surgeries', 'No past surgeries', !!d.noSurgicalHistory, d.surgicalHistory, 'What and when') +
      '<div class="note" id="msg" role="alert"></div><div class="actions"><button class="btn" id="go">Save and finish</button></div><div class="center"><button class="link" id="skip">Skip for now</button></div>';
    $('skip').onclick = function () { show('done'); };
    ['medications', 'surgicalHistory'].forEach(function (id) { $(id + 'None').onchange = function () { $(id + 'Wrap').classList.toggle('hidden', this.checked); }; });
    $('conds').addEventListener('click', function (e) { var b = e.target.closest('[data-cond]'); if (!b) b = e.target.closest('[data-none]'); if (!b) return; var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on));
      if (on) Array.prototype.forEach.call(this.querySelectorAll(b.hasAttribute('data-none') ? '[data-cond]' : '[data-none]'), function (x) { x.setAttribute('aria-pressed', 'false'); }); });
    var pharmacy = {pharmacy: d.pharmacy || '', pharmacyNpi: d.pharmacyNpi || '', pharmacyPhone: d.pharmacyPhone || '', pharmacyAddress: d.pharmacyAddress || ''}, phPicked = false;
    $('phName').oninput = function () { phPicked = false; };
    $('phFind').onclick = function () {
      var list = $('phList'); list.textContent = 'Searching…';
      getJSON({action: 'pharmacy-search', name: clean($('phName').value), location: clean($('phZip').value), zip: clean($('phZip').value), city: clean(d.city), state: clean(d.state)}).then(function (r) {
        var rows = (r && r.results) || [];
        if (!r || !r.success || !rows.length) { list.textContent = 'No match found. Try another name or ZIP, or leave it: we’ll save the name you typed.'; return; }
        list.innerHTML = rows.slice(0, 8).map(function (x, i) { return '<button type="button" class="choice" data-ph="' + i + '"><b>' + esc(x.name) + '</b><small>' + esc(x.address || '') + (x.phone ? ' · ' + esc(x.phone) : '') + '</small></button>'; }).join('');
        pressGroup(list, 'data-ph', function (i) { var x = rows[+i]; phPicked = true; pharmacy = {pharmacy: x.name || '', pharmacyNpi: x.npi || '', pharmacyPhone: x.phone || '', pharmacyAddress: x.address || ''}; });
      }).catch(function () { list.textContent = 'Pharmacy search isn’t available right now. We’ll save the name you typed.'; });
    };
    $('go').onclick = function () {
      var picked = Array.prototype.map.call(document.querySelectorAll('#conds [data-cond][aria-pressed=true]'), function (b) { return b.getAttribute('data-cond'); });
      var typed = clean($('phName').value); // a pharmacy typed but not picked from the list still counts
      if (typed && !phPicked) pharmacy = {pharmacy: typed, pharmacyNpi: '', pharmacyPhone: '', pharmacyAddress: clean($('phZip').value)};
      var data = Object.assign({noCurrentMedications: $('medicationsNone').checked, medications: $('medicationsNone').checked ? '' : $('medications').value.trim(),
        medicalHistory: picked, noMedicalHistory: $('conds').querySelector('[data-none]').getAttribute('aria-pressed') === 'true' && !picked.length && !clean($('medicalOther').value), medicalOther: clean($('medicalOther').value),
        noSurgicalHistory: $('surgicalHistoryNone').checked, surgicalHistory: $('surgicalHistoryNone').checked ? '' : clean($('surgicalHistory').value)}, pharmacy);
      var btn = this, msg = $('msg');
      if (!Object.keys(data).some(function (k) { return Array.isArray(data[k]) ? data[k].length : !!data[k]; })) { show('done'); return; } // nothing filled in = skipped, never saved as "none"
      busy(btn, true);
      save('additional', data, true).then(function () { show('done'); }).catch(function (e) { busy(btn, false); errorNote(msg, e); });
    };
  };

  /* ---------- start ---------- */
  function load() {
    if (FD.demo) return Promise.resolve(demoLoad());
    function attempt(n) {
      return post({action: 'load'}, 45000).catch(function (e) {
        if (e.definite) throw e;
        if (n === 0) { $('loading') && ($('loading').textContent = 'Still connecting securely. Please keep this page open…'); return wait(1500).then(function () { return attempt(1); }); }
        throw new Error('We couldn’t load your registration. Your appointment is still reserved. Please reload, or call (212) 510-8665.');
      });
    }
    return attempt(0);
  }
  SCREENS.dob = function (el, note) {
    hero('Front Door', 'Welcome.', 'To keep your information private, please enter your date of birth.');
    el.innerHTML = '<form class="card" id="dobForm">' + dobField('dobGate', 'Date of birth', FD.dob) +
      '<div class="note' + (note ? ' bad' : '') + '" id="msg" role="alert">' + esc(note || '') + '</div><div class="actions"><button class="btn" id="go">Continue</button></div></form>';
    Birthdate.wire('dobGate');
    $('dobForm').onsubmit = function (e) {
      e.preventDefault();
      if (invalid(['dobGate'])) return;
      FD.dob = dobValue('dobGate'); var btn = $('go'); busy(btn, true, 'Opening…');
      opened();
    };
  };
  function opened() {
    load().then(function (r) {
      FD.booking = r.booking || {}; FD.data = (r.intake && r.intake.data) || {}; FD.agreement = r.agreement || null; FD.cashPrice = r.cashPrice || null;
      FD.signed = !!(r.intake && r.intake.contractSigned); FD.uploads = (r.intake && r.intake.uploadsOnFile) || [];
      FD.needSign = r.needSign !== false;
      var target = FD.signed && !allergiesDone() ? 'allergies' : (FD.signed || !FD.needSign) && submitted('visit') && allergiesDone() ? 'done' : FD.signed ? 'visit' : 'welcome';
      try { history.replaceState({s: target}, '', location.pathname + location.search + location.hash); } catch (e) {}
      show(target, false);
    }).catch(function (e) {
      if (e.dob) { FD.screen = 'dob'; $('main').innerHTML = '<div class="screen" id="screen"></div>'; SCREENS.dob($('screen'), e.message); return; }
      fatal(e.message);
    });
  }
  function start() {
    var p = new URLSearchParams(location.search);
    FD.demo = p.get('demo') === '1';
    var m = /[#&]r=([A-Za-z0-9_-]{43})/.exec(location.hash);
    FD.token = FD.demo ? 'DEMO' : (m ? m[1] : '');
    if (!FD.demo && !FD.token) { fatal('Please use the Front Door link sent by Lexington Podiatry.'); return; }
    if (FD.demo) { opened(); return; }
    FD.screen = 'dob'; $('main').innerHTML = '<div class="screen" id="screen"></div>'; SCREENS.dob($('screen'));
  }
  function fatal(text) { $('title').textContent = 'We couldn’t open your registration'; $('lede').textContent = ''; $('main').innerHTML = '<div class="card"><p style="margin:0">' + esc(text) + '</p><p class="muted">Your appointment is still reserved. Call <a href="tel:+12125108665">(212) 510-8665</a> if you need help.</p></div>'; }
  window.addEventListener('popstate', function (e) { var s = e.state && e.state.s; if (s && s !== 'dob' && SCREENS[s] && FD.booking.appointmentDisplay) show(s, false); });
  $('back').addEventListener('click', function (e) { e.preventDefault(); if (BACK[FD.screen]) show(BACK[FD.screen]); });

  /* ---------- demo (fictional patient, nothing leaves the page) ---------- */
  function demoLoad() {
    return {success: true, needSign: true, booking: {source: 'WEBSITE', patientType: 'NEW', appointmentDisplay: 'Tuesday, September 15 at 10:00 AM', firstName: 'Alex', lastName: 'Morgan', dob: '1988-04-12', sex: 'Female', phone: '(212) 555-0147', email: 'alex.morgan@example.com', visitMode: 'In Person'},
      intake: {data: {state: 'NY', sectionProgress: {}}, contractSigned: false, uploadsOnFile: []}, cashPrice: {status: 'READY', amount: 120},
      agreement: {version: 'Demo', title: 'Patient Registration, Treatment Consent & Financial Agreement', sections: [{title: 'Demo agreement', paragraphs: ['This preview shows a shortened sample. Nothing entered here is saved or sent to the office.']}]}};
  }
  function demoPost(b) {
    var now = new Date().toISOString(), sp = {};
    if (b.action === 'section-save') sp[b.step] = {savedAt: now, submittedAt: b.submit ? now : ''};
    if (b.action === 'sign-contract') { sp.contract = {savedAt: now, submittedAt: now}; return {success: true, contractSigned: true, sectionProgress: sp}; }
    if (b.action === 'section-upload') return {success: true, uploadsOnFile: ['insurance_front']};
    if (b.action === 'insurance-analyze') return {success: true, extracted: {insuranceCarrier: 'Aetna', memberId: 'W123456789', groupId: '0123456'}};
    return {success: true, saved: true, requestId: b.requestId, sectionProgress: sp};
  }
  function demoGet(p) {
    if (p.action === 'insurance-options') return {success: true, options: [{practicePayerId: '100000000000000001', name: 'Example Health Plan'}]};
    if (p.action === 'pharmacy-search') return {success: true, results: [{name: 'Example Pharmacy', address: '1 Example St, New York, NY 10016', phone: '(212) 555-0100', npi: ''}]};
    return {success: true};
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  return {FD: FD};
})();
