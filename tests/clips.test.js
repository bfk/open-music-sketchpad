const test = require('node:test'), assert = require('node:assert');
const Clips = require('../app/clips.js'), Format = require('../app/format.js'), T = require('../tools/pieces.js');
const clip = { file: 'a.mp4', from: 72, to: 92, fade: 4 }, once = { file: 'a.mp4' };
test('a clip runs, then goes round its loop for as long as it takes', () => {
  assert.equal(Clips.placeIn(clip, 0), 0); assert.equal(Clips.placeIn(clip, 91), 91); assert.equal(Clips.placeIn(clip, 92), 72); assert.equal(Clips.placeIn(clip, 113), 73); assert.equal(Clips.laps(clip, 113), 2); assert.equal(Clips.placeIn(once, 113), 113);
});
test("a loop is kept inside the file's real length", () => {
  assert.equal(Clips.fit(clip, 94), clip); assert.deepEqual(Clips.fit(clip, 80), { ...clip, to: 80 }); assert.deepEqual(Clips.fit(clip, 60), { file: 'a.mp4', fade: 4 }); assert.equal(Clips.fit(once, 5), once);
});
test('a cue without a clip leaves the picture alone', () => {
  const x = { file: 'x.mp4' }, ev = [{ type: 'cue', id: 'a', t: 0, clip: x }, { type: 'cue', id: 'b', t: 5 }, { type: 'cue', id: 'c', t: 9, clip: x }, { type: 'note', id: 'd', t: 9.5, clip: x }];
  assert.equal(Clips.cueAt(ev, 0).id, 'a'); assert.equal(Clips.cueAt(ev, 7).id, 'a'); assert.equal(Clips.cueAt(ev, 60).id, 'c'); assert.equal(Clips.cueAt(ev.slice(1), 6), null);
});
test('the words on the picture are the lines being spoken', () => {
  const say = (id, lane, t, d, text) => ({ id, type: 'poem', lane, t, d, text }), lanes = [{ id: 'v', name: 'Swimmer' }, { id: 's', name: 'Shore' }], a = say('1', 'v', 5, 4, 'one\ntwo');
  assert.deepEqual(Clips.wordsAt({ lanes, ev: [a] }, 6), [{ who: '', text: 'one\ntwo' }]); assert.deepEqual(Clips.wordsAt({ lanes, ev: [a] }, 4), []); assert.deepEqual(Clips.wordsAt({ lanes, ev: [a] }, 9.5), []);
  const p = { lanes, ev: [a, say('2', 'v', 20, 5, 'both'), say('3', 's', 20, 5, 'both'), say('4', 's', 30, .3, 'quick'), say('5', 'v', 30.5, 3, 'next'), say('6', 'v', 40, 3, 'x'), say('7', 'v', 41, 3, 'y')] };
  assert.deepEqual(Clips.wordsAt(p, 6), [{ who: 'Swimmer', text: 'one\ntwo' }]); assert.deepEqual(Clips.wordsAt(p, 21), [{ who: 'Swimmer and Shore', text: 'both' }]);
  assert.deepEqual(Clips.wordsAt(p, 31).map(q => q.text), ['next', 'quick']); assert.deepEqual(Clips.wordsAt(p, 41.5).map(q => q.text), ['y']);
  assert.deepEqual(Clips.wordsAt({ ...p, lanes: [{ ...lanes[0], mute: true }, lanes[1]] }, 21), [{ who: 'Shore', text: 'both' }]);
});
test('clips only ever come from a video branch on GitHub', () => {
  const at = Clips.place('bfk/open-music-sketchpad/feel-my-goosebumps'); assert.equal(Clips.address(at, 'My clip (2).mp4'), 'https://raw.githubusercontent.com/bfk/open-music-sketchpad/video/feel-my-goosebumps/My%20clip%20(2).mp4');
  for (const bad of ['', 'one/two', 'https://example.com/a/b', 'a/../b', 'a/b/../c', 'a/b/c?d', null, 5]) assert.equal(Clips.place(bad), null, String(bad));
  for (const bad of ['../a.mp4', 'a/b.mp4', '.mp4', 'a.exe', 'a.mp4?x', '', null]) assert.equal(Clips.isFile(bad), false, String(bad));
});
test('a piece can have a video, and each cue a clip. Mistakes are described', () => {
  const p = T.read(T.find().find(q => q.name === 'river')), cue = p.ev.find(e => e.type === 'cue'); p.video = 'a/b/c'; cue.clip = once; assert.deepEqual(Format.problems(p), []); cue.clip = clip; assert.deepEqual(Format.problems(p), []); assert.match(Format.text(p), /"video": "a\/b\/c"/);
  for (const bad of ['night', {}, { file: '../x.mp4' }, { ...clip, to: 72.5 }, { file: 'a.mp4', from: 3 }, { ...clip, fade: -1 }]) { cue.clip = bad; assert.match(Format.problems(p).join(' '), /cue at .*clip/, JSON.stringify(bad)); }
  p.video = 'http://x'; assert.match(Format.problems(p).join(' '), /owner\/repo\/folder/);
});
test('a piece in the repo with a video starts with a clip', () => {
  for (const q of T.find()) { const p = T.read(q); if (p.video) assert.equal(Clips.cues(p.ev)[0]?.t, 0, q.file); }
});
