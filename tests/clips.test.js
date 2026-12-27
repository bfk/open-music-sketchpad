const test = require('node:test'), assert = require('node:assert');
const Clips = require('../app/clips.js'), Format = require('../app/format.js'), T = require('../tools/pieces.js');
const clip = { file: 'a.mp4', from: 72, to: 92, fade: 4 };
test('a clip runs, then goes round its hold for as long as it takes', () => {
  assert.equal(Clips.placeIn(clip, 0), 0); assert.equal(Clips.placeIn(clip, 91), 91); assert.equal(Clips.placeIn(clip, 92), 72); assert.equal(Clips.placeIn(clip, 113), 73); assert.equal(Clips.laps(clip, 113), 2);
});
test('a cue without a clip leaves the picture alone', () => {
  const ev = [{ type: 'cue', id: 'a', t: 0, clip: 'x' }, { type: 'cue', id: 'b', t: 5 }, { type: 'cue', id: 'c', t: 9, clip: 'y' }, { type: 'note', id: 'd', t: 9.5, clip: 'z' }];
  assert.equal(Clips.cueAt(ev, 0).id, 'a'); assert.equal(Clips.cueAt(ev, 7).id, 'a'); assert.equal(Clips.cueAt(ev, 60).id, 'c'); assert.equal(Clips.cueAt(ev.slice(1), 6), null);
});
test('clips only ever come from a video branch on GitHub', () => {
  const at = Clips.place('bfk/open-music-sketchpad/feel-my-goosebumps'); assert.equal(Clips.address(at, 'clips.json'), 'https://raw.githubusercontent.com/bfk/open-music-sketchpad/video/feel-my-goosebumps/clips.json');
  for (const bad of ['', 'one/two', 'https://example.com/a/b', 'a/../b', 'a/b/../c', 'a/b/c?d', null, 5]) assert.equal(Clips.place(bad), null, String(bad));
});
test('mistakes in a list of clips are described', () => {
  assert.deepEqual(Clips.problems({ v: 1, clips: { a: clip } }), []); assert.equal(Clips.problems({}).length, 1);
  assert.match(Clips.problems({ v: 1, clips: { a: { ...clip, file: '../a.mp4' }, b: { ...clip, to: 73 } } }).join(' '), /a: file.*b: from and to/);
});
test('a piece can have a video, and each cue a clip', () => {
  const p = T.read(T.find()[0]); p.video = 'a/b/c'; p.ev.find(e => e.type === 'cue').clip = 'night'; assert.deepEqual(Format.problems(p), []); assert.match(Format.text(p), /"video": "a\/b\/c"/);
  p.video = 'http://x'; p.ev.find(e => e.type === 'cue').clip = '../x'; assert.match(Format.problems(p).join(' '), /owner\/repo\/folder.*clip/);
});
test('a piece with a video names a clip that it starts with', () => {
  for (const q of T.find()) { const p = T.read(q); if (p.video) assert.equal(Clips.cues(p.ev)[0]?.t, 0, q.file); }
});
