const test = require('node:test'), assert = require('node:assert');
const Motif = require('../app/motif.js'), N = require('../app/notation.js'), Phase = require('../app/phase.js'), Format = require('../app/format.js'), T = require('../tools/pieces.js');
/* the same tries every time */
const dice = (s = 7) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const motif = { abc: 'D4 F2 _E2', home: 2 }, DARK = [2, 3, 5, 7, 9, 10, 0], AIR = [2, 4, 6, 7, 9, 11, 0], lane = { lo: 57, hi: 77 };
const into = (q, pcs, home) => { const F = Motif.field(pcs, home); return Motif.fit(q, F).map(n => n.k === null ? null : Motif.pitch(F, home, n.k) % 12); };
const make = (more, s) => Motif.phrases({ motif, pcs: DARK, home: 2, lane, bars: 8, ...more }, dice(s));

test('a motif keeps its notes where it can, and its shape where it cannot', () => {
  assert.deepEqual(into(motif, DARK, 2), [2, 5, 3]); // D F E♭
  assert.deepEqual(into(motif, AIR, 2), [2, 6, 4]); // as Goosebumps has it in Air: D F♯ E
  assert.deepEqual(into(motif, [7, 8, 10, 0, 2, 3, 5], 7), [7, 10, 8]); // from another home
  const F = Motif.field([2, 7, 9, 0], 2), k = Motif.fit(motif, F).map(n => n.k); assert.ok(k[1] > k[0] && k[2] < k[1]);
  assert.deepEqual(Motif.fit({ abc: 'A,4 C2 D4', home: 2 }, Motif.field(DARK, 2)).map(n => n.k), [-3, -1, 0]); // an upbeat starts below home
});
test('a motif that will not do is explained', () => {
  assert.equal(Motif.problem(motif), ''); assert.match(Motif.problem({ abc: 'D4', home: 2 }), /two notes/); assert.match(Motif.problem({ abc: 'ABcd'.repeat(5), home: 2 }), /16/); assert.match(Motif.problem({ abc: 'D4 H2 E', home: 2 }), /H/);
  assert.deepEqual(Motif.read({ abc: 'z2 D2- D2 [CEG]2' }).map(n => [n.m, n.len]), [[62, 48], [67, 24]]);
});
test('phrases fill their measures, stay in the part and the field, and differ', () => {
  for (const pcs of [DARK, AIR, [2, 7, 9, 0]]) for (const ending of ['arrive', 'dodge', 'open']) for (const change of [0, 1, 2]) {
    const a = make({ pcs, ending, change }); assert.equal(a.length, 4); assert.equal(new Set(a.map(q => q.abc)).size, 4);
    for (const q of a) {
      const p = q.notes.map(n => n.m).filter(m => m !== null); assert.equal(q.notes.reduce((x, n) => x + n.len, 0), 8 * 96, q.abc);
      assert.ok(p.every(m => m >= lane.lo && m <= lane.hi && pcs.includes(m % 12)), q.abc);
      assert.deepEqual(N.parse(q.abc).map(n => [N.midi(n.p[0]), n.len]), q.notes.map(n => [n.m, n.len])); // what's written is what was judged
    }
  }
});
test('the ending does what it says', () => {
  for (let s = 1; s < 12; s++) {
    for (const q of make({ ending: 'arrive' }, s)) assert.equal(q.notes.at(-1).m % 12, 2, q.abc);
    for (const q of make({ ending: 'dodge' }, s)) assert.equal(q.notes.at(-1).m % 12, 2, q.abc);
    for (const q of make({ ending: 'open' }, s)) assert.ok([3, 0].includes(q.notes.at(-1).m % 12), q.abc); // one step above or below
  }
});
test('phrases have one high point, and no awkward leaps that the motif did not ask for', () => {
  for (let s = 1; s < 12; s++) for (const q of make({}, s)) {
    const p = q.notes.map(n => n.m), top = Math.max(...p); assert.equal(p.filter((m, i) => m === top && p[i - 1] !== top).length, 1, q.abc);
    for (let i = 1; i < p.length; i++) { const d = Math.abs(p[i] - p[i - 1]); assert.ok(d !== 6 && d <= 9, q.abc); }
  }
});
test('the motif is stated whole, first or after it has grown', () => {
  for (const q of make({})) { const p = q.notes.map(n => n.m); assert.ok(p.some((m, i) => m % 12 === 2 && p[i + 1] === m + 3 && p[i + 2] === m + 1), q.name); }
});
test('a repeated idea is expected and a new one is not', () => { const s = Motif.surprise([0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 5]); assert.ok(s.at(-1) > 2 * s.at(-2)); });
test('patterns repeat exactly, change one note at a time, and start on beats', () => {
  for (const abc of ['D4 F2 _E2', 'D3 F2 _E2', 'D F/ _E/ C2 z']) for (const change of [0, 1, 2]) {
    const a = Motif.loops({ motif: { abc, home: 2 }, pcs: DARK, home: 2, lane, quarters: 80, change }, dice()); assert.deepEqual(a.map(q => q.id), ['turn', 'slip', 'fill', 'threes']);
    for (const q of a) {
      assert.equal(q.list[0].q, 0); assert.ok(q.list.at(-1).q + q.list.at(-1).long <= 80);
      q.list.forEach((e, i) => {
        assert.ok(Number.isInteger(e.q)); assert.ok(e.notes.every(m => m >= lane.lo && m <= lane.hi && DARK.includes(m % 12))); assert.ok(e.on.every(x => x < e.steps)); assert.equal(e.notes.length, e.on.length);
        if (i) { assert.equal(e.q, q.list[i - 1].q + q.list[i - 1].long); if (q.id !== 'fill') assert.equal(e.notes.filter((m, j) => m !== q.list[i - 1].notes[j]).length, 1); }
        for (const k of Object.keys(Format.EVENTS.loop)) assert.ok(Format.EVENTS.loop[k](e[k]), k);
      });
    }
    assert.ok(a[0].list[0].long > a[0].list.at(-1).long);
  }
});
test('nothing is offered where nothing fits', () => {
  assert.deepEqual(Motif.loops({ motif, pcs: DARK, home: 2, lane, quarters: 3 }), []); assert.deepEqual(make({ lane: { lo: 60, hi: 63 } }), []);
});
test('the format holds a motif, a home note and a style, and none of them is needed', () => {
  const p = T.read(T.find()[0]); p.motif = motif; p.sections[0].home = p.sections[0].pcs[0]; p.sections[0].style = 'pattern'; assert.deepEqual(Format.problems(p), []); assert.deepEqual(JSON.parse(Format.text(p)).motif, motif);
  p.sections[0].home = [...Array(12).keys()].find(k => !p.sections[0].pcs.includes(k)); p.sections[1].style = 'jazz'; p.motif = {}; assert.equal(Format.problems(p).length, 3);
});
