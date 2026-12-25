const test = require('node:test'), assert = require('node:assert');
const P = require('../app/phase.js');
const base = { steps: 8, on: [0, 3, 6], notes: [60, 62, 64], bpm: 120, groups: 2, mode: 'shift', every: 2, lens: [8, 9], unfold: 'none', d: 60 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('euclid gives the tresillo', () => assert.deepEqual(P.euclid(3, 8), [0, 2, 5]));
test('loops of 8 and 9 eighth notes meet every 72', () => {
  const m = P.meetings({ ...base, mode: 'length' });
  near(m[0], 0); near(m[1], 72 * 0.25); near(m[2], 144 * 0.25);
});
test('three unequal loops meet at their common multiple', () => {
  const m = P.meetings({ ...base, mode: 'length', groups: 3, lens: [4, 6, 8] });
  near(m[1], 24 * 0.25);
});
test('slipping one eighth note every 2 loops of 8 realigns after 16 slips-worth of loops', () => {
  const m = P.meetings({ ...base }, 200).filter(t => t > 0);
  // Group 2 has slipped a whole loop (8 eighth notes) at its loop 16: 16*8+8 = 136 steps
  assert.ok(m.some(t => Math.abs(t - 136 * 0.25) < 1e-6));
});
test('offset is zero at every meeting', () => {
  for (const mode of ['shift', 'length']) for (const t of P.meetings({ ...base, mode }, 300)) assert.ok(P.offset({ ...base, mode }, 1, t + 1e-6) < 1e-3, mode + ' at ' + t);
});
test('building starts with fewer notes than it ends with', () => {
  const n = P.notes({ ...base, unfold: 'build' }), a = n.filter(x => x.t < 15).length, b = n.filter(x => x.t >= 45).length;
  assert.ok(a < b);
});
test('no note falls outside the event', () => assert.ok(P.notes(base).every(x => x.t >= 0 && x.t < base.d)));
test('one group still plays, and is always together', () => { assert.ok(P.notes({ ...base, groups: 1 }).length); assert.deepEqual(P.meetings({ ...base, groups: 1 }), [0]); });

/* Filling in and emptying, line by line */
const four = { ...base, on: [0, 3, 4, 6], groups: 1 };
test('filling in turns one rest into a note on each line', () => {
  const q = P.lines({ ...four, unfold: 'build' });
  assert.deepEqual(q.on, [[0], [0, 6], [0, 3, 6], [0, 3, 4, 6]]); assert.ok(q.each);
  assert.deepEqual(P.lines({ ...four, unfold: 'thin' }).on, [...q.on].reverse()); assert.equal(P.lines(four), null);
});
test('a loop too short for every line takes bigger steps, and still ends on the whole rhythm', () => {
  const q = P.lines({ ...four, unfold: 'build', d: 4.1 }); assert.equal(q.on.length, 2); assert.deepEqual(q.on.at(-1), four.on); assert.equal(q.each, false);
  assert.match(P.words({ ...four, unfold: 'build', d: 4.1 }).join(' '), /some rests into notes/); assert.equal(P.lines({ ...four, unfold: 'build', d: 2 }), null);
});
test('players go down the lines, and back up when the rhythm empties again', () => {
  const walk = (e, n) => { const q = P.lines(e); return [q, Array.from({ length: n }, (_, c) => P.lineAt(q, c))]; };
  const [a, down] = walk({ ...four, unfold: 'build' }, 30); assert.equal(down.at(-1), 3); assert.equal(down.filter(x => x === 0).length, a.times);
  const [b, both] = walk({ ...four, unfold: 'arch' }, 30); assert.deepEqual([...new Set(both.map((x, i) => (x !== both[i - 1] ? i : -1)).filter(i => i >= 0))].map(i => both[i]), [0, 1, 2, 3, 2, 1, 0]);
  assert.equal(both.filter(x => x === 3).length, b.middle);
});
test('playback plays exactly the notes on the printed line', () => {
  for (const unfold of ['build', 'thin', 'arch']) for (const d of [9, 31, 60, 200]) {
    const e = { ...four, unfold, d }, q = P.lines(e), long = 8 * P.stepSec(e), notes = P.notes(e);
    if (q) for (let c = 0; (c + 1) * long <= d; c++) assert.deepEqual(notes.filter(n => n.t >= c * long - 1e-6 && n.t < (c + 1) * long - 1e-6).map(n => Math.round((n.t - c * long) / P.stepSec(e))), q.on[P.lineAt(q, c)], `${unfold}, ${d} s, time ${c + 1}`);
  }
});
test('the words say the loop keeps its length, and who decides when to move on', () => {
  const say = x => P.words({ ...four, unfold: 'build', ...x }).at(-1);
  assert.match(say(), /^Fill in the rhythm\. Play each line \d+ times, then go to the next\. Each line turns one rest into a note\. Keep counting through the rests\.$/);
  assert.match(say({ next: 'free' }), /when you like, but stay within one line/); assert.match(say({ next: 'cue' }), /conductor signals/); assert.match(say({ unfold: 'thin' }), /one note into a rest/); assert.match(say({ unfold: 'arch' }), /back up/);
  assert.match(P.words({ ...base, mode: 'length', lens: [8, 9] })[1], /rest for 1 eighth note at the end/); assert.match(P.words({ ...base, mode: 'length', lens: [8, 7] })[1], /leave off the last eighth note/);
});

/* Sixteenths */
const fine = { ...four, unit: 16, steps: 16, on: [0, 3, 6, 7, 11, 14] };
test('a loop of sixteenths runs twice as fast as the same steps in eighths', () => { near(P.stepSec(fine), P.stepSec(four) / 2); near(P.notes(fine)[1].t, 3 * 0.125); });
test('sixteenths are gathered into beats, and nothing is lost or crosses one', () => {
  const q = P.written(fine); assert.deepEqual(q.beams, [[0], [3], [6, 7], [11], [14]]); assert.deepEqual(q.notes.map(n => n.len), [2, 1, 1, 1, 1, 2]);
  assert.deepEqual(P.written({ ...fine, on: [0] }).rests.filter(r => r.len === 4).map(r => r.s), [4, 8, 12]);
  for (const [steps, measure] of [[16, 16], [14, 14], [32, 16], [28, 14], [15, undefined], [80, 20]]) for (let k = 1; k < 40; k++) {
    const on = Array.from({ length: steps }, (_, i) => i).filter(i => (i * i * k + i) % 7 < 3 || !i), w = P.written({ ...fine, steps, measure, on }), all = [...w.notes, ...w.rests].sort((a, b) => a.s - b.s);
    let at = 0; for (const n of all) { assert.equal(n.s, at); at += n.len; const m = measure || steps; assert.equal(Math.floor((n.s % m) / 4), Math.floor(((n.s + n.len - 1) % m) / 4)); } assert.equal(at, steps); assert.deepEqual(w.notes.map(n => n.s), on);
  }
});
test('the words name the right note', () => assert.match(P.words({ ...fine, groups: 2, mode: 'length', lens: [16, 18] })[1], /rest for 2 sixteenth notes/));
