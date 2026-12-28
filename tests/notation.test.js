const test = require('node:test'), assert = require('node:assert');
const N = require('../app/notation.js');
const mid = s => N.parse(s).flatMap(n => n.p.map(N.midi));

test('ABC pitches: C is middle C, c the octave above', () => assert.deepEqual(mid("C c C, c' ^F _B"), [60, 72, 48, 84, 66, 70]));
test('accidentals last until the barline', () => assert.deepEqual(mid('^F F F F F F F F F'), [66, 66, 66, 66, 66, 66, 66, 66, 65]));
test('lengths, in ticks', () => assert.deepEqual(N.parse('A A2 A/ A3 A3/2 z4').map(n => n.len), [12, 24, 6, 36, 18, 48]));
test('triplets fill one quarter note', () => assert.equal(N.parse('(3ABc').reduce((a, n) => a + n.len, 0), 24));
test('text survives a round trip', () => {
  for (const s of ['!p!A2 B c | d4', '(3ABc d2 z4', "^F =F _B, c'/ [CEG]2- [CEG]2", '(A B) .c A3/2 B/']) {
    const a = N.parse(s), b = N.parse(N.write(a)); assert.deepEqual([...b], [...a], s);
  }
});
test('a note over a barline is split and tied', () => {
  const l = N.layout(N.parse('A6 B4'), N.meter('4/4'));
  assert.deepEqual(l.map(n => [n.t, n.len, n.tieTo]), [[0, 72, false], [72, 24, true], [96, 24, false]]);
});
test('eighth notes beam in twos in 4/4 and threes in 6/8', () => {
  const g = (s, m) => N.layout(N.parse(s, N.meter(m).bar), N.meter(m)).map(n => n.beam?.length);
  assert.deepEqual(g('ABcd', '4/4'), [2, 2, 2, 2]); assert.deepEqual(g('ABcdef', '6/8'), Array(6).fill(3));
});
test('7/8 is grouped 2+2+3', () => assert.deepEqual(N.meter('7/8').beats, [24, 24, 36]));
test('nonsense metres are refused', () => { assert.equal(N.meter('4/5'), null); assert.equal(N.meter('waltz'), null); });
test('concert C reads as D for B flat, A for E flat, G for F, F for G', () => {
  const c = { st: 28, ac: 0 }, r = id => { const q = N.READ.find(x => x.id === id), s = N.shift(c, q.dm, q.ds); return ['C', 'D', 'E', 'F', 'G', 'A', 'B'][s.st % 7] + s.ac; };
  assert.deepEqual(['bb', 'eb', 'f', 'g'].map(r), ['D0', 'A0', 'G0', 'F0']);
});
test('transposing keeps the sounding interval', () => { for (let m = 40; m < 90; m++) for (const q of N.READ) assert.equal(N.midi(N.shift(N.plain(m), q.dm, q.ds)), m + q.dm); });
test('the octave moves only when a part would not fit the clef', () => {
  assert.equal(N.reading('bb', { clef: 'treble', lo: 60, hi: 81 }).oct, 0);
  assert.ok(N.reading('bb', { clef: 'bass', lo: 36, hi: 57 }).oct > 0);
  assert.equal(N.reading('eb', { clef: 'treble', lo: 67, hi: 88 }).oct, -1);
});
test('instruments are grouped by the key they read in', () => {
  assert.deepEqual(N.instruments('Clarinet, Alto sax, Violin, Flute, Trumpet').map(q => [q.id, q.names.length]), [['bb', 2], ['eb', 1], ['ct', 2]]);
  const id = s => N.instruments(s)[0].id;
  assert.deepEqual(['Alto flute', 'French horn', 'Viola', 'Bass clarinet', 'E♭ clarinet', 'Double bass', 'Theremin', 'Tenor sax', 'Cor anglais'].map(id), ['g', 'f', 'ca', 'bb', 'eb', 'cb', '', 'bb', 'f']);
});
test('transposed passages show every accidental they need', () => {
  const mt = N.meter('4/4'), q = N.READ.find(r => r.id === 'bb'), shown = s => N.layout(N.transpose(N.parse(s), q.dm, q.ds), mt).map(n => n.show[0] ? n.p[0].ac : null);
  assert.deepEqual(shown('E2 F2 B,2 E2'), [1, null, 1, null]); // F sharp, G, C sharp, then F sharp again in the same bar
  assert.deepEqual(shown('_B2 _E2'), [null, null]);            // C and F, no accidentals left
});
test('unfinished bars are filled with rests', () => {
  const mt = N.meter('4/4'), f = N.fill(N.parse('A2 B'), mt, 2);
  assert.equal(f.reduce((a, n) => a + n.len, 0), 192); assert.ok(f.slice(2).every(n => n.auto && !n.p.length)); assert.equal(f.at(-1).len, 96);
});

