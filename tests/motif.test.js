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
  assert.deepEqual(Motif.read({ abc: 'z2 D2- D2 [CEG]2' }).map(n => [n.m, n.len]), [[null, 24], [62, 48], [67, 24]]);
  assert.deepEqual(Motif.read({ abc: 'z8 z8 z2 D2 E4' }).map(n => [n.m, n.len])[0], [null, 24]); // empty measures before it starts aren't part of it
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
test('rests are part of the motif', () => {
  const quiet = q => q.notes.filter(n => n.m === null).reduce((a, n) => a + n.len, 0) / q.notes.reduce((a, n) => a + n.len, 0), shape = a => a.map(n => (n.m === null ? 'z' : 'n') + n.len).join(' ');
  for (const abc of ['z2 D2 F2 _E2', 'D2 z2 F _E z2', 'D z F2 z2 _E2', 'z D z F _E2']) {
    const m = { abc, home: 2 }, rhythm = shape(Motif.read(m));
    for (const q of make({ motif: m })) { assert.ok(quiet(q) > .1, q.abc); assert.ok(shape(q.notes).includes(rhythm), `${q.name}: ${q.abc}`); }
    const loops = Motif.loops({ motif: m, pcs: DARK, home: 2, lane, quarters: 80 }, dice()); assert.equal(loops[0].list[0].on.includes(0), !abc.startsWith('z'));
    for (const q of loops) assert.ok(q.list[0].on.length < q.list[0].steps);
  }
  const s = [0, 1, 0, 1, 0, 1, 0]; assert.ok(Motif.surprise(s, [24, 24, 24, 24, 24, 96]).at(-1) > Motif.surprise(s, Array(6).fill(24)).at(-1)); // a late note is a surprise, even the right one
});
test('dotted rhythms and triplets are written as they were heard', () => {
  const TRIPS = ['(3DF_E D2 z2', '(3D2 F2 _E2 D4', 'z (3DzF _E3 D', 'D2 (3F_ED (3zFD _E2'], DOTS = ['D3 F _E4', 'D3/ F/ _E2 z F', 'D F3 _E4'];
  for (const abc of [...TRIPS, ...DOTS]) for (let s = 1; s < 5; s++) for (const ending of ['arrive', 'dodge', 'open']) {
    const m = { abc, home: 2 }, a = make({ motif: m, ending, change: s % 3 }, s); assert.equal(Motif.problem(m), ''); assert.equal(a.length, 4, abc);
    for (const q of a) {
      const back = N.parse(q.abc); assert.deepEqual(back.map(n => [n.p[0] ? N.midi(n.p[0]) : null, n.len, n.trip]), q.notes.map(n => [n.m, n.len, n.trip]), q.abc);
      let t = 0; back.forEach((n, i) => { if (n.trip === 1) { assert.ok(back[i + 1]?.trip === 2 && back[i + 2]?.trip === 2 && back[i + 3]?.trip !== 2, q.abc); assert.equal(Math.floor(t / 96), Math.floor((t + 3 * n.len - 1) / 96), q.abc); } t += n.len; }); assert.equal(t, 8 * 96);
      if (TRIPS.includes(abc)) assert.ok(back.some(n => n.trip), q.abc);
    }
  }
  for (let s = 1; s < 8; s++) for (const q of make({ motif: { abc: 'D3 F _E4', home: 2 } }, s).filter(q => q.id !== 'threes')) { let t = 0; for (const n of q.notes) { if (n.m !== null && n.len === 12) assert.equal(t % 48, 36, q.abc); t += n.len; } } // the short note stays just before the beat
  assert.match(Motif.problem({ abc: '(3DF', home: 2 }), /three/); assert.match(Motif.problem({ abc: 'D2- (3DFE', home: 2 }), /tie/);
  assert.deepEqual(Motif.loops({ motif: { abc: TRIPS[0], home: 2 }, pcs: DARK, home: 2, lane, quarters: 80 }, dice()).map(q => q.id), ['threes']); // not squared off into something else
});
test('nothing is offered where nothing fits', () => {
  assert.deepEqual(Motif.loops({ motif, pcs: DARK, home: 2, lane, quarters: 3 }), []); assert.deepEqual(make({ lane: { lo: 60, hi: 63 } }), []);
});
test('the format holds a motif, a home note and a style, and none of them is needed', () => {
  const p = T.read(T.find().find(f => f.file.includes('goosebumps'))); p.motif = motif; p.sections[0].home = p.sections[0].pcs[0]; p.sections[0].style = 'pattern'; assert.deepEqual(Format.problems(p), []); assert.deepEqual(JSON.parse(Format.text(p)).motif, motif);
  p.sections[0].home = [...Array(12).keys()].find(k => !p.sections[0].pcs.includes(k)); p.sections[1].style = 'jazz'; p.motif = {}; assert.equal(Format.problems(p).length, 3);
});
