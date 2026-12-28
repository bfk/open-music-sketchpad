const test = require('node:test'), assert = require('node:assert');
const P = require('../app/places.js'), N = require('../app/notation.js');
const M = N.meter('4/4'), read = s => N.parse(s), put = q => N.write(q.notes ?? q), note = (st, len) => ({ p: [{ st, ac: 0 }], len });

test('a note goes where it is put, and nothing else moves', () => {
  assert.equal(put(P.put(read('A2 z2 c4'), 24, [note(34, 24)], M)), 'A2 B2 c4 |'); assert.equal(put(P.put([], 48, [note(33, 24)], M)), 'z4 A2');
  assert.equal(put(P.put(read('z8'), 36, [note(33, 12)], M)), 'z2 z A z4 |'); assert.equal(put(P.put(read('A2'), 120, [note(33, 24)], M)), 'A2 z2 z4 | z2 A2');
  assert.equal(P.put(read('A2 z2 c4'), 24, [note(34, 24)], M).i, 1);
});
test('a longer note takes time from what follows, and says so', () => {
  let q = P.resize(read('A2 z2 c4'), 0, 48, M); assert.equal(put(q), 'A4 c4 |'); assert.equal(q.covered, 0);
  q = P.resize(read('A2 B2 c4'), 0, 36, M); assert.equal(put(q), 'A3 z c4 |'); assert.equal(q.covered, 1); q = P.resize(read('A4 B4'), 0, 12, M); assert.equal(put(q), 'A z z2 B4 |'); assert.equal(q.covered, 0);
  assert.equal(put(P.resize(read('z2 A2 z4'), 1, 12, M)), 'z2 A z z4 |'); assert.equal(put(P.resize(read('!f!.A2 B2'), 0, 12, M)), '!f!.A z B2');
});
test('a tap finds the note there, or a place in the rest', () => {
  const n = read('A2 z2 c4'); assert.deepEqual(P.find(n, 20, 24, M), { i: 0 }); assert.deepEqual(P.find(n, 30, 24, M), { t: 24, len: 24 }); assert.deepEqual(P.find(n, 40, 12, M), { t: 36, len: 12 }); assert.deepEqual(P.find(n, 60, 24, M), { i: 2 });
  assert.deepEqual(P.find(n, 30, 48, M), { t: 24, len: 24 }); // cut to fit before the next note
  assert.deepEqual(P.find([], 50, 24, M), { t: 48, len: 24 }); assert.deepEqual(P.find(read('A3'), 40, 24, M), { t: 36, len: 24 }); assert.deepEqual(P.find(read('A3'), 60, 24, M), { t: 48, len: 24 });
  assert.deepEqual(P.find(read('(3Azz'), 10, 24, M), { i: 1 });
});
test('silence keeps the place, closing up does not, and room can be made', () => {
  assert.equal(put(P.silence(read('A2 B2 c4'), 1)), 'A2 z2 c4 |'); assert.equal(put(P.silence(read('A2- A2 c4'), 1)), 'A2 z2 c4 |'); assert.equal(put(P.closeUp(read('A2 B2 c4'), 1)), 'A2 c4'); assert.equal(put(P.makeRoom(read('A2 B2 c4'), 1, 24)), 'A2 z2 B2 c4'); assert.equal(P.closeUp(read('A2'), 0).i, -1);
});
test('an emptied place joins the rests around it', () => { assert.equal(put(P.vacate(read('z2 A2 c4'), 1, M)), 'z4 c4 |'); assert.equal(put(P.vacate(read('A2 c2 z4'), 0, M)), 'z2 c2 z4 |'); assert.equal(put(P.vacate(read('(3ABc d2'), 1, M)), '(3A z c d2'); });
test('a triplet is made from a note, filled in, and taken apart', () => {
  let q = P.turnTriplet(read('A z z2 c4'), 0, 12, M); assert.equal(put(q), '(3A z z z2 c4 |'); assert.equal(put(P.resizeTriplet(q.notes, 1, 24, M)), '(3A2 z2 z2 c4 |'); assert.equal(P.resizeTriplet(q.notes, 1, 24, M).i, 1);
  assert.equal(put(P.turnTriplet(read('(3ABc d2'), 2, 12, M)), 'A z d2'); assert.equal(P.turnTriplet(read('z6 A2'), 1, 24, M), null); assert.equal(put(P.silence(read('(3ABc d2'), 1)), '(3A z c d2');
  assert.equal(put(P.closeUp(read('(3ABc d2'), 1)), 'd2'); q = P.resize(read('A2 (3Bcd e2'), 0, 36, M); assert.equal(put(q), 'A3 z e2'); assert.equal(q.covered, 3);
});
test('whatever is done, the measures still add up', () => {
  let s = 5; const r = k => (s = (s * 1103515245 + 12345) & 0x7fffffff) % k, L = [96, 72, 48, 36, 24, 18, 12, 6];
  for (const m of ['4/4', '3/4', '6/8', '5/8']) { const mt = N.meter(m); let n = [];
    for (let k = 0; k < 1500; k++) {
      const len = L[r(8)], i = n.length ? r(n.length) : -1, was = n, t0 = P.starts(n), kind = r(7); let q;
      if (i < 0 || kind < 3) { const f = P.find(n, r(mt.bar * 4), len, mt); if (f.i !== undefined) { n = n.map((z, j) => (j === f.i ? { ...z, p: [{ st: 33, ac: 0 }] } : z)); continue; } q = P.put(n, f.t, [note(30 + r(8), f.len)], mt); assert.equal(q.covered, 0); assert.equal(P.starts(q.notes)[q.i], f.t); was.forEach((z, j) => { if (z.p.length) assert.ok(q.notes.includes(z)); }); }
      else if (kind === 3) q = n[i].trip ? P.resizeTriplet(n, i, len, mt) : P.resize(n, i, len, mt); else if (kind === 4) q = P.silence(n, i); else if (kind === 5) q = P.turnTriplet(n, i, [24, 12, 6][r(3)], mt); else q = r(9) ? null : P.closeUp(n, i);
      if (!q) continue; n = q.notes; assert.ok(n.every(z => z.len > 0));
      const back = N.parse(N.write(n, mt.bar), mt.bar); assert.deepEqual(back.map(z => [z.len, z.trip, z.p.length]), n.map(z => [z.len, z.trip, z.p.length]), N.write(n, mt.bar));
      if (P.length(n) > mt.bar * 6) n = [];
    } }
});
test('dotted notes are placed on beats, not on multiples of themselves', () => {
  assert.equal(P.find([], 50, 36, M).t, 48); assert.equal(P.find([], 30, 18, M).t, 24); assert.equal(P.find([], 80, 72, M).t, 72); const J = N.meter('6/8'); assert.equal(P.find([], 40, 36, J).t, 36); assert.equal(P.find([], 70, 36, J).t, 36);
});