test('chords and words survive a round trip, sorted from the bottom', () => {
  const n = N.parse('"^Pick one"[GCE]4 [_Bd]2 "sing" z2');
  assert.deepEqual(n[0].p.map(N.midi), [60, 64, 67]); assert.equal(n[0].text, 'Pick one'); assert.equal(n[2].text, 'sing');
  assert.equal(N.write(n), '"^Pick one"[CEG]4 [_Bd]2 "^sing"z2 |');
});

test('accents, fermatas and hairpins survive a round trip', () => {
  const t = '!p!!<(!A2 B2 !<)!!>!c2 !tenuto!!fermata!z2 |';
  const n = N.parse(t); assert.deepEqual(N.hairpins(n), [[0, 2, '<']]); assert.ok(n[2].acc && n[3].fer && n[3].ten); assert.equal(N.write(n), t);
});
test('broken hairpins are mended', () => {
  const n = N.parse('!<(!A B !>(!c d'); assert.deepEqual(N.hairpins(n), [[0, 1, '<'], [2, 3, '>']]);
  N.setHairpins(n, [[1, 3, '>']]); assert.deepEqual(N.hairpins(N.parse(N.write(n))), [[1, 3, '>']]);
});
test('a crescendo rises to the dynamic it leads to, and an accent sticks out', () => {
  const v = N.loudness(N.parse('!p!!<(!A B c d !<)!!f!e !>!f g'));
  for (let i = 1; i < 5; i++) assert.ok(v[i] > v[i - 1]);
  assert.equal(v[4], 0.67); assert.ok(v[5] > v[6]); assert.equal(v[6], 0.67);
});
test('a long note keeps its fermata and hairpin on the right piece when a barline splits it', () => {
  const l = N.layout(N.parse('!<(!!<)!!>!!fermata!A12'), N.meter('4/4')); assert.equal(l.length, 2);
  assert.ok(l[0].acc && l[0].h0 && !l[0].fer && !l[0].h1 && l[1].fer && l[1].h1 && !l[1].acc);
});
test('exact pitches become high, middle and low', () => {
  const st = N.roughen(N.parse('A, E B [A,B]'), 3).map(q => q.p.map(z => z.st)); assert.deepEqual(st, [[30], [34], [38], [30, 38]]);
  assert.deepEqual(N.rough(N.parse('A, B'), 1).map(q => q.p[0].st), [34, 34]);
});

test('a set of pitches gets one letter each where it can', () => {
  const L = pcs => require('../app/notation.js').lettering(pcs).map((a, i) => a === null ? '-' : 'CDEFGAB'[i] + ({ 1: '#', '-1': 'b' }[a] || '')).join(' ');
  assert.equal(L([2, 3, 5, 7, 9, 10, 0]), 'C D Eb F G A Bb'); assert.equal(L([2, 4, 6, 7, 9, 11, 0]), 'C D E F# G A B'); assert.equal(L([1, 3, 5, 6, 8, 10, 0]), 'C Db Eb F Gb Ab Bb'); assert.equal(L([9, 11, 0, 2, 4, 5, 8]), 'C D E F G# A B'); assert.equal(L([2, 7, 9, 0]), 'C D - - G A -'); assert.equal(L([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), 'C D E F G A B');
});
