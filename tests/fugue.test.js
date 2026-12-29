const test = require('node:test'), assert = require('node:assert');
const F = require('../app/fugue.js'), C = require('../app/counterpoint.js'), N = require('../app/notation.js');
const dice = (s = 7) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const parts = [['p1', 67, 88], ['p2', 57, 77], ['p3', 45, 65], ['p4', 36, 57]].map(([id, lo, hi]) => ({ id, lo, hi })), ids = parts.map(p => p.id);
/* subjects in different modes and meters, none of them made to fit */
const TUNES = [
  ['4/4', [0, 2, 3, 5, 7, 8, 10], 0, 'z c/ =B/ c G _A c/ =B/ c d | G c/ =B/ c d F/ G/ _A2 G/ F/ | _E4'], // Bach, the Well-Tempered Clavier, book 1, C minor
  ['3/4', [9, 11, 0, 2, 4, 6, 7], 9, 'A3 B c B | A2 e3 d | c z B A ^F2 | E4'], ['4/4', [5, 7, 9, 11, 0, 2, 4], 5, 'F2 A c3 B2 | z A G3 e d2 | c4'],
  ['4/4', [4, 5, 7, 9, 11, 0, 2], 4, 'E3 F G2 z B | A3 c F2 G F | E4'], ['6/8', [7, 9, 11, 0, 2, 4, 5], 7, 'G3 d2 f | z e c A2 B | G3'],
  ['4/4', [0, 2, 4, 5, 7, 9, 11], 0, 'c2 z G A3 c | B2 f3 e d2 | c4'], ['4/4', [2, 7, 9, 0], 2, 'D3 A z G D2 | c3 A G2 z2 | D4'],
];
const setting = ([m, pcs, home, abc], more = {}) => { const mt = N.meter(m), line = C.line(N.parse(abc, mt.bar)), sub = F.subject(line, mt), o = { line, mt, pcs, home, parts, busy: 1, clash: 1 }; return { ...o, sub, plan: F.plan(sub, { pcs, home, own: 'p2', ids }), ...more }; };
const abc = (v, o) => N.write(C.notes(v, o.pcs, v), o.mt.bar), rhythm = v => C.sung(v).map(n => [n.t, n.len]);
/* the entry as it was written: it starts where the plan says, and lasts as long as the subject */
const entry = (q, e, o) => { const from = e.bar * o.mt.bar; return q.voices.find(v => v.id === e.id).v.filter(n => n.t >= from && n.t < from + o.sub.end).map(n => ({ ...n, t: n.t - from })); };

