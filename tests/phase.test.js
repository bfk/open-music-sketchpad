const test = require('node:test'), assert = require('node:assert');
const P = require('../app/phase.js');
const base = { steps: 8, on: [0, 3, 6], notes: [60, 62, 64], bpm: 120, groups: 2, mode: 'shift', every: 2, lens: [8, 9], pct: 2, unfold: 'none', d: 60 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('euclid gives the tresillo', () => assert.deepEqual(P.euclid(3, 8), [0, 2, 5]));
test('loops of 8 and 9 quavers meet every 72', () => {
  const m = P.meetings({ ...base, mode: 'length' });
  near(m[0], 0); near(m[1], 72 * 0.25); near(m[2], 144 * 0.25);
});
test('three unequal loops meet at their common multiple', () => {
  const m = P.meetings({ ...base, mode: 'length', groups: 3, lens: [4, 6, 8] });
  near(m[1], 24 * 0.25);
});
test('slipping one quaver every 2 loops of 8 realigns after 16 slips-worth of loops', () => {
  const m = P.meetings({ ...base }, 200).filter(t => t > 0);
  // Group 2 has slipped a whole loop (8 quavers) at its loop 16: 16*8+8 = 136 steps
  assert.ok(m.some(t => Math.abs(t - 136 * 0.25) < 1e-6));
});
test('offset is zero at every meeting', () => {
  for (const mode of ['shift', 'length', 'tempo']) for (const t of P.meetings({ ...base, mode }, 300)) assert.ok(P.offset({ ...base, mode }, 1, t + 1e-6) < 1e-3, mode + ' at ' + t);
});
test('2% faster gains a loop after 50 loops', () => near(P.meetings({ ...base, mode: 'tempo' }, 400)[1], 50 * 8 * 0.25));
test('building starts with fewer notes than it ends with', () => {
  const n = P.notes({ ...base, unfold: 'build' }), a = n.filter(x => x.t < 15).length, b = n.filter(x => x.t >= 45).length;
  assert.ok(a < b);
});
test('no note falls outside the event', () => assert.ok(P.notes(base).every(x => x.t >= 0 && x.t < base.d)));
test('one group still plays, and is always together', () => { assert.ok(P.notes({ ...base, groups: 1 }).length); assert.deepEqual(P.meetings({ ...base, groups: 1 }), [0]); });
