const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open, text } = require('./app.js');
const RIVER = JSON.parse(text('pieces/river.json')), show = p => p.ask('openPiece(readPiece(args[0]))', JSON.stringify(RIVER));
let app; before(async () => { app = await open(); }); after(() => app.close());
const blank = async p => { await p.click('[data-shape=blank]'); await p.click('#h-go'); };
/* a place on the score: seconds, and how far down the parts */
const spot = (p, t, v) => p.ask(`(()=>{const r=document.querySelector('#score').getBoundingClientRect();return[r.x+screenMap.x(${t}),r.y+${v}*PART_HEIGHT*zoom]})()`);
const hit = (p, find) => p.ask(`(()=>{const e=piece.ev.find(${find}),r=document.querySelector('#hits [data-id="'+e.id+'"]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
/* on the note editor's staff: x from its left edge, and a step, where 30 is the bottom line in treble clef */
const tapStaff = async (p, x, step) => { const [a, b] = await p.ask("(()=>{const r=document.querySelector('#ed').getBoundingClientRect();return[r.x,r.y]})()"); await p.clickAt(a + x, b + 112 - (step - 30) * 5.5); };
const abc = p => p.ask("piece.ev.find(e=>e.type==='staff').abc");
const staff = async (p, notes, more = {}) => { await blank(p); await p.ask("(()=>{makeEdit(()=>piece.ev.push({id:'st',type:'staff',lane:'p1',t:2,d:8,meter:'4/4',bars:2,abc:args[0],...args[1]}));setLevel('notes',0,0)})()", notes, more); await p.clickAt(...await hit(p, "e=>e.id==='st'")); await p.ask('noteEditor.i=0,showPanel()'); };

test('every tool makes something, and can be undone', async () => {
  const p = await app.page(); await blank(p);
  for (const [i, tool] of ['hold', 'cloud', 'cell', 'chord', 'loop', 'staff', 'poem', 'sample', 'note', 'cue'].entries()) {
    await p.click(`[data-tool=${tool}]`); await p.clickAt(...await spot(p, 10 + i * 9, i % 6 + .5)); assert.equal(await p.ask('piece.ev.at(-1)?.type'), tool); assert.equal(await p.ask('piece.ev.length'), i + 1, tool);
    if (await p.see('#x')) await p.click('#x'); await p.wait(60);
  }
  await p.click('[data-tool=line]'); await p.drag(...await spot(p, 10, 5.3), ...await spot(p, 40, 5.7)); assert.equal(await p.ask('piece.ev.at(-1).type'), 'line'); assert.deepEqual(await p.ask('Format.problems(piece)'), []);
  for (let i = 0; i < 11; i++) await p.click('#undo'); assert.equal(await p.ask('piece.ev.length'), 0); assert.equal(await p.ask("document.querySelector('#undo').disabled"), true); await p.fine(); await p.close();
});
test('the score refills its space when the side panel closes', async () => {
  const p = await app.page(); await blank(p); await p.click('#piece'); await p.wait(150); const narrow = await p.ask("document.querySelector('#score').clientWidth"); await p.click('#x'); await p.wait(150); assert.ok(await p.ask("document.querySelector('#score').clientWidth") > narrow + 200); await p.close();
});
test('notes are entered and changed in the panel', async () => {
  const p = await app.page(); await staff(p, 'A2 c2'); await p.click('[data-e=acc]'); await p.click('[data-e=fer]'); assert.equal(await abc(p), '!>!!fermata!A2 c2');
  await p.click('[data-e=fer]'); await p.click('[data-e=acc]'); await p.click('[data-e=chord]'); await tapStaff(p, 76, 37); assert.match(await abc(p), /^("\^Pick one")?\[Ae\]2 c2/); await p.click('[data-e=sharp]'); assert.match(await abc(p), /\[A\^e\]2/); await p.click('[data-e=nat]'); await tapStaff(p, 76, 37); assert.match(await abc(p), /"?A2 c2/);
  await p.click('[data-e=chord]'); await p.click('[data-e=rest]'); assert.match(await abc(p), /z/); await p.fine(); await p.close();
});
test('hairpins run to the next dynamic, and can be shortened', async () => {
  const p = await app.page(); await staff(p, 'A2 B2 c2 d2 | e2 f2 !f!g4'); await p.choose('#i-hair', '<'); assert.equal(await abc(p), '!<(!A2 B2 c2 d2 | e2 f2 !f!!<)!g4 |'); await p.click('#h-less'); assert.equal(await abc(p), '!<(!A2 B2 c2 d2 | e2 !<)!f2 !f!g4 |'); await p.choose('#i-hair', ''); assert.equal(await abc(p), 'A2 B2 c2 d2 | e2 f2 !f!g4 |'); await p.fine(); await p.close();
});
test('a staff can drop to fewer lines and use crosses', async () => {
  const p = await app.page(); await staff(p, 'A2 e2 a2 e2'); await p.choose('#i-lines', '3'); assert.equal(await abc(p), 'E2 B2 f2 B2 |'); await p.choose('#i-heads', 'x'); await p.click('#undo'); await p.click('#undo'); assert.equal(await abc(p), 'A2 e2 a2 e2'); await p.fine(); await p.close();
});
test('the pulse is shared, and written notes keep their place in beats when it changes', async () => {
  const p = await app.page(); await blank(p); await p.ask("makeEdit(()=>{piece.sections[0].pulse=[{at:0,bpm:60}];piece.ev.push({id:'st',type:'staff',lane:'p1',t:10.2,d:1,meter:'4/4',bars:2,abc:'A8'})})"); assert.deepEqual(await p.ask("[piece.ev[0].t,piece.ev[0].d]"), [10, 8]);
  await p.click('[data-pulse]'); await p.fill('#b-bpm', '120'); assert.deepEqual(await p.ask("[piece.ev[0].t,piece.ev[0].d]"), [5, 4]); await p.click('#b-new'); assert.equal(await p.ask('piece.sections[0].pulse.length'), 2); await p.choose('#b-on', '1'); assert.ok(await p.ask('piece.sections[0].pulse[1].bpm')); await p.click('#b-del'); assert.equal(await p.ask('piece.sections[0].pulse.length'), 1); await p.fine(); await p.close();
});
test('after an open section the clock starts again', async () => {
  const p = await app.page(); await show(p); const end = await p.ask('sectionSpans()[1].e'); await p.click(`[data-sec="${RIVER.sections[1].id}"]`); await p.click('#s-open');
  assert.equal(await p.ask(`clockTime(${end}+7)`), '0:07'); assert.ok(await p.ask("piece.ev.some(e=>e.go)")); assert.match(await p.see('#corner'), /^about/); assert.deepEqual(await p.ask('Format.problems(piece)'), []); await p.fine(); await p.close();
});
test('parts can start a section one at a time', async () => {
  const p = await app.page(); await show(p); await p.click(`[data-sec="${RIVER.sections[2].id}"]`); await p.click('#s-parts summary'); await p.click('#s-stag'); const t = await p.ask('sectionSpans()[2].t');
  assert.equal(await p.ask(`sectionAt(${t}+1,'p1').i`), 2); assert.equal(await p.ask(`sectionAt(${t}+1,'p4').i`), 1); await p.click('#s-tog'); assert.equal(await p.ask('anyStaggered()'), false); await p.fine(); await p.close();
});
test('playback starts, moves and stops', async () => {
  const p = await app.page(); await show(p); await p.click('#play'); await p.until('playhead>.2'); await p.click('#play'); assert.equal(await p.ask('playing'), false); assert.ok(await p.ask('playhead>.2'), 'pausing went back to the start'); assert.ok(await p.ask('planPlayback(0).length') > 500); await p.fine(); await p.close();
});
test('fingers: pinching steps the view, scrolling never moves the music, and dragging needs a tap first', async () => {
  const p = await app.page({ touch: true }); await show(p); const pinch = (a, b, y = 300) => p.fingers([[700 - a / 2, y], [700 + a / 2, y]], [[700 - b / 2, y], [700 + b / 2, y]]);
  await pinch(100, 180); assert.equal(await p.ask('viewLevel'), 'section'); await pinch(100, 180); assert.equal(await p.ask('viewLevel'), 'notes'); await pinch(100, 107); assert.equal(await p.ask('viewLevel'), 'notes'); await pinch(200, 120, 90); assert.equal(await p.ask('viewLevel'), 'section'); assert.equal(await p.ask('visualViewport.scale'), 1);
  await p.ask("(()=>{const e=piece.ev.find(e=>e.type==='line'&&e.t>284);window.id=e.id;setLevel('notes',e.t,200)})()"); const at = () => p.ask('eventById(id).t'), was = await at(), [x, y] = await p.ask("(()=>{const r=document.querySelector('#hits [data-id=\"'+id+'\"]').getBoundingClientRect();return[Math.max(r.x,100)+60,r.y+r.height/2]})()");
  await p.fingers([[x, y]], [[x - 50, y]]); assert.equal(await at(), was, 'a swipe moved it'); await p.ask(`setLevel('notes',${was},200)`); await p.fingers([[x, y]], [[x, y]], 1); await p.until("selected?.id===id"); await p.fingers([[x, y]], [[x + 60, y]]); assert.ok(await at() > was + .5, 'dragging after a tap did nothing'); await p.fine(); await p.close();
});
test('the first screen never overlaps itself', async () => {
  for (const width of [390, 800, 1180]) { const p = await app.page({ width }); const [a, b] = await p.ask("['.lib','.new'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return{x:r.x,y:r.y,r:r.right,b:Math.max(r.bottom,e.lastElementChild.getBoundingClientRect().bottom)}})"); assert.ok(a.b <= b.y + 1 || b.b <= a.y + 1 || a.r <= b.x + 1 || b.r <= a.x + 1, 'overlap at ' + width); await p.close(); }
});
test('on a phone nothing is too small to tap, and the page never slides sideways', async () => {
  for (const width of [390, 1180]) { const p = await app.page({ width, height: 780 }); assert.equal(await p.ask('document.documentElement.scrollWidth'), width); await show(p); await p.wait(100); assert.deepEqual(await p.ask("[...document.querySelectorAll('header button,footer button')].filter(b=>b.offsetParent).map(b=>[b.id||b.textContent,b.offsetWidth,b.offsetHeight]).filter(b=>b[1]<44||b[2]<44)"), []); assert.equal(await p.ask("document.querySelector('header').scrollWidth<=innerWidth"), true); assert.ok(await p.ask("document.querySelector('header').offsetHeight") < 125, 'the header takes too many rows'); await p.close(); }
});
test('awkward text cannot break the timing sheet', async () => {
  const p = await app.page(); await blank(p); await p.ask("makeEdit(()=>piece.ev.push({id:'n',type:'note',lane:'p1',t:1,d:5,text:args[0]}))", 'a | b \\| c\nd'); const row = (await p.ask('timingSheet()')).split('\n').find(l => l.includes('a \\| b')); assert.ok(row.endsWith('a \\| b \\\\\\| c / d |'), row); await p.close();
});
test('a loop can fill in, and you choose who moves it on', async () => {
  const p = await app.page(); await blank(p); await p.ask("makeEdit(()=>{piece.sections[0].d=60;piece.sections[0].pulse=[{at:0,bpm:80}];piece.ev.push({id:'lp',type:'loop',lane:'p1',t:0,d:40,steps:8,on:[0,3,4,6],notes:[67,69],groups:1,mode:'shift',every:1,lens:[8,9,10,11],unfold:'none'})});selected={k:'ev',id:'lp'};setLevel('notes',0,0);showPanel()");
  assert.ok(await p.see('#i-unfold'), 'the loop panel is open'); assert.equal(await p.see('#i-next'), null);
  await p.choose('#i-unfold', 'build'); assert.equal(await p.ask("document.querySelectorAll('.loop-rows rect').length"), 3, 'three new notes are ringed');
  await p.choose('#i-next', 'cue'); assert.equal(await p.ask("piece.ev[0].next"), 'cue'); assert.deepEqual(await p.ask('Format.problems(JSON.parse(JSON.stringify(piece)))'), []);
  await p.choose('#i-next', 'count'); assert.equal(await p.ask("'next' in piece.ev[0]"), false); await p.fine(); await p.close();
});
test('a loop can switch to sixteenths and back without changing what is heard', async () => {
  const p = await app.page(); await blank(p); await p.ask("makeEdit(()=>{piece.sections[0].d=60;piece.sections[0].pulse=[{at:0,bpm:80}];piece.ev.push({id:'lp',type:'loop',lane:'p1',t:0,d:40,steps:7,on:[0,3,4],notes:[67,69],groups:2,mode:'length',every:1,lens:[7,8,9,10],unfold:'build'})});selected={k:'ev',id:'lp'};setLevel('notes',0,0);showPanel()");
  const heard = () => p.ask("Phase.notes(steadyLoop(piece.ev[0]).z).map(n=>[n.g,Math.round(n.t*1000)])"), was = await heard();
  await p.choose('#i-unit', '16'); assert.deepEqual(await p.ask('[piece.ev[0].steps,piece.ev[0].on,piece.ev[0].lens,piece.ev[0].unit]'), [14, [0, 6, 8], [14, 16, 18, 20], 16]); assert.deepEqual(await heard(), was);
  assert.deepEqual(await p.ask('Format.problems(JSON.parse(JSON.stringify(piece)))'), []); await p.choose('#i-unit', '8'); assert.deepEqual(await heard(), was); await p.fine(); await p.close();
});
test('the buttons along the top never run into each other, and the title stays readable', async () => {
  const p = await app.page(); await show(p); await p.ask("makeEdit(()=>{piece.title='feel my goosebumps, a long title';piece.sections[0].d+=600})");
  for (const width of [360, 390, 480, 561, 600, 700, 760, 761, 820, 834, 900, 980, 981, 1024, 1180, 1400]) {
    await p.call('Emulation.setDeviceMetricsOverride', { width, height: 820, deviceScaleFactor: 1, mobile: false }); await p.wait(60);
    const [spill, title, off, high] = await p.ask("[[...document.querySelectorAll('header>*')].filter(e=>e.id!=='ttl'&&e.getClientRects().length&&e.scrollWidth>e.clientWidth+1).map(e=>e.id),document.querySelector('#ttl').clientWidth,[...document.querySelectorAll('header>*')].filter(e=>e.getBoundingClientRect().right>innerWidth).map(e=>e.id),document.querySelector('header').offsetHeight]");
    assert.deepEqual([spill, off], [[], []], 'at ' + width); assert.ok(title >= 60, `the title has ${title} at ${width}`); assert.ok(high < (width > 760 ? 70 : 120), `${high} high at ${width}`);
  }
  await p.close();
});