test("Bach's own answer to his subject", () => {
  const o = setting(TUNES[0]); assert.equal(abc(F.moved(o.sub.v, 7, 'key', o), o), N.write(N.parse('z g/ ^f/ g c _e g/ f/ g a | d g/ ^f/ g a c/ d/ _e2 d/ c/ | _B4'), 96).trim());
  assert.equal(C.sung(F.moved(o.sub.v, 7, 'exact', o))[3].m % 12, 2); // with no exceptions the G goes to D
});
test('the answer goes to the fifth or the fourth, whichever has the same kind of chord as home', () => {
  const white = [0, 2, 4, 5, 7, 9, 11]; assert.deepEqual([0, 2, 4, 5, 7, 9].map(h => F.awayFrom(white, h)), [7, 9, 9, 0, 0, 4]); // Ionian to Aeolian: Phrygian and Mixolydian take the fourth
  assert.equal(F.awayFrom(white, 11), 4); assert.equal(F.awayFrom([2, 7, 9, 0], 2), 7); assert.equal(F.awayFrom([0, 4, 8], 0), 0);
});
test('every entry has the subject’s exact rhythm and comes in as planned, in any mode', () => {
  for (const T of TUNES) for (const how of F.WAYS) { const o = setting(T); o.plan = o.plan.map(e => (e.level === o.home ? e : { ...e, how })); const got = F.write(o, dice()); assert.ok(got.length, T[3]);
    for (const q of got) for (const e of o.plan) { const v = entry(q, e, o), want = e.bar ? F.moved(o.sub.v, e.level, e.how, o) : o.sub.v; assert.deepEqual(rhythm(v), rhythm(want), `${T[3]} ${how} ${e.id}`); const d = C.sung(v)[0].m - C.sung(want)[0].m; assert.equal(d % 12, 0); assert.deepEqual(C.sung(v).map(n => n.m - d), C.sung(want).map(n => n.m)); } }
});
test('nobody else leaves the mode while the entries stay in it, and everyone gets to the end', () => {
  for (const T of TUNES) { const o = setting(T); for (const q of F.write(o, dice())) { assert.equal(q.bars, o.sub.every * 3 + Math.ceil(o.sub.end / o.mt.bar)); const end = o.sub.every * 3 * o.mt.bar + o.sub.rest, last = o.plan.at(-1).id;
    for (const v of q.voices) { const e = o.plan.find(x => x.id === v.id); if (v.id !== last) assert.equal(C.sung(v.v).at(-1).t, end, v.id); let t = 0; for (const n of v.v) { assert.equal(n.t, t); t += n.len; }
      for (const n of C.sung(v.v)) if (n.t >= e.bar * o.mt.bar + o.sub.end && T !== TUNES[0]) assert.ok(o.pcs.includes(n.m % 12), `${T[3]} ${v.id} at ${n.t}`); } } }
});
test('an entry that moves the mode takes the others with it', () => {
  const o = setting(TUNES[5]); o.plan = o.plan.map(e => (e.level ? { ...e, level: 2, how: 'key' } : e)); const D = o.pcs.map(p => (p + 2) % 12); let sharp = 0;
  for (const q of F.write(o, dice())) for (const v of q.voices) for (const n of C.sung(v.v)) if (n.t >= 192 && n.t < 384 && !(v.id === 'p2' && n.t === 192)) { // your last note is held as it comes in
      assert.ok(D.includes(n.m % 12), `${v.id} at ${n.t}`); if ([1, 6].includes(n.m % 12)) sharp++; } assert.ok(sharp);
});
test('entries can overlap, two parts are enough, and there may be no room for a countersubject', () => {
  const o = setting(TUNES[1]); o.plan = o.plan.map((e, i) => ({ ...e, bar: i })); const got = F.write(o, dice()); assert.ok(got.length); for (const q of got) { assert.equal(q.counter, null); for (const e of o.plan) assert.deepEqual(rhythm(entry(q, e, o)), rhythm(o.sub.v)); }
  const two = setting(TUNES[2]); two.plan = two.plan.slice(0, 2); for (const q of F.write(two, dice())) { assert.equal(q.voices.length, 2); assert.ok(q.counter); }
});
test('the countersubject comes back, and seldom needs changing', () => {
  let of = 0, moved = 0, turned = 0, n = 0; for (const T of TUNES) for (let s = 1; s < 4; s++) for (const q of F.write(setting(T), dice(s))) { n++; of += q.counter.of; moved += q.counter.moved; turned += q.counter.turned; } assert.ok(of > n * 4); assert.ok(moved / of < .12, `${moved} of ${of}`); assert.ok(turned / n < .8, `${turned / n}`);
});
test('hardly any parallel fifths or octaves', () => {
  let par = 0, n = 0; for (const T of TUNES) for (let s = 1; s < 4; s++) for (const q of F.write(setting(T), dice(s))) { n++; q.voices.forEach((a, i) => q.voices.slice(i + 1).forEach(b => (par += C.compare(a.v, b.v).perfect))); } assert.ok(par / n < .4, `${par / n}`);
});
test('it says where the subject rubs against itself', () => {
  const o = setting(['4/4', [0, 2, 4, 5, 7, 9, 11], 0, 'c4 e4 | d4 f4 | e4 c4 | c4']), x = F.overlaps(o.sub, o); assert.deepEqual([...new Set(x.map(q => q.bar))], [1, 2]); const home = x.find(q => q.bar === 1 && q.level === 0); assert.deepEqual(home.at, [96, 144, 192]); // d on c, f on e, and e on d
  assert.equal(F.subject(C.line(N.parse('z8')), N.meter('4/4')), null);
});
/* two of BK's own: one that sits in its mode, and one that hardly settles anywhere */
const OWN = [['4/4', [2, 4, 5, 7, 9, 11, 0], 7, 'G G/ A/ B G d g g/ f/ e/ d/ | c/ d/ e/ c/ B/ c/ d/ B/ A F D2'], ['4/4', [2, 4, 5, 7, 9, 11, 0], 9, 'A B c A _B2 c d | _e c f4 e d | c2 G2 c d e2 | _a/ _e/ c/ _A/ g/ d/ _B/ G/ ^f/ d/ c/ =A/ ^G/ ^F/ E']];
test('a chromatic entry is spelled as the subject is, letter for letter', () => {
  const o = setting(OWN[1]); assert.match(abc(F.moved(o.sub.v, 4, 'key', o), o), /_e'\/ _b\/ g\/ _e\/ .*\^d\/ \^c\/ B \|$/); assert.match(abc(o.sub.v, o), /_a\/ .*\^G\/ \^F\/ E \|$/);
});
test('the others follow an entry’s altered notes when the mode has moved', () => {
  const o = setting(OWN[1]); o.plan = o.plan.map(e => (e.level === 4 ? { ...e, how: 'key' } : e)); // on E, the subject's B♭ is an F natural where the moved mode has F♯
  for (const q of F.write(o, dice())) { const e = entry(q, o.plan[1], o), at = C.sung(e).filter(n => n.m % 12 === 5); assert.ok(at.length); for (const n of at) for (const v of q.voices) for (const z of C.sung(v.v)) { const t = n.t + 384; if (z.t < t + n.len && t < z.t + z.len) assert.notEqual(z.m % 12, 6, `${v.id} at ${z.t}`); } }
});
test('the countersubject goes somewhere, even with few clashes', () => {
  for (const [T, least] of [[OWN[0], 8], [OWN[1], 6.5]]) for (const clash of [0, 1, 2]) { let span = 0, n = 0; for (let s = 1; s < 5; s++) for (const q of F.write(setting(T, { clash }), dice(s))) { const v = q.voices.find(x => x.id === 'p2'), b = v.blocks.find(x => x.kind === 'counter'), ms = C.sung(v.v).filter(x => x.t >= b.from && x.t < b.to).map(x => x.m); span += Math.max(...ms) - Math.min(...ms); n++; } assert.ok(span / n > least, `${span / n}`); }
  const plain = a => F.plainness(C.line(N.parse(a))); assert.ok(plain('c2 d2 c2 d2 | c2 B2 c2 d2') > plain('c2 g2 f2 e2 | d2 a2 G2 c2') + .5);
});
test('staying in the mode, an altered note is answered by the note it means', () => {
  const o = setting(OWN[1]); assert.match(abc(F.moved(o.sub.v, 4, 'mode', o), o), /^e f g e f2 g a \| _b g/); // B♭ goes to F, and not to F♭
});
test('it ends on a chord the last notes ask for, and never on an augmented one', () => {
  let right = 0, n = 0; for (const how of ['mode', 'key']) { const o = setting(OWN[1]); o.plan = o.plan.map(e => (e.level === 4 ? { ...e, how } : e)); for (let s = 1; s < 7; s++) for (const q of F.write(o, dice(s))) { const last = new Set(q.voices.map(v => C.sung(v.v).at(-1).m % 12)); n++; assert.ok(![...last].some(p => last.has((p + 4) % 12) && last.has((p + 8) % 12)), [...last].join()); if (last.has(11) && last.has(6)) right++; } } // it finishes D♯ C♯ B, so B major
  assert.ok(right / n > .5, `${right} of ${n}`);
});
/* with links, which is how the app starts */
const linked = (T, link = 2, more = {}) => { const o = setting(T); return { ...o, tail: link, plan: F.plan(o.sub, { pcs: o.pcs, home: o.home, own: 'p2', ids, link }), ...more }; };
test('links go before the third entry and at the end, which is home', () => {
  const o = linked(TUNES[5]); assert.deepEqual(o.plan.map(e => e.bar), [0, 2, 6, 8]); assert.deepEqual(F.shape(o.sub, o.plan, 2, o.mt), { links: [{ from: 4, to: 6 }, { from: 10, to: 12, close: true }], bars: 13 });
  for (const T of [...TUNES, ...OWN]) { const o = linked(T), got = F.write(o, dice()); assert.ok(got.length, T[3]); for (const q of got) { const low = C.sung(q.voices.at(-1).v).at(-1); assert.equal(low.m % 12, o.home, T[3]); for (const v of q.voices) { const n = C.sung(v.v).at(-1); assert.equal(n.t, (q.bars - 1) * o.mt.bar); assert.ok(C.restful(o.pcs, o.home).includes(n.m % 12), `${T[3]} ends on ${n.m % 12}`); let t = 0; for (const n of v.v) { assert.equal(n.t, t, `${T[3]} ${v.id}`); t += n.len; } } for (const e of o.plan) assert.deepEqual(rhythm(entry(q, e, o)), rhythm(o.sub.v)); } }
});
test('a link is a stretto on the end of the subject, in its exact rhythm', () => {
  for (const T of [...TUNES, ...OWN]) { const o = linked(T), bit = F.cell(o.sub, o.mt); assert.ok(bit, T[3]); for (const q of F.write(o, dice())) { const all = q.voices.flatMap(v => v.blocks.filter(b => b.kind === 'link').map(b => ({ ...b, v: v.v }))).sort((a, b) => a.from - b.from); assert.ok(all.length >= 4, `${T[3]} ${all.length}`);
      for (const b of all) assert.deepEqual(rhythm(b.v.filter(n => n.t >= b.from && n.t < b.to).map(n => ({ ...n, t: n.t - b.from }))), rhythm(bit.v)); assert.ok(all.some((b, i) => i && b.from < all[i - 1].to), 'overlapping'); } }
});
test('nobody jumps on the last short note, or falls silent by accident', () => {
  const o = linked(OWN[1], 0), late = o.sub.last.t % 96; assert.equal(late, 84); o.plan = o.plan.map((e, i) => ({ ...e, bar: [0, 2, 6, 8][i] })); // the second comes in early, so there's only half a countersubject
  for (const q of F.write(o, dice())) for (const v of q.voices) { const e = o.plan.find(x => x.id === v.id); v.v.forEach((n, i) => { const own = v.blocks.some(b => ['subject', 'answer'].includes(b.kind) && n.t >= b.from && n.t < b.to); if (!own && n.t >= e.bar * 96) { assert.ok(n.m !== null || n.len < 96, `${v.id} is silent at ${n.t}`); if (v.v[i - 1]?.len >= 60) assert.notEqual(n.t % 96, 84, `${v.id} at ${n.t}`); } }); }
});
test('a part can be told to rest in between', () => {
  const o = linked(TUNES[5]); o.plan[0].rest = true; for (const q of F.write(o, dice())) { const v = q.voices.find(x => x.id === 'p2'); assert.ok(v.v.some(n => n.m === null && n.len >= 96)); assert.ok(v.blocks.some(b => b.kind === 'counter') && v.blocks.some(b => b.kind === 'link')); assert.equal(C.sung(v.v).at(-1).t, (q.bars - 1) * 96); }
});
