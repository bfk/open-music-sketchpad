const test = require('node:test'), assert = require('node:assert');
const K = require('../app/kept-loop.js'), Phase = require('../app/phase.js'), Format = require('../app/format.js');
const q = { v: 1, name: 'Bus', meter: '7/8', steps: 28, on: [0, 3, 6, 13, 20], parts: [0, -2, 3], unfold: 'build' };
test('a kept loop survives being written and read', () => { assert.deepEqual(JSON.parse(K.text(q)), q); assert.deepEqual(K.problems(q), []); });
test('broken loops are refused', () => {
  for (const x of [{ v: 2 }, { name: ' ' }, { meter: '9/8' }, { steps: 27 }, { on: [] }, { on: [3, 0] }, { on: [0, 28] }, { parts: [1] }, { parts: [0, 0, 0, 0, 0] }, { parts: [0, -27] }, { unfold: 'arch' }]) assert.ok(K.problems({ ...q, ...x }).length, JSON.stringify(x));
  assert.ok(K.problems(null).length);
});
test('in a score it plays the same rhythm and drift', () => {
  for (const x of [q, { ...q, on: [0, 4, 6, 14], parts: [0, -2, 4], unfold: 'none' }]) {
    const e = K.toEvent(x), z = { ...e, notes: [60], bpm: 84, d: 60 }, st = 15 / 84;
    assert.equal(!!e.unit, x === q); assert.equal(e.lens.length, 4); assert.equal(e.groups, 3);
    for (const g of [0, 1, 2]) { const long = x.steps + x.parts[g], first = Phase.notes({ ...z, unfold: 'none' }).filter(n => n.g === g && n.t < 2 * long * st - 1e-6).map(n => Math.round(n.t / st)); const one = x.on.filter(s => s < long); assert.deepEqual(first, [...one, ...one.map(s => s + long)]); }
  }
});
