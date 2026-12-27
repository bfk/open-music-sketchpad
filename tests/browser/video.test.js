const { test, before, after } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { open, makeHub, text, ROOT } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
/* Three clips of eight seconds that hold from 4 to 6, on cues at 0, 3 and 20 */
const FILM = fs.readFileSync(path.join(ROOT, 'tests/fixtures/clip.mp4')), AT = 'bfk/films/video/short/', clip = file => ({ file, from: 4, to: 6, fade: .5, bytes: FILM.length });
const PIECE = (() => { const p = JSON.parse(text('pieces/river.json')); p.video = 'bfk/films/short'; p.ev = [['a', 0, 'one'], ['b', 3, 'two'], ['c', 20, 'three']].map(([id, t, clip]) => ({ id, type: 'cue', lane: '', t, d: 0, text: '', clip })); return JSON.stringify(p); })();
const page = async (more = {}, raw) => { const hub = makeHub(); hub.raw = raw || { [AT + 'clips.json']: JSON.stringify({ v: 1, clips: { one: clip('1.mp4'), two: clip('2.mp4'), three: clip('3.mp4') } }), [AT + '1.mp4']: FILM, [AT + '2.mp4']: FILM, [AT + '3.mp4']: FILM }; const p = await app.page({ hub, ...more }); await p.ask('openPiece(readPiece(args[0]))', PIECE); return p; };
const films = p => p.asked.filter(f => f.endsWith('.mp4')), seen = p => p.ask("[...document.querySelectorAll('#v-picture video')].map(v=>[Math.round(v.currentTime*10)/10,+v.style.opacity,v.paused])");

test('nothing is downloaded until Play, then the picture follows the sound from cue to cue', async () => {
  const p = await page(); await p.until("/The whole video is/.test(document.querySelector('#v-say').textContent)"); assert.deepEqual(films(p.hub), []);
  await p.click('#play'); await p.until('playing&&playhead>1.5'); assert.deepEqual(films(p.hub), ['1', '2', '3'].map(n => AT + n + '.mp4')); assert.equal(await p.see('#v-say'), null);
  let [a, ...rest] = await seen(p); assert.equal(rest.length, 0); assert.equal(a[1], 1); assert.ok(Math.abs(a[0] - await p.ask('playhead')) < .5, 'out of step');
  await p.until("shots.at(-1).name==='two'&&shots.length===1&&playhead>4"); [a] = await seen(p); assert.ok(Math.abs(a[0] - (await p.ask('playhead') - 3)) < .5, 'the second clip is out of step'); await p.click('#play'); assert.ok((await seen(p)).every(v => v[2])); await p.fine(); await p.close();
});
test('a clip goes round its hold until the next cue', async () => {
  const p = await page(); await p.click('#play'); await p.until('playing'); await p.ask('seekTo(8.6)'); await p.until('playing&&shots[0]?.name==="two"'); // 5.6 seconds into a clip that holds from 4 to 6
  await p.until('playhead>9.3&&playhead<9.9'); assert.equal((await seen(p)).length, 2, 'no crossfade'); await p.until('playhead>10.4'); const [a, ...rest] = await seen(p); assert.ok(rest.every(v => v[1] < 1)); assert.ok(a[0] >= 4 && a[0] < 6.2, 'at ' + a[0]);
  await p.ask('seekTo(4)'); await p.until('playing&&playhead>4.4'); assert.ok(Math.abs((await seen(p))[0][0] - (await p.ask('playhead') - 3)) < .5, 'moving back'); await p.fine(); await p.close();
});
test('moving the playhead while stopped moves the picture', async () => {
  const p = await page(); await p.click('#play'); await p.until('playing'); await p.click('#play'); await p.ask('seekTo(22)'); await p.until("shots[0]?.name==='three'"); await p.wait(500); const [a] = await seen(p); assert.ok(Math.abs(a[0] - 2) < .15, 'at ' + a[0]); assert.equal(a[1], 1); assert.equal(a[2], true); await p.fine(); await p.close();
});
test('poem lines show over the picture as they fall due, and can be hidden', async () => {
  const p = await page(); assert.equal(await p.see('#v-poem'), null, 'a piece with no poem has no button for it');
  await p.ask("makeEdit(()=>piece.ev.push({id:'w',type:'poem',lane:piece.lanes[0].id,t:.5,d:1.5,text:'<i>so</i>\\ndark'}))"); assert.equal(await p.see('#v-words'), ''); await p.click('#play'); await p.until("playhead>.7&&document.querySelector('#v-words').innerText.trim()"); assert.equal(await p.see('#v-words'), '<i>so</i>\ndark');
  await p.click('#v-poem'); assert.equal(await p.see('#v-words'), ''); await p.click('#v-poem'); await p.until('playhead>2.2'); assert.equal(await p.see('#v-words'), ''); await p.click('#play'); await p.ask('seekTo(1)'); assert.match(await p.see('#v-words'), /dark/); await p.fine(); await p.close();
});
test('stopping while the video loads means it stays stopped', async () => {
  const p = await page(); await p.click('#play'); await p.click('#play'); await p.wait(500); assert.equal(await p.ask('playing'), false); await p.fine(); await p.close();
});
test('the music still plays when the video is missing or hidden', async () => {
  const p = await page({}, {}); await p.until("/no clips at/.test(document.querySelector('#v-say').textContent)"); await p.click('#play'); await p.until('playing&&playhead>.3'); await p.click('#v-hide'); assert.equal(await p.see('#video'), null); assert.equal(await p.ask('playing'), true); await p.click('#v-back'); assert.ok(await p.see('#video')); await p.fine(); await p.close();
});
test('a cue chooses its clip, and the piece where they are', async () => {
  const p = await page(); await p.ask("(()=>{selected={k:'ev',id:'c'};showPanel()})()"); await p.until("document.querySelectorAll('#i-clip option').length===4"); await p.choose('#i-clip', 'one'); assert.equal(await p.ask("eventById('c').clip"), 'one'); await p.choose('#i-clip', ''); assert.equal(await p.ask("'clip' in eventById('c')"), false);
  await p.ask("(()=>{selected={k:'piece'};showPanel()})()"); await p.fill('#p-video', 'http://nowhere'); assert.equal(await p.ask('piece.video'), 'bfk/films/short'); await p.fill('#p-video', ''); assert.equal(await p.ask('piece.video'), undefined); assert.equal(await p.see('#video'), null); await p.click('#undo'); assert.ok(await p.see('#video')); await p.fine(); await p.close();
});
test('a piece without a video looks as it always did, and the video leaves room for the score', async () => {
  for (const [width, height] of [[1180, 820], [390, 844]]) {
    const p = await page({ width, height }); const [v, s, f, wide] = await p.ask("[document.querySelector('#video'),document.querySelector('#scroll'),document.querySelector('footer')].map(e=>{const r=e.getBoundingClientRect();return[r.top,r.bottom]}).concat(document.documentElement.scrollWidth)");
    assert.ok(v[1] <= s[0] + 1 && s[1] <= f[0] + 1 && f[1] <= height + 1 && s[1] - s[0] > 150, JSON.stringify([width, v, s, f])); assert.ok(wide <= width); await p.click('#piece'); assert.ok(await p.see('#p-video') !== null); await p.click('#x');
    await p.ask('(()=>{delete piece.video;redraw()})()'); assert.equal(await p.see('#video'), null); assert.ok(await p.ask("document.querySelector('#scroll').clientHeight") > s[1] - s[0]); await p.close();
  }
});
