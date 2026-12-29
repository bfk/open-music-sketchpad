const test = require('node:test'), assert = require('node:assert');
const C = require('../app/counterpoint.js'), N = require('../app/notation.js');
const dice = (s = 7) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const DARK = [2, 3, 5, 7, 9, 10, 0], AIR = [2, 4, 6, 7, 9, 11, 0], OPEN = [2, 7, 9, 0], M4 = N.meter('4/4');
const LANES = { p1: [67, 88], p2: [57, 77], p3: [45, 65], p4: [36, 57] }, order = Object.keys(LANES);
const lane = (id, job) => ({ id, lo: LANES[id][0], hi: LANES[id][1], job });
const ask = (abc, leadId, jobs, more = {}, s = 7) => { const mt = more.mt || M4, lead = C.line(N.parse(abc, mt.bar)), o = { lead, leadId, order, parts: Object.entries(jobs).map(([id, j]) => lane(id, j)), mt, pcs: DARK, home: 2, busy: 1, clash: 1, ...more }; o.cads = more.cads || C.cadences(lead, mt, o); return { o, lead, got: C.write(o, dice(s)) }; };
const TUNES = [['D8 | F4 _E4 | G6 F2 | _E4 A4 | A4 G4 | F8', 'p2', { p1: 'echo', p3: 'counter', p4: 'bass' }, { pcs: DARK }], ['d8 | ^f4 e4 | g6 ^f2 | e4 a4 | a4 g4 | ^f8', 'p1', { p2: 'counter', p3: 'echo', p4: 'bass' }, { pcs: AIR }], ['D3 F _E4 | G3 A F2 z2 | (3FGA B2 A4 | G2 F2 _E4 | F3 G A2 c2 | _E4 F2 _E2 | D8', 'p2', { p1: 'counter', p3: 'together', p4: 'bass' }, { pcs: DARK }], ['D4 G2 A2 | c4 A4 | G2 A2 D4 | G4 D4', 'p2', { p1: 'counter', p3: 'echo', p4: 'bass' }, { pcs: OPEN }], ['D6 F6 | G6 A4 G2 | F6 _E6 | D12', 'p2', { p1: 'counter', p4: 'bass' }, { pcs: DARK, mt: N.meter('12/8') }], ['D4 F2 | G4 A2 | _E6 | D6', 'p2', { p1: 'echo', p3: 'counter' }, { pcs: DARK, mt: N.meter('3/4') }]];

