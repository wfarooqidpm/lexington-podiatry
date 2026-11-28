/* Front Door visit questions (owner-approved redesign, 2026-11-28).
 * One question set per chief complaint, NLDOCAT order. Only the complaint is
 * required (owner decision 2026-11-12); every other answer is optional and
 * nothing is pre-selected. The subjective paragraph is built only from what the
 * patient chose, never inferred. Clinical wording is Dr. Farooqi's to revise. */
(function (root) {
  var SIDE = {id: 'side', q: 'Which foot?', o: ['Left', 'Right', 'Both'], n: 'L'};
  var DUR = {id: 'duration', q: 'How long has this been going on?', o: ['Less than a week', '1–4 weeks', '1–3 months', '3–12 months', 'More than a year'], n: 'D'};
  var ONSET = {id: 'onset', q: 'How did it start?', o: ['Gradually', 'Suddenly', 'After an injury', 'After new shoes or activity', 'Not sure'], n: 'O'};
  var COURSE = {id: 'course', q: 'Since it started, is it…', o: ['Getting worse', 'About the same', 'Getting better', 'Comes and goes'], n: 'O'};
  var SEV = {id: 'severity', q: 'How bad is it at its worst?', o: ['Mild', 'Moderate', 'Severe'], n: 'C'};
  var TOE = {id: 'toe', q: 'Which toe?', o: ['Big toe', '2nd', '3rd', '4th', '5th (little)', 'Several'], m: true, n: 'L'};
  var MORE = {id: 'other', q: 'Anything else Dr. Farooqi should know?', text: true, n: ''};
  function multi(id, q, o, n) { return {id: id, q: q, o: o, m: true, n: n}; }
  function one(id, q, o, n) { return {id: id, q: q, o: o, n: n}; }

  var SETS = {
    'Heel pain': [SIDE, multi('loc', 'Where on the heel?', ['Bottom of the heel', 'Back of the heel', 'Inside of the heel', 'Outside of the heel', 'Into the arch'], 'L'), DUR, ONSET,
      multi('char', 'What does it feel like?', ['Sharp or stabbing', 'Dull ache', 'Burning', 'Throbbing', 'Tingling or numb'], 'C'),
      multi('when', 'When does it hurt most?', ['First steps in the morning', 'After sitting', 'End of the day', 'During exercise', 'At night'], 'A'),
      multi('worse', 'What makes it worse?', ['Standing a long time', 'Walking or running', 'Barefoot or flat shoes', 'Stairs', 'Hard floors'], 'A'),
      multi('better', 'What makes it better?', ['Rest', 'Ice', 'Supportive shoes', 'Stretching', 'Anti-inflammatory pills', 'Nothing helps'], 'T'),
      multi('tried', 'What have you tried?', ['Stretching', 'Insoles or orthotics', 'New shoes', 'Anti-inflammatory pills', 'Night splint', 'Injection', 'Physical therapy', 'Nothing yet'], 'T'), COURSE, SEV, MORE],
    'Ingrown toenail': [SIDE, TOE, one('edge', 'Which edge of the nail?', ['Inside edge (toward the other foot)', 'Outside edge', 'Both edges'], 'L'), DUR,
      multi('looks', 'What do you notice?', ['Redness', 'Swelling', 'Pus or drainage', 'Bleeding', 'Extra tissue at the edge', 'Pain only'], 'C'),
      one('before', 'Has this happened before?', ['First time', 'It keeps coming back', 'I had a nail procedure before'], 'O'),
      multi('worse', 'What makes it worse?', ['Shoes', 'Pressure or touch', 'Walking', 'Sports'], 'A'),
      multi('tried', 'What have you tried?', ['Soaking', 'Cutting it myself', 'Nail salon', 'Antibiotic', 'Cotton or floss under the nail', 'Nothing yet'], 'T'), COURSE, SEV, MORE],
    'Fungal toenail': [SIDE, TOE, DUR,
      multi('looks', 'What do the nails look like?', ['Thick', 'Yellow or brown', 'Crumbly', 'Lifting from the skin', 'White spots'], 'C'),
      multi('symptoms', 'Do they bother you?', ['Painful in shoes', 'Hard to trim', 'Embarrassing', 'Smell', 'Not painful'], 'C'),
      multi('tried', 'What have you tried?', ['Polish or cream from the pharmacy', 'Prescription topical', 'Prescription pills', 'Laser', 'Nothing yet'], 'T'), COURSE, MORE],
    'Loose toenail': [SIDE, TOE, one('how', 'What happened?', ['Injury or stubbed', 'Something dropped on it', 'Running or sports', 'No injury', 'Not sure'], 'O'), DUR,
      multi('looks', 'What do you notice?', ['Dark under the nail', 'Nail lifting', 'Nail partly off', 'Bleeding', 'Pain'], 'C'),
      multi('tried', 'What have you tried?', ['Taped it', 'Trimmed it', 'Antibiotic', 'Nothing yet'], 'T'), SEV, MORE],
    'Painful callus': [SIDE, multi('loc', 'Where is it?', ['Ball of the foot', 'Heel', 'Side of the big toe', 'Tip of a toe', 'Top of a toe', 'Between toes'], 'L'), DUR,
      multi('char', 'What do you notice?', ['Thick hard skin', 'Painful to walk on', 'Cracks', 'Bleeding', 'A hard core in the centre'], 'C'),
      multi('worse', 'What makes it worse?', ['Walking', 'Certain shoes', 'Barefoot', 'Standing a long time'], 'A'),
      multi('tried', 'What have you tried?', ['Filing it', 'Pads', 'Pedicure', 'Medicated (acid) pads', 'Nothing yet'], 'T'), SEV, MORE],
    'Skin lesion': [SIDE, multi('loc', 'Where is it?', ['Bottom of the foot', 'Top of the foot', 'Toe', 'Heel', 'Between toes'], 'L'), DUR,
      multi('looks', 'What does it look like?', ['Rough bump', 'Tiny black dots', 'Spreading or more than one', 'Changing colour or size', 'Bleeds easily', 'Itchy or scaly'], 'C'),
      multi('worse', 'Is it painful?', ['When squeezed', 'When walking', 'Not painful'], 'A'),
      multi('tried', 'What have you tried?', ['Wart remover from the pharmacy', 'Freezing', 'Duct tape', 'Cream', 'Nothing yet'], 'T'), COURSE, MORE],
    'Foot pain': [SIDE, multi('loc', 'Where does it hurt?', ['Toes', 'Ball of the foot', 'Arch', 'Top of the foot', 'Outside of the foot', 'Heel', 'Ankle'], 'L'), DUR, ONSET,
      multi('char', 'What does it feel like?', ['Sharp', 'Dull ache', 'Burning', 'Tingling or numb', 'Throbbing'], 'C'),
      multi('worse', 'What makes it worse?', ['Walking', 'Standing', 'Certain shoes', 'Exercise', 'At rest or at night'], 'A'),
      multi('better', 'What makes it better?', ['Rest', 'Ice', 'Supportive shoes', 'Anti-inflammatory pills', 'Nothing helps'], 'T'),
      multi('tried', 'What have you tried?', ['Insoles or orthotics', 'New shoes', 'Anti-inflammatory pills', 'Brace', 'Physical therapy', 'Nothing yet'], 'T'), COURSE, SEV, MORE],
    'Foot fracture / suspected fracture': [SIDE, multi('loc', 'Where?', ['Toe', 'Top of the foot', 'Outside of the foot', 'Ankle', 'Heel'], 'L'),
      one('how', 'How did it happen?', ['Twisted or rolled it', 'Dropped something on it', 'Stubbed it', 'Fall', 'No injury I remember'], 'O'),
      one('since', 'When did it happen?', ['Today', '1–3 days ago', 'About a week ago', 'Longer'], 'D'),
      one('walk', 'Can you walk on it?', ['Yes, normally', 'Yes, with pain', 'Barely', 'No'], 'C'),
      multi('seen', 'Has anything been done yet?', ['X-ray', 'Seen in urgent care or ER', 'Boot or splint', 'Crutches', 'Nothing yet'], 'T'),
      multi('looks', 'What do you notice?', ['Swelling', 'Bruising', 'Looks out of place', 'Numbness'], 'C'), SEV, MORE],
    'Painful bunion': [SIDE, multi('loc', 'Which bump?', ['Big toe joint', 'Little toe side (tailor’s bunion)'], 'L'), DUR,
      multi('char', 'What do you notice?', ['Pain at the bump', 'Redness', 'Swelling', 'Stiff big toe', 'Numbness', 'Toes crossing'], 'C'),
      multi('worse', 'What makes it worse?', ['Tight or narrow shoes', 'Heels', 'Walking', 'Exercise'], 'A'),
      multi('better', 'What makes it better?', ['Wide shoes', 'Padding', 'Rest', 'Anti-inflammatory pills', 'Nothing helps'], 'T'),
      multi('tried', 'What have you tried?', ['Wider shoes', 'Bunion pads', 'Toe spacers', 'Orthotics', 'Injection', 'Nothing yet'], 'T'), COURSE, SEV, MORE],
    'Painful hammertoe': [SIDE, TOE, DUR,
      multi('char', 'What do you notice?', ['Corn on top of the toe', 'Pain in shoes', 'Toe is stiff', 'Toe rubs another toe', 'Toe is curling more'], 'C'),
      multi('worse', 'What makes it worse?', ['Shoes', 'Walking', 'Exercise'], 'A'),
      multi('tried', 'What have you tried?', ['Pads', 'Toe sleeves', 'Wider shoes', 'Trimming the corn', 'Nothing yet'], 'T'), COURSE, SEV, MORE],
    'Underlapping / overlapping toe': [SIDE, TOE, DUR,
      multi('char', 'What do you notice?', ['Toe sits over its neighbour', 'Toe sits under its neighbour', 'Rubbing or corn', 'Pain in shoes', 'Nail problems from rubbing'], 'C'),
      multi('tried', 'What have you tried?', ['Toe spacers', 'Taping', 'Wider shoes', 'Nothing yet'], 'T'), COURSE, MORE],
    'Ankle sprain': [SIDE, one('how', 'How did it happen?', ['Rolled outward', 'Rolled inward', 'Twisted', 'Fall', 'Sports'], 'O'),
      one('since', 'When did it happen?', ['Today', '1–3 days ago', 'About a week ago', 'Weeks ago', 'Happens over and over'], 'D'),
      multi('char', 'What do you notice?', ['Swelling', 'Bruising', 'Ankle feels unstable', 'Popping or clicking', 'Numbness'], 'C'),
      one('walk', 'Can you walk on it?', ['Yes, normally', 'Yes, with pain', 'Barely', 'No'], 'C'),
      multi('tried', 'What have you done so far?', ['Rest and ice', 'Brace or wrap', 'Crutches', 'X-ray', 'Seen in urgent care or ER', 'Nothing yet'], 'T'), COURSE, SEV, MORE],
    'Leg cramping': [SIDE, multi('loc', 'Where do you cramp?', ['Calf', 'Foot or arch', 'Toes', 'Thigh'], 'L'), DUR,
      multi('when', 'When does it happen?', ['At night', 'While walking (eases with rest)', 'During exercise', 'At rest'], 'A'),
      multi('char', 'Anything else in your legs?', ['Numbness or tingling', 'Cold feet', 'Swelling', 'Colour changes', 'Wounds that heal slowly'], 'C'),
      multi('better', 'What helps?', ['Stretching', 'Walking it off', 'Rest', 'Water or electrolytes', 'Nothing helps'], 'T'), COURSE, MORE],
    'Blister': [SIDE, multi('loc', 'Where is it?', ['Heel', 'Toe', 'Ball of the foot', 'Arch', 'Side of the foot'], 'L'),
      one('since', 'When did it appear?', ['Today', '1–3 days ago', 'About a week ago', 'Longer'], 'D'),
      one('how', 'What caused it?', ['New shoes', 'Long walk or run', 'Sports', 'Not sure'], 'O'),
      multi('looks', 'What does it look like now?', ['Intact (still closed)', 'Popped', 'Red around it', 'Pus or drainage', 'Black or dark'], 'C'),
      multi('tried', 'What have you done?', ['Covered it', 'Drained it', 'Antibiotic ointment', 'Nothing yet'], 'T'), MORE],
    'Other': [SIDE, DUR, ONSET,
      multi('worse', 'What makes it worse?', ['Walking', 'Standing', 'Shoes', 'Exercise', 'At night'], 'A'),
      multi('tried', 'What have you tried?', ['Rest', 'Ice', 'Medication', 'Insoles', 'Nothing yet'], 'T'), COURSE, SEV, MORE]
  };
  var COMPLAINTS = Object.keys(SETS);
  var NLDOCAT = [['N', 'Nature (chief complaint)'], ['L', 'Location'], ['D', 'Duration'], ['O', 'Onset / course'], ['C', 'Character'], ['A', 'Aggravating'], ['T', 'Alleviating / treatment']];

  function questions(problem) { return SETS[problem] || []; }
  function has(v) { return Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== ''; }
  function lc(s) { s = String(s); return s.charAt(0).toLowerCase() + s.slice(1); }
  function list(a) { a = [].concat(a).map(lc); return a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function toes(t) { return list([].concat(t).map(function (x) { return x === 'Several' ? 'several toes' : /toe/.test(x) ? x : x.replace(' (little)', '') + ' toe'; })); }

  /** Only allowed answers survive; unknown keys or option values are dropped. */
  function clean(problem, answers) {
    var out = {}, set = questions(problem);
    answers = answers || {};
    set.forEach(function (q) {
      var a = answers[q.id];
      if (q.text) { if (has(a)) out[q.id] = String(a).trim().slice(0, 1000); return; }
      if (q.m) { var picked = [].concat(a || []).filter(function (x) { return q.o.indexOf(x) >= 0; }); if (picked.length) out[q.id] = picked; return; }
      if (q.o.indexOf(a) >= 0) out[q.id] = a;
    });
    return out;
  }

  /** The draft subjective, in the order Dr. Farooqi reads it. */
  function subjective(problem, description, answers) {
    if (!problem) return '';
    var A = clean(problem, answers), p = [];
    var side = A.side ? (A.side === 'Both' ? 'bilateral ' : lc(A.side) + ' ') : '';
    var cc = problem === 'Other' ? (String(description || '').trim() || 'a foot concern') : lc(problem);
    p.push('Patient presents with ' + side + cc + (A.toe ? ', ' + toes(A.toe) : '') + (A.edge ? ', ' + lc(A.edge.replace(/ \(.*\)/, '')) + ' of the nail' : '') + (A.loc ? ', ' + list(A.loc) : '') + '.');
    if (A.duration) p.push('Duration: ' + lc(A.duration) + '.');
    if (A.since) p.push('Began ' + lc(A.since) + '.');
    if (A.onset) p.push('Onset: ' + lc(A.onset) + '.');
    if (A.how) p.push('Mechanism: ' + lc(A.how) + '.');
    if (A.before) p.push('History: ' + lc(A.before) + '.');
    if (A.char) p.push('Described as ' + list(A.char) + '.');
    if (A.looks) p.push('Reports ' + list(A.looks) + '.');
    if (A.symptoms) p.push('Symptoms: ' + list(A.symptoms) + '.');
    if (A.walk) p.push('Weight-bearing: ' + lc(A.walk) + '.');
    if (A.when) p.push('Worst ' + list(A.when) + '.');
    if (A.worse) p.push('Aggravated by ' + list(A.worse) + '.');
    if (A.better) p.push('Relieved by ' + list(A.better) + '.');
    if (A.tried) p.push('Prior treatment: ' + list(A.tried) + '.');
    if (A.seen) p.push('Prior care: ' + list(A.seen) + '.');
    if (A.course) p.push('Course: ' + lc(A.course) + '.');
    if (A.severity) p.push('Severity: ' + lc(A.severity) + '.');
    if (A.other) p.push('Patient adds: “' + A.other + '”');
    return p.join(' ');
  }

  /** Which NLDOCAT letters the answers cover. */
  function coverage(problem, answers) {
    var out = {N: !!problem}, A = clean(problem, answers);
    questions(problem).forEach(function (q) { if (q.n && has(A[q.id])) out[q.n] = true; });
    return out;
  }

  var api = {SETS: SETS, COMPLAINTS: COMPLAINTS, NLDOCAT: NLDOCAT, questions: questions, clean: clean, subjective: subjective, coverage: coverage};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FDVisit2 = api;
})(this);
