const { test, before, after } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { open, makeHub, text, ROOT } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
/* Three clips of eight seconds that loop from 4 to 6, on cues at 0, 3 and 20 */
const FILM = fs.readFileSync(path.join(ROOT, 'tests/fixtures/clip.mp4')), AT = 'bfk/open-music-sketchpad/video/short/', BASE = JSON.parse(text('pieces/river.json'));
const loop = file => ({ file, fade: .5, from: 4, to: 6 }), make = cues => JSON.stringify({ ...BASE, video: 'bfk/open-music-sketchpad/short', ev: cues.map(([id, t, clip]) => ({ id, type: 'cue', lane: '', t, d: 0, text: '', ...(clip ? { clip } : {}) })) });
const THREE = [['a', 0, loop('1.mp4')], ['b', 3, loop('2.mp4')], ['c', 20, loop('3.mp4')]], ALL = { [AT + '1.mp4']: FILM, [AT + '2.mp4']: FILM, [AT + '3.mp4']: FILM };
const page = async ({ raw = ALL, cues = THREE, unfold = true, ...more } = {}) => { const hub = makeHub(); hub.raw = raw; const p = await app.page({ hub, ...more }); await p.ask('openPiece(readPiece(args[0]))', make(cues)); if (unfold) await p.click('#v-open'); return p; };
const films = p => p.hub.asked, seen = p => p.ask("[...document.querySelectorAll('#v-picture video')].map(v=>[Math.round(v.currentTime*100)/100,+v.style.opacity,v.paused])");
const near = async (p, from = 0, by = .35) => { const [now, [at]] = await p.ask("[playhead,[...document.querySelectorAll('#v-picture video')].map(v=>v.currentTime)]"); assert.ok(Math.abs(at - (now - from)) < by, `the picture is at ${at}, and the music at ${now - from}`); };

