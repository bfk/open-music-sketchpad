/* Writing other parts against a line */
const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
const start = async (more = {}) => { const p = await app.page({ width: 1180, height: 900 }); await p.ask(`(()=>{openPiece(blankPiece());makeEdit(()=>{const s=piece.sections[0];s.pcs=[2,3,5,7,9,10,0];s.home=${more.home === undefined ? 2 : 'undefined'};if(s.home===undefined)delete s.home;s.pulse=${more.free ? '[]' : '[{at:0,bpm:60}]'};piece.ev.push(fixStaff({id:'st',type:'staff',lane:'p2',t:4,d:24,meter:'4/4',bars:6,abc:'${more.abc ?? 'D8 | F4 _E4 | G6 F2 | _E4 A4 | A4 G4 | F8'}'}))});selected={k:'ev',id:'st'};redraw();showPanel()})()`); await p.click('#i-parts summary'); return p; };
const count = (p, s) => p.ask(`document.querySelectorAll(${JSON.stringify(s)}).length`);

test('versions are shown and heard without touching the piece, and the one chosen goes in', async () => {
  const p = await start(), all = await p.ask('JSON.stringify(piece)'); assert.deepEqual(await p.ask("['p1','p3','p4'].map(k=>document.querySelector('#c-job-'+k).value)"), ['counter', 'echo', 'bass']); assert.equal(await count(p, '.cad'), 2);
  await p.click('#c-go'); assert.equal(await count(p, '.offer'), 3); await p.click('[data-c-hear="0"]'); assert.ok(await p.ask('playing')); assert.equal(await p.ask('JSON.stringify(piece)'), all);
  await p.click('[data-c-use="1"]'); assert.deepEqual(await p.ask("piece.ev.filter(e=>e.id!=='st').map(e=>[e.type,e.lane,e.t,e.d]).sort()"), [['staff', 'p1', 4, 24], ['staff', 'p3', 4, 24], ['staff', 'p4', 4, 24]]); assert.deepEqual(await p.ask('Format.problems(piece)'), []); assert.match(await p.see('#i-parts'), /Delete a staff/); await p.click('#undo'); assert.equal(await p.ask('JSON.stringify(piece)'), all); await p.fine(); await p.close();
});
test('jobs and cadences are followed, and one part can be written again', async () => {
  const p = await start(); await p.choose('#c-job-p1', 'none'); await p.choose('#c-job-p3', 'together'); await p.click('[data-cad="1"] [data-how=open]'); assert.equal(await p.ask("document.querySelector('[data-cad=\"1\"] [data-how=open]').getAttribute('aria-pressed')"), 'true'); await p.click('#c-go'); await p.click('[data-c-use="0"]');
  assert.deepEqual(await p.ask("piece.ev.map(e=>e.lane).sort()"), ['p2', 'p3', 'p4']); const last = () => p.ask("Counterpoint.sung(leadOf(piece.ev.find(e=>e.lane==='p4'))).at(-1).m%12"); assert.notEqual(await last(), 2);
  const kept = await p.ask("piece.ev.find(e=>e.lane==='p3').abc"); await p.ask("(()=>{makeEdit(()=>{piece.ev=piece.ev.filter(e=>e.lane!=='p4')});refreshPanel()})()"); assert.match(await p.see('#i-parts'), /listen to Part 3/); await p.click('[data-cad="1"] [data-how=resolve]'); await p.click('#c-go'); await p.click('[data-c-use="0"]'); assert.equal(await last(), 2); assert.equal(await p.ask("piece.ev.find(e=>e.lane==='p3').abc"), kept); await p.fine(); await p.close();
});
test('empty staves are filled, and can still be added alone', async () => {
  const p = await start(); await p.click('#i-match'); assert.equal(await p.ask('piece.ev.length'), 4); await p.click('#c-go'); await p.click('[data-c-use="0"]'); assert.equal(await p.ask('piece.ev.length'), 4); assert.ok(await p.ask('piece.ev.every(e=>!blankStaff(e))')); await p.fine(); await p.close();
});
test('it says what it needs first', async () => {
  let p = await start({ home: null }); assert.match(await p.see('#c-missing'), /home note/); await p.choose('#c-home', '2'); assert.equal(await p.ask('piece.sections[0].home'), 2); assert.equal(await p.see('#c-missing'), null); await p.close();
  p = await start({ free: true }); assert.match(await p.see('#c-missing'), /pulse/); await p.close(); p = await start({ abc: '' }); assert.match(await p.see('#c-missing'), /Write a line/); await p.fine(); await p.close();
});
test('every part given a job is written or accounted for, and says what it is', async () => {
  const p = await start({ abc: 'A3 B ^c B | F2 e3 d ^F2 | D4 A4 | G2 A2 _B4 | A4 G4 | D8' }); await p.click('#c-go'); const said = await p.ask("[...document.querySelectorAll('#side .offer ul')].map(u=>u.innerText)"); assert.equal(said.length, 3); for (const t of said) { for (const n of ['Part 1', 'Part 3', 'Part 4']) assert.match(t, new RegExp(n)); assert.match(t, /echo, .* later, following \d+ of your 6 measures|couldn’t echo/); } await p.fine(); await p.close();
});
test('it says where the line leaves the mode, and the parts can stay', async () => {
  let p = await start(); assert.equal(await p.see('#c-follow'), null); await p.close(); p = await start({ abc: 'D4 A4 | F4 E4 | =B4 ^c4 | d8 | A4 G4 | D8' }); assert.match(await p.see('#i-parts'), /leaves the mode/i); assert.match(await p.see('#i-parts'), /Measure 2.*Measure 3/s); await p.click('#c-follow [value=stay]'); assert.equal(await p.ask('counterOptions.follow'), false); await p.choose('#c-job-p1', 'none'); await p.choose('#c-job-p3', 'none'); await p.click('#c-go');
  assert.ok(await p.ask("counterIdeas.list.every(q=>q.parts.every(x=>Counterpoint.sung(x.v).every(n=>[2,3,5,7,9,10,0].includes(n.m%12))))")); await p.fine(); await p.close();
});
test('Hear it works again after the device has taken the sound away', async () => {
  const p = await start(); await p.click('#c-go'); await p.click('[data-c-hear="0"]'); await p.until('playing'); await p.ask('window.first=audio;0');
  await p.ask('audio.suspend().then(()=>0)'); await p.until('!playing', 'playback to end when the sound goes'); // and not sit there looking as if it's playing
  await p.ask('(()=>{audio.resume=()=>new Promise(()=>{})})()'); await p.click('[data-c-hear="1"]'); await p.until('playing', 'a new clock'); assert.ok(await p.ask('audio!==first&&first.state==="closed"')); const at = await p.ask('playhead'); await p.wait(300); assert.ok(await p.ask('playhead') > at);
  await p.fine(); await p.close();
});
test('hearing versions one after another follows only the last', async () => {
  const p = await start(); await p.click('#c-go'); for (let i = 0; i < 9; i++) await p.click(`[data-c-hear="${i % 3}"]`); await p.until('playing');
  const per = await p.ask("(async()=>{let n=0,f=0;const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=g=>{if(g===followPlayhead)n++;return raf(g)};for(;f<20;f++)await new Promise(raf);return n/f})()"); assert.ok(per < 1.3, `${per} a frame`); await p.click('#play'); assert.equal(await p.ask('playing'), false); await p.fine(); await p.close();
});
