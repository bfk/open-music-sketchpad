const test = require('node:test'), assert = require('node:assert');
const F = require('../app/format.js'), T = require('../app/tempo.js'), U = require('../app/upgrade.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);
const S = (...a) => a.map(([d, ...p], i) => ({ id: 's' + i, d, pulse: p.map(([at, bpm]) => ({ at, bpm })) }));
const sp = T.spans(S([10, [0, null]], [20, [0, 60], [12, 120]], [10, [0, 120]]));

test('the pulse is found at any moment, including none', () => { assert.equal(T.at(sp, 3), null); assert.equal(T.at(sp, 10), 60); assert.equal(T.at(sp, 25), 120); });
test('notes follow a change of speed', () => { near(T.after(sp, 20, 4), 20 + 2 + 1); near(T.quarters(sp, 20, 23), 4); });
test('counting there and back agrees, wherever it starts', () => { for (const t of [0, 9.5, 10, 21.3, 29, 39]) for (const q of [0.5, 3, 17]) near(T.quarters(sp, t, T.after(sp, t, q)), q); });
test('starts land on beats, and stay put once they have', () => { for (const t of [10.2, 21.9, 25.3, 29.9, 33.33]) { const a = T.snap(sp, t); near(a, T.snap(sp, a)); near(T.quarters(sp, 10, a) % 1 % 0.999, 0, 0.01); } });
test('nothing snaps where there is no pulse', () => assert.equal(T.snap(sp, 3.217), 3.217));
test('snapping never leaves the section', () => { const q = T.spans(S([10.3, [0, 60]], [10, [0, 60]])); near(T.snap(q, 10.3), 11); near(T.snap(q, 10.29), 10); });
test('a pulse that carries on keeps its beats across a section line', () => { const q = T.spans(S([10.5, [0, 60]], [10, [0, 60]])); near(T.snap(q, 12.4), 12); });
test('format 1 speeds become one shared pulse', () => {
  const p = U.run({ v: 1, sections: [{ id: 'a', d: 50 }, { id: 'b', d: 100 }], ev: [
    { id: '1', type: 'hold', t: 1, d: 5 }, { id: '2', type: 'pulse', t: 58, d: 40, bpm: 88, mode: 'tempo', pct: 2 }, { id: '3', type: 'staff', t: 70, d: 9, bpm: 60 }, { id: '4', type: 'staff', t: 120, d: 9, bpm: 72 }] });
  assert.deepEqual(p.sections.map(s => s.pulse), [[{ at: 0, bpm: null }], [{ at: 0, bpm: 88 }, { at: 70, bpm: 72 }]]);
  assert.ok(p.ev.every(e => !('bpm' in e) && e.type !== 'pulse' && e.mode !== 'tempo'));
  assert.equal(p.v, 2); assert.equal(U.run(p), p);
});

test('open sections, staggered starts and line counts are checked', () => {
  const p = () => ({ v: F.VERSION, title: 'x', lanes: [{ id: 'l', name: 'L', kind: 'perc', clef: '', lo: 1, hi: 9, lines: 2 }], sections: [{ id: 's', name: 'S', d: 9, pulse: [{ at: 0, bpm: null }], pcs: [], col: 0, open: true, starts: { l: -3 } }], ev: [] });
  assert.deepEqual(F.problems(p()), []);
  const q = p(); q.lanes[0].lines = 4; q.sections[0].open = 'yes'; q.sections[0].starts = { l: 'soon' }; assert.equal(F.problems(q).length, 3);
});