test('the video is folded away at first, and nothing is downloaded until Play', async () => {
  const p = await page({ unfold: false }); assert.equal(await p.see('#v-box'), null); assert.equal(await p.ask("document.querySelector('#v-open').getAttribute('aria-expanded')"), 'false'); await p.click('#play'); await p.until('playing&&playhead>.4'); await p.click('#play'); assert.deepEqual(films(p), [], 'downloaded while folded away');
  await p.click('#v-open'); await p.until("/The whole video is/.test(document.querySelector('#v-say').textContent)"); assert.deepEqual(films(p), []); await p.click('#v-open'); assert.equal(await p.see('#v-box'), null); await p.fine(); await p.close();
});
test('the picture follows the sound from cue to cue', async () => {
  const p = await page(); await p.click('#play'); await p.until('playing&&playhead>1.5'); assert.deepEqual(films(p), Object.keys(ALL)); assert.equal(await p.see('#v-say'), null);
  assert.deepEqual((await seen(p)).map(v => v[1]), [1]); await near(p); await p.until("shots.at(-1).name==='2.mp4'&&shots.length===1&&playhead>4"); await near(p, 3); await p.click('#play'); assert.ok((await seen(p)).every(v => v[2])); await p.fine(); await p.close();
});
test('unfolding it while the music plays joins in without stopping the music', async () => {
  const p = await page({ unfold: false }); await p.click('#play'); await p.until('playing&&playhead>.6'); const was = await p.ask('playRequest'); await p.click('#v-open'); await p.until('shots.at(-1)?.full'); assert.equal(await p.ask('playRequest'), was); await p.click('#v-open'); assert.equal((await seen(p)).length, 0); assert.equal(await p.ask('playing'), true); await p.fine(); await p.close();
});
test('a clip goes round its loop until the next cue', async () => {
  const p = await page(); await p.click('#play'); await p.until('playing'); await p.ask('seekTo(8.6)'); await p.until('playing&&shots[0]?.name==="2.mp4"'); // 5.6 seconds into a clip that loops from 4 to 6
  await p.until('playhead>9.3&&playhead<9.9'); assert.equal((await seen(p)).length, 2, 'no crossfade'); await p.until('playhead>10.4'); const [a, ...rest] = await seen(p); assert.ok(rest.every(v => v[1] < 1)); assert.ok(a[0] >= 4 && a[0] < 6.2, 'at ' + a[0]);
  await p.ask('seekTo(4)'); await p.until('playing&&playhead>4.4'); await near(p, 3); await p.fine(); await p.close();
});
test('a clip without a loop stays on its last picture', async () => {
  const p = await page({ cues: [['a', 0, { file: '1.mp4' }]] }); await p.click('#play'); await p.until('playing'); await p.ask('seekTo(7.5)'); await p.until('playing&&playhead>9.5'); const [a, ...rest] = await seen(p); assert.equal(rest.length, 0); assert.ok(a[0] > 7.8, 'at ' + a[0]); assert.equal(a[1], 1); await p.fine(); await p.close();
});
/* It used to jump whenever it was a quarter of a second out. Where a jump takes longer than that, it never caught up, and showed the same second again and again */
test("a device that's slow to jump doesn't get stuck jumping", async () => {
  const before = `{const P=HTMLMediaElement.prototype,get=k=>Object.getOwnPropertyDescriptor(P,k),d=get('currentTime'),s=get('seeking'),r=get('playbackRate'),play=P.play;window.jumps=0;
    const freeze=(v,ms)=>{clearTimeout(v._t);v._w=1;r.set.call(v,0);v._t=setTimeout(()=>{v._w=0;r.set.call(v,v._r||1);v.dispatchEvent(new Event('seeked'))},ms)};
    Object.defineProperty(P,'currentTime',{get(){return d.get.call(this)},set(v){window.jumps++;d.set.call(this,v);freeze(this,600)}});Object.defineProperty(P,'seeking',{get(){return !!this._w||s.get.call(this)}});
    Object.defineProperty(P,'playbackRate',{get(){return this._r||1},set(v){this._r=v;if(!this._w)r.set.call(this,v)}});P.play=function(){freeze(this,500);return play.call(this)}}`;
  const p = await page({ before, cues: [['a', 0, { file: '1.mp4' }]] }); await p.click('#play'); await p.until('playing&&playhead>1.5'); await p.click('#play'); await p.click('#v-open'); await p.click('#v-open'); await p.wait(700); await p.ask('window.jumps=0'); await p.click('#play'); await p.until('playing'); const from = await p.ask('playhead'); await p.until(`playhead>${from}+3.5`);
  assert.ok(await p.ask('jumps') <= 1, await p.ask('jumps') + ' jumps'); await near(p); await p.fine(); await p.close();
});
test('moving the playhead while stopped moves the picture', async () => {
  const p = await page(); await p.click('#play'); await p.until('playing'); await p.click('#play'); await p.ask('seekTo(22)'); await p.until("shots[0]?.name==='3.mp4'"); await p.wait(500); const [a] = await seen(p); assert.ok(Math.abs(a[0] - 2) < .15, 'at ' + a[0]); assert.equal(a[1], 1); assert.equal(a[2], true); await p.fine(); await p.close();
});
test('poem lines show with the picture as they fall due, and can be hidden', async () => {
  const p = await page(); assert.equal(await p.see('#v-poem'), null, 'a piece with no poem has no button for it');
  await p.ask("makeEdit(()=>piece.ev.push({id:'w',type:'poem',lane:piece.lanes[0].id,t:.5,d:1.5,text:'<i>so</i>\\ndark'}))"); assert.equal(await p.see('#v-words'), ''); await p.click('#play'); await p.until("playhead>.7&&document.querySelector('#v-words').innerText.trim()"); assert.equal(await p.see('#v-words'), '<i>so</i>\ndark');
  await p.click('#v-poem'); assert.equal(await p.see('#v-words'), ''); await p.click('#v-poem'); await p.until('playhead>2.2'); assert.equal(await p.see('#v-words'), ''); await p.click('#play'); await p.ask('seekTo(1)'); assert.match(await p.see('#v-words'), /dark/); await p.fine(); await p.close();
});
test('stopping while the video loads means it stays stopped', async () => {
  const p = await page(); await p.click('#play'); await p.click('#play'); await p.wait(500); assert.equal(await p.ask('playing'), false); await p.fine(); await p.close();
});
test('the music still plays when a clip is missing', async () => {
  const p = await page({ raw: {} }); await p.click('#play'); await p.until('playing&&playhead>.3'); await p.until("/1.mp4 isn't at/.test(document.querySelector('#v-say').textContent)"); await p.fine(); await p.close();
});
test("a section's settings choose its clips, how they fade and what they do at the end", async () => {
  const [first, second] = BASE.sections, p = await page({ cues: [['x', 5]] }), tap = id => p.click(`[data-sec="${id}"]`), clips = () => p.ask('Clips.cues(piece.ev).map(e=>[e.t,e.clip])');
  await tap(first.id); await p.until("document.querySelectorAll('#sv-0-file option').length===4"); assert.match(await p.see('#sv-said'), /^3 clips at/); await p.choose('#sv-0-file', '2.mp4'); assert.deepEqual(await clips(), [[0, { file: '2.mp4', fade: 1 }]]); // it added the cue
  await p.fill('#sv-0-fade', '2.5'); await p.choose('#sv-0-end', 'loop'); await p.fill('#sv-0-from', '0:04.5'); await p.fill('#sv-0-to', '7'); assert.deepEqual((await clips())[0][1], { file: '2.mp4', fade: 2.5, from: 4.5, to: 7 }); assert.equal(await p.ask("document.querySelector('#sv-0-from').value"), '0:04.5');
  await p.fill('#sv-0-to', '5'); assert.equal((await clips())[0][1].to, 7, 'a loop under a second'); await p.fill('#sv-0-fade', 'x'); assert.equal((await clips())[0][1].fade, 2.5); assert.deepEqual(await p.ask('Format.problems(piece)'), []);
  await p.choose('#sv-1-file', '3.mp4'); assert.equal((await clips()).length, 2); assert.equal(await p.ask("piece.ev.filter(e=>e.type==='cue').length"), 2); await p.choose('#sv-0-end', ''); assert.deepEqual((await clips())[0][1], { file: '2.mp4', fade: 2.5 }); await p.choose('#sv-0-file', ''); assert.equal((await clips()).length, 1);
  await tap(second.id); await p.until("document.querySelector('#sv-0-file')"); assert.equal(await p.ask("document.querySelectorAll('[id^=sv-][id$=-file]').length"), 1); await p.click('#undo'); assert.equal((await clips()).length, 2);
  await p.ask("(()=>{selected={k:'ev',id:'x'};showPanel()})()"); await p.until("document.querySelectorAll('#cv-0-file option').length===4"); await p.choose('#cv-0-file', '1.mp4'); assert.equal(await p.ask("eventById('x').clip.file"), '1.mp4'); await p.fine(); await p.close();
});
test('a video is optional: it can be added to any piece, moved, and removed', async () => {
  const p = await page({ unfold: false, raw: {} }); await p.ask('(()=>{delete piece.video;for(const e of piece.ev)delete e.clip;redraw()})()'); assert.equal(await p.see('#video'), null); await p.click(`[data-sec="${BASE.sections[0].id}"]`); await p.click('#s-video summary'); await p.click('#sv-add');
  assert.equal(await p.ask('piece.video'), 'bfk/open-music-sketchpad/' + BASE.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')); assert.ok(await p.see('#v-box') !== null); await p.until("/nothing at/.test(document.querySelector('#sv-said').textContent)"); assert.match(await p.ask("document.querySelector('#s-video a').href"), /^https:\/\/github\.com\/bfk\/open-music-sketchpad\/upload\/video\//);
  await p.click('#x'); await p.click('#piece'); await p.fill('#p-video', 'http://nowhere'); assert.match(await p.ask('piece.video'), /^bfk/); await p.fill('#p-video', 'a/b/c'); assert.equal(await p.ask('piece.video'), 'a/b/c'); await p.click('#p-novideo'); assert.equal(await p.ask('piece.video'), undefined); assert.equal(await p.see('#video'), null); await p.click('#p-vid summary'); assert.ok(await p.see('#p-addvideo')); await p.fine(); await p.close();
});
test('nothing overlaps, and settings have the full height on a wide screen', async () => {
  for (const [width, height] of [[1280, 860], [1180, 820], [820, 1180], [390, 844]]) {
    const p = await page({ width, height }), box = () => p.ask("['#video','#scroll','#side','footer','header'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom}})");
    for (const settings of [false, true]) {
      if (settings) await p.click('#piece'); await p.wait(80); const [v, s, a, f, h] = await box(), at = JSON.stringify([width, settings, v, s, a, f]);
      assert.ok(v.t >= h.b - 1 && v.b <= s.t + 1 && s.b <= f.t + 1 && f.b <= height + 1 && s.b - s.t > 120, at); assert.equal(await p.ask('document.documentElement.scrollWidth>innerWidth'), false, at);
      if (settings && width >= 900) assert.ok(Math.abs(a.t - h.b) < 2 && Math.abs(a.b - f.t) < 2 && a.l >= v.r - 1, at); if (settings && width < 900) assert.ok(a.t >= s.b - 1 && a.b <= f.t + 1, at);
    }
    await p.close();
  }
});