test('parts keep to the section and their own range, and end when the line does', () => {
  for (const [abc, id, jobs, more] of TUNES) for (const busy of [0, 1, 2]) for (const clash of [0, 2]) {
    const { got, lead } = ask(abc, id, jobs, { ...more, busy, clash }), end = lead.at(-1).t + lead.at(-1).len; assert.ok(got.length, abc);
    for (const v of got) { assert.equal(v.parts.length, Object.keys(jobs).length); for (const p of v.parts) {
      let t = 0; for (const n of p.v) { assert.equal(n.t, t); assert.ok(n.len > 0); t += n.len; if (n.m !== null) assert.ok(n.m >= LANES[p.id][0] && n.m <= LANES[p.id][1] && (more.pcs.includes(n.m % 12) || lead.some(q => q.m !== null && q.m % 12 === n.m % 12)), `${p.job} ${n.m}`); } assert.equal(t, end);
      const w = C.notes(p.v, more.pcs, lead), bar = (more.mt || M4).bar, back = N.parse(N.write(w, bar), bar); assert.deepEqual(back.map(n => [n.p[0] ? N.midi(n.p[0]) : null, n.len, n.trip]), p.v.map(n => [n.m, n.len, n.trip])); // written as it was judged
    } }
  }
});
test('a cadence resolves, or does not, as asked', () => {
  const abc = TUNES[0][0], line = C.line(N.parse(abc, 96)), cads = C.cadences(line, M4, { pcs: DARK, home: 2 }); assert.deepEqual(cads.map(c => [c.t / 96, c.m, c.how]), [[2, 67, 'open'], [5, 65, 'resolve']]);
  let home = 0, kept = 0, all = 0; for (let s = 1; s < 12; s++) for (const how of ['resolve', 'open']) for (const v of ask(abc, 'p2', { p4: 'bass' }, { cads: [{ ...cads[1], how }] }, s).got) { const pc = C.at(v.parts[0].v, 5 * 96).m % 12; if (how === 'resolve') { all++; if (pc === 2) home++; } else if (pc === 2) kept++; }
  assert.equal(home, all); assert.equal(kept, 0);
});
test('parts go their own way', () => {
  const sum = { together: 0, notes: 0, perfect: 0, contrary: 0, similar: 0 }; for (let s = 1; s < 9; s++) for (const [abc, id, jobs, more] of TUNES.slice(0, 4)) { const { got, lead } = ask(abc, id, jobs, more, s);
    for (const v of got) { for (const p of v.parts) { const c = C.compare(p.v, lead); if (p.job === 'counter') { sum.together += c.together; sum.notes += c.notes; } } const all = [lead, ...v.parts.map(p => p.v)]; all.forEach((a, i) => all.slice(i + 1).forEach(b => { const c = C.compare(a, b); sum.perfect += c.perfect; sum.contrary += c.contrary; sum.similar += c.similar; })); } }
  assert.ok(sum.together / sum.notes < .5, 'a counterline moves between the notes'); assert.ok(sum.contrary > sum.similar); assert.ok(sum.perfect / (sum.contrary + sum.similar) < .01, `parallel fifths and octaves: ${sum.perfect}`);
});
test('clashes are rarer when asked for, and rare on strong beats', () => {
  const hard = clash => { let bad = 0, all = 0; for (let s = 1; s < 9; s++) for (const [abc, id, jobs, more] of TUNES.slice(0, 3)) { const { got, lead } = ask(abc, id, jobs, { ...more, clash }, s), end = lead.at(-1).t; for (const v of got) { const L = [lead, ...v.parts.map(p => p.v)]; for (let t = 0; t <= end; t += 48) L.forEach((a, i) => L.slice(i + 1).forEach(b => { const x = C.at(a, t)?.m, y = C.at(b, t)?.m; if (x === undefined || y === undefined) return; all++; if ([1, 6, 11].includes(Math.abs(x - y) % 12)) bad++; })); } } return bad / all; };
  const few = hard(0), many = hard(2); assert.ok(few < .04, `few: ${few}`); assert.ok(many > few * 1.5, `many: ${many}, few: ${few}`);
});
test('an echo is the opening, moved', () => {
  const { got, lead } = ask(...TUNES[1].slice(0, 2), { p3: 'echo' }, { pcs: AIR }); for (const v of got) { const p = v.parts[0], e = C.sung(p.v), F = [0, 2, 4, 5, 7, 9, 10], step = m => Math.floor((m - 2) / 12) * 7 + F.indexOf((m - 2 + 120) % 12); for (let i = 0; i < 4; i++) { assert.equal(step(e[i].m) - step(lead[i].m), p.note.by); assert.equal(e[i].t - lead[i].t, p.note.late); } }
});
test('together shares the rhythm, rests and triplets too', () => { const { got, lead } = ask(...TUNES[2].slice(0, 2), { p3: 'together' }); assert.deepEqual(got[0].parts[0].v.map(n => [n.t, n.len, n.m === null, n.trip]), lead.map(n => [n.t, n.len, n.m === null, n.trip])); });
test('a new part listens to the ones already there', () => {
  const [abc, id] = TUNES[1], base = ask(abc, id, { p4: 'bass' }, { pcs: AIR }).got[0].parts[0], hit = others => { let n = 0; for (let s = 1; s < 14; s++) for (const v of ask(abc, id, { p3: 'counter' }, { pcs: AIR, others }, s).got) { const p = v.parts[0].v; for (let t = 0; t < 480; t += 48) { const x = C.at(p, t)?.m, y = C.at(base.v, t)?.m; if (x && y && [1, 6, 11].includes(Math.abs(x - y) % 12)) n++; } } return n; };
  const heard = hit([{ id: 'p4', v: base.v }]), deaf = hit([]); assert.ok(heard < deaf, `${heard} and ${deaf}`);
});
test('nothing to write is nothing', () => { assert.deepEqual(ask('z8', 'p2', { p4: 'bass' }).got, []); assert.deepEqual(ask('D8', 'p2', { p4: 'none' }).got, []); assert.ok(ask('D4 F4', 'p2', { p4: 'bass', p1: 'echo' }).got); });
/* a line that bends the mode: C♯, B♭, E♭ and F♮ in A Dorian */
const BENT = 'A3 B c B | A2 e3 d | ^c A ^F2 z D | A3 B c B | _B/ c/ d/ _e/ f3 =e | _e3 d c G | A4 z2 | A2 a2 A2 | g4 A2 | f2 A2 e2 | c3 B G2 | A B c A B c | e2 a3 g | f d _B3 G | A4', DORIAN = { pcs: [2, 4, 7, 9, 11, 0, 6], home: 9, mt: N.meter('3/4') };
test('a line with notes from outside the mode is still echoed, and for most of its length', () => {
  let exact = 0, all = 0; for (let s = 1; s < 5; s++) { const { got, lead } = ask(BENT, 'p1', { p2: 'counter', p3: 'echo', p4: 'bass' }, DORIAN, s); assert.equal(got.length, 3);
    for (const v of got) { assert.equal(v.parts.length, 3); const p = v.parts.find(q => q.job === 'echo'); assert.ok(p.note.follows >= 9, `follows ${p.note.follows}`); assert.equal(p.note.late % 72, 0); // on the beat it was on
      if (p.note.by % 7 === 0) { const oct = p.note.by / 7 * 12; for (const n of C.sung(lead).slice(0, 24)) { all++; if (C.sung(p.v).some(q => q.t === n.t + p.note.late && q.m === n.m + oct)) exact++; } } } }
  assert.ok(all && exact / all > .6, `${exact} of ${all}`); // it gives way where the line has since moved somewhere else
});
test('no part plays the plain note against a bent one', () => {
  const ALTERED = { 73: 0, 70: 11, 75: 4, 77: 6 }; for (let s = 1; s < 5; s++) { const { got, lead } = ask(BENT, 'p1', { p2: 'counter', p3: 'echo', p4: 'bass' }, DORIAN, s); for (const v of got) for (const p of v.parts) for (const n of C.sung(lead)) if (ALTERED[n.m] !== undefined) for (const q of C.sung(p.v)) if (q.t < n.t + n.len && n.t < q.t + q.len) assert.notEqual(q.m % 12, ALTERED[n.m], `${p.job} at ${n.t}`); }
});
test('an echo that will not go in becomes a counterline, and says so', () => {
  const { got } = ask('D4 a4 | D4 a4 | D4 a4 | D8', 'p2', { p1: 'echo' }); for (const v of got) assert.ok(v.parts[0].note);
  const mt = M4, lead = C.line(N.parse('D4 a4 | D4 a4 | D8')), o = { lead, leadId: 'p2', order, parts: [{ id: 'p1', lo: 67, hi: 74, job: 'echo' }], mt, pcs: DARK, home: 2, busy: 1, clash: 1, cads: C.cadences(lead, mt, { pcs: DARK, home: 2 }) }; for (const v of C.write(o, dice())) { assert.equal(v.parts[0].note.instead, 'counter'); assert.ok(C.sung(v.parts[0].v).length); }
});
const name = x => `${x.readings[0].root} ${x.readings[0].kind}`;
test('where the line leaves the mode, its own notes give the scale and the chord', () => {
  const lead = C.line(N.parse(BENT, 72)), x = C.excursions(lead, DORIAN.pcs, DORIAN.mt), by = Object.fromEntries(x.map(q => [q.t / 72 + 1, q])); assert.deepEqual(Object.keys(by), ['3', '5', '6', '10', '14']);
  assert.deepEqual(by[5].at(by[5].t).sort((a, b) => a - b), [0, 2, 3, 5, 7, 9, 10]); assert.equal(name(by[5]), '10 major'); // B♭ major, scale and chord
  assert.equal(name(by[6]), '0 minor'); assert.ok(by[6].at(by[6].t).includes(10)); // C minor, with the B♭ carried over from the measure before
  assert.equal(name(by[14]), '10 major'); assert.ok(by[5].at(5 * 72 - 1).includes(4)); // and the E♮ at the end of measure 5 is believed
  assert.deepEqual(C.excursions(C.line(N.parse(TUNES[0][0], 96)), DARK, M4), []);
});
test('the bass goes where the line goes, unless it is told to stay', () => {
  const roots = follow => { let hit = 0, all = 0, out = 0; for (let s = 1; s < 9; s++) for (const v of ask(BENT, 'p1', { p2: 'counter', p4: 'bass' }, { ...DORIAN, follow }, s).got) { const b = v.parts.find(p => p.job === 'bass').v; for (const [m, pc] of [[5, 10], [10, 5], [14, 10]]) { all++; if (C.at(b, (m - 1) * 72)?.m % 12 === pc) hit++; } for (const p of v.parts) for (const n of C.sung(p.v)) if (!DORIAN.pcs.includes(n.m % 12)) { out++; assert.ok([3, 5, 6, 10, 14].includes(Math.floor(n.t / 72) + 1), `outside the mode at ${n.t}`); } } return [hit / all, out]; };
  const [go, used] = roots(true), [stay, none] = roots(false); assert.ok(go > .6, `${go}`); assert.ok(stay < .3, `${stay}`); assert.ok(used > 0); assert.equal(none, 0);
});
test('altered notes are spelled as the line spells them', () => { const lead = C.line(N.parse('D4 ^G4 | _B4 A4')), w = C.notes([{ t: 0, len: 24, m: 44 }, { t: 24, len: 24, m: 58 }, { t: 48, len: 24, m: 50 }], [2, 4, 5, 7, 9, 11, 0], lead); assert.equal(N.write(w), '^G,,2 _B,2 D,2'); });
/* lines in C major that have nothing to do with the one above */
const WHITE = { pcs: [0, 2, 4, 5, 7, 9, 11], home: 0 }, away = (abc, more = WHITE) => C.excursions(C.line(N.parse(abc)), more.pcs, M4)[0];
test('a chord the line spells out is heard, sevenths included', () => {
  for (const [abc, chord] of [['D2 ^F2 A2 c2 | B8', '2 7'], ['E2 ^G2 B2 d2 | c8', '4 7'], ['c2 _B2 G2 E2 | F8', '0 7'], ['c2 _A2 F4 | E8', '5 minor'], ['F2 _A2 _d4 | c8', '1 major'], ['_B2 d2 f2 a2 | g8', '10 major 7']]) { const x = away(abc); assert.equal(name(x), chord, abc); assert.ok(x.clear > .7, `${abc} ${x.clear}`); assert.ok(Math.abs(x.readings.reduce((a, q) => a + q.w, 0) - 1) < .1); }
  assert.ok(!name(away('^F4 A4 | G8')).endsWith('7')); // a seventh has to be sung
});
test('a line that has not said is left unsaid', () => {
  for (const abc of ['_A8 | G8', '_A4 G4 | c8']) assert.ok(away(abc).clear < .4, abc);
  const odd = C.excursions(C.line(N.parse('A4 G2 | ^c A ^F2 z D | A6', 72)), DORIAN.pcs, DORIAN.mt)[0]; assert.ok(odd.clear < .5); assert.deepEqual(new Set(odd.readings.slice(0, 2).map(q => `${q.root} ${q.kind}`)), new Set(['6 minor', '2 major 7'])); // F♯ minor or D major 7
  // under an open measure the bass holds or rests more, and seldom plays a note that only one of the chords has
  const quiet = abc => { let n = 0, all = 0; for (let s = 1; s < 25; s++) for (const v of ask(abc, 'p2', { p4: 'bass' }, WHITE, s).got) { all++; const b = v.parts[0].v; if (!C.sung(b).some(q => q.t === 96)) n++; } return n / all; };
  const open = quiet('c4 G4 | _A4 G4 | c4 G4 | c8'), told = quiet('c4 G4 | D2 ^F2 A2 c2 | B4 G4 | c8'); assert.ok(open > .25 && told < .1, `${open} ${told}`);
});
test('a note held into a clash usually steps down out of it', () => {
  let down = 0, other = 0; for (let s = 1; s < 25; s++) for (const [abc, id, , more] of TUNES.slice(0, 4)) { const { got, lead } = ask(abc, id, { [id === 'p1' ? 'p2' : 'p1']: 'counter' }, more, s); for (const v of got) { const p = C.sung(v.parts[0].v); p.forEach((n, i) => { const next = p[i + 1]; if (!next || next.t !== n.t + n.len) return; const hit = lead.find(q => q.m !== null && q.t > n.t && q.t < n.t + n.len && C.weight(q.t, M4) >= .5 && [1, 2, 6].includes(Math.abs(q.m - n.m) % 12)); if (!hit) return; const d = next.m - n.m; if (d < 0 && d >= -2) down++; else other++; }); } }
  assert.ok(down > other, `${down} down, ${other} otherwise`);
});
/* how often the bass has each pitch class on a downbeat, given as a measure number */
const under = (abc, m, more, id = 'p2') => { const n = {}; let all = 0; for (let s = 1; s < 17; s++) for (const v of ask(abc, id, { p4: 'bass' }, more, s).got) { const x = C.at(v.parts[0].v, (m - 1) * (more.mt || M4).bar); if (!x || x.m === null) continue; all++; n[x.m % 12] = (n[x.m % 12] || 0) + 1; } return (...pcs) => pcs.reduce((a, p) => a + (n[p] || 0), 0) / all; };
test('a phrase that opens at home has home under it, whichever of its notes it starts on', () => {
  for (const abc of ['c2 d2 e2 c2 | d2 B2 c4 | e2 f2 g4 | d8 | c8', 'e4 d2 c2 | d4 G4 | e4 f4 | g8 | c8', 'G4 c2 e2 | d8 | G4 c2 e2 | c8']) { const b = under(abc, 1, WHITE); assert.ok(b(0, 4) > .85, `${abc} ${b(0, 4)}`); assert.ok(b(5) < .1, `${abc} F ${b(5)}`); }
  const b = under(BENT, 1, DORIAN, 'p1'); assert.ok(b(9) > .7, `${b(9)}`); assert.ok(b(2) < .1);
  assert.ok(under(TUNES[0][0], 1, { pcs: DARK })(2) > .7); // one long note, in Phrygian
});
test('a phrase that opens somewhere else is believed', () => {
  const four = under("f2 a2 c'2 a2 | g4 e4 | d4 B4 | c8", 1, WHITE), five = under('G2 B2 d2 f2 | e4 c4 | d4 B4 | c8', 1, WHITE);
  assert.ok(four(5, 9) > .85 && four(0) < .1, `${four(5, 9)}`); assert.ok(five(7, 11) > .85 && five(0) < .1, `${five(7, 11)}`);
});
test('notes on their way somewhere are told from the ones they join', () => {
  const pass = (abc, mt = M4) => C.marked(C.line(N.parse(abc, mt.bar)), mt).filter(n => n.pass).map(n => n.t);
  assert.deepEqual(pass('A3 B c B | A6', DORIAN.mt), [36, 60]); // both Bs, not the c between them
  assert.deepEqual(pass('c2 e2 g2 e2 | c8'), []); // leaps
  assert.deepEqual(pass('c2 z2 d2 z2 | e8'), []); // nothing next to them
});
test('a measure that changes chord by the half or the beat is read that way', () => {
  const said = abc => { const lead = C.line(N.parse(abc)), o = { lead, ...WHITE, mt: M4, cads: [] }; return C.harmony(o, C.excursions(lead, WHITE.pcs, M4)).map(q => [q.t, name(q)]); };
  assert.deepEqual(said('c8 | _a/ _e/ c/ _A/ g/ d/ _B/ G/ ^f/ d/ c/ =A/ ^G/ ^F/ E').slice(1), [[96, '8 major'], [120, '7 minor'], [144, '2 7'], [168, '4 major']]);
  assert.deepEqual(said('c2 e2 g2 e2 | c e g c B d f B | c8').map(q => q[0]), [0, 96, 144, 192]); assert.equal(said('c2 e2 g2 e2 | f2 a2 c2 a2 | c8').length, 3); // one chord is still one chord
});
test('a part takes the lead’s rhythm but never its letters', () => {
  for (const [abc, id, , more] of TUNES.slice(0, 4)) for (let s = 1; s < 6; s++) for (const v of ask(abc, id, { [id === 'p4' ? 'p2' : 'p4']: 'bass', p3: id === 'p3' ? 'none' : 'counter' }, more, s).got) for (const p of v.parts) assert.ok(p.v.every(n => n.st === undefined));
});
