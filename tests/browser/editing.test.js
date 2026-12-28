const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open, text } = require('./app.js');
const RIVER = JSON.parse(text('pieces/river.json')), show = p => p.ask('openPiece(readPiece(args[0]))', JSON.stringify(RIVER));
let app; before(async () => { app = await open(); }); after(() => app.close());
const blank = async p => { await p.click('[data-shape=blank]'); await p.click('#h-go'); };
/* a place on the score: seconds, and how far down the parts */
const spot = (p, t, v) => p.ask(`(()=>{const r=document.querySelector('#score').getBoundingClientRect();return[r.x+screenMap.x(${t}),r.y+${v}*PART_HEIGHT*zoom]})()`);
const hit = (p, find) => p.ask(`(()=>{const e=piece.ev.find(${find}),r=document.querySelector('#hits [data-id="'+e.id+'"]').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`);
/* on the note editor's staff: a beat, counting from 0 and by its marks, and a step, where 30 is the bottom line in treble clef */
const onStaff = async (p, beat, step) => { await p.where('#ed'); return p.ask(`(()=>{const s=document.querySelector('#ed'),b=s.parentElement,xs=[...document.querySelector('#ed-bar .beats').getAttribute('d').matchAll(/M([\\d.]+)/g)].map(m=>+m[1]),i=Math.floor(args[0]),x=xs[i]+(args[0]-i)*(xs[i+1]-xs[i]);b.scrollLeft=Math.max(0,x-150);const r=s.getBoundingClientRect();return[r.x+x,r.y+124-(args[1]-30)*7]})()`, beat, step); };
const tapStaff = async (p, beat, step) => p.clickAt(...await onStaff(p, beat, step));
const now = p => p.see('#ed-now');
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
  await p.click('[data-e=fer]'); await p.click('[data-e=acc]'); await p.click('[data-e=chord]'); await tapStaff(p, 0, 37); assert.match(await abc(p), /^("\^Pick one")?\[Ae\]2 c2/); await p.click('[data-e=sharp]'); assert.match(await abc(p), /\[A\^e\]2/); await p.click('[data-e=nat]'); await tapStaff(p, 0, 37); assert.match(await abc(p), /"?A2 c2/);
  await p.click('[data-e=chord]'); await p.click('[data-e=rest]'); assert.match(await abc(p), /z2 c2/); await p.fine(); await p.close();
});
test('a tap puts a note on the beat it lands on, and leaves the rests before it', async () => {
  const p = await app.page(); await staff(p, ''); await p.ask("makeEdit(()=>{piece.sections[0].pulse=[{at:0,bpm:60}];fixStaff(piece.ev[0])}),showPanel()"); assert.match(await now(p), /Tap a rest to put a quarter note/); await tapStaff(p, 2, 33); assert.equal(await abc(p), 'z4 A2'); assert.match(await now(p), /A4.*quarter note, measure 1, beat 3/s); assert.equal(await p.ask('noteEditor.i'), 1);
  await tapStaff(p, 0, 35); assert.equal(await abc(p), 'c2 z2 A2'); await tapStaff(p, 5, 31); assert.equal(await abc(p), 'c2 z2 A2 z2 | z2 F2'); await p.click('#undo'); await p.click('#undo'); assert.equal(await abc(p), 'z4 A2'); await p.fine(); await p.close();
});
test('what was just added can be changed straight away, and the rest stays put', async () => {
  const p = await app.page(); await staff(p, 'A2 c2 e4'); await p.click('[data-len="12"]'); assert.equal(await abc(p), 'A z c2 e4 |'); await p.click('[data-e=up]'); assert.equal(await abc(p), 'B z c2 e4 |'); await tapStaff(p, .5, 33); assert.equal(await abc(p), 'BA c2 e4 |'.replace('BA', 'B A'));
  await p.click('[data-len="24"]'); assert.equal(await abc(p), 'B A2 z e4 |'); assert.match(await p.see('#msg'), /covered the next note/); await p.click('#undo'); assert.equal(await abc(p), 'B A c2 e4 |');
  await p.click('#ed-back'); assert.match(await now(p), /B4/); await p.click('[data-e=close]'); assert.equal(await abc(p), 'A c2 e4'); await p.click('[data-e=room]'); assert.match(await abc(p), /^z A c2 e4/); await p.fine(); await p.close();
});
test('a note is grabbed anywhere along it, and slides before you let go', async () => {
  const p = await app.page(); await staff(p, 'A8 | c8'); await tapStaff(p, 2.2, 40); assert.equal(await abc(p), 'A8 | c8'); assert.match(await now(p), /A4.*whole/s); // a tap only selects
  const [x, y] = await onStaff(p, 1, 40); await p.mouse('mouseMoved', x, y, { button: 'none' }); await p.mouse('mousePressed', x, y); await p.mouse('mouseMoved', x, y - 14, { buttons: 1 }); assert.match(await now(p), /C5/); assert.equal(await abc(p), 'A8 | c8'); await p.mouse('mouseMoved', x, y - 21, { buttons: 1 }); await p.mouse('mouseReleased', x, y - 21); await p.wait(40); assert.equal(await abc(p), 'd8 | c8 |');
  await p.click('#undo'); assert.equal(await abc(p), 'A8 | c8'); await p.fine(); await p.close();
});
test('a finger can place a note and correct it before lifting, and a swipe along the ruler changes nothing', async () => {
  const p = await app.page({ width: 390, height: 844, touch: true }); await staff(p, 'A2 z2 c4 | A8 | A8'); let [x, y] = await onStaff(p, 1, 33); await p.fingers([[x, y]], [[x, y - 14]]); assert.equal(await abc(p), 'A2 c2 c4 | A8 | A8 |');
  [x, y] = await onStaff(p, 2, 33); const was = await p.ask("document.querySelector('.strip').scrollLeft"); [x, y] = await p.where('#ed-bar'); await p.fingers([[200, y]], [[80, y]]); assert.equal(await abc(p), 'A2 c2 c4 | A8 | A8 |'); assert.ok(await p.ask("document.querySelector('.strip').scrollLeft") > was + 40); await p.fine(); await p.close();
});
test('triplets are made from a note and filled in by tapping', async () => {
  const p = await app.page(); await staff(p, 'A2 z2 c4'); await p.click('[data-len="12"]'); await p.click('[data-e=trip]'); assert.equal(await abc(p), '(3A z z z2 c4 |'); await tapStaff(p, .4, 34); await tapStaff(p, .75, 35); assert.equal(await abc(p), '(3A B c z2 c4 |'); assert.match(await now(p), /triplet eighth/); await p.click('[data-e=trip]'); assert.equal(await abc(p), 'A z z2 c4 |'); await p.fine(); await p.close();
});
test('the delete key takes out the note selected, not the whole staff', async () => {
  const p = await app.page(); await staff(p, 'A2 c2'); await p.key('Delete'); assert.equal(await abc(p), 'z2 c2'); await p.close();
});
test('the buttons show the note they will change', async () => {
  const p = await app.page(); await staff(p, 'A3 c e4'); const lit = () => p.ask("[...document.querySelectorAll('#side .keys [aria-pressed=true]')].map(b=>b.dataset.len||b.dataset.e).join()"); assert.equal(await lit(), '24,dot,nat'); await p.click('#ed-on'); assert.equal(await lit(), '12,nat'); await p.click('#ed-on'); await p.click('#ed-on'); assert.equal(await p.see('#side .does'), 'Next note'); assert.equal(await p.see('[data-e=tie]'), null); await p.fine(); await p.close();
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
test('taps and slides keep to the section, and the buttons can leave it', async () => {
  const p = await app.page(); await staff(p, ''); const field = q => p.ask(`makeEdit(()=>{piece.sections[0].pulse=[{at:0,bpm:60}];piece.sections[0].pcs=[${q}];delete piece.sections[0].home;piece.ev[0].abc='';fixStaff(piece.ev[0])}),noteEditor.i=-1,showPanel()`);
  await field('2,3,5,7,9,10,0'); await tapStaff(p, 0, 30); assert.equal(await abc(p), '_E2'); await p.click('[data-e=nat]'); assert.equal(await abc(p), 'E2'); await tapStaff(p, 1, 30); assert.equal(await abc(p), 'E2 E2'); await tapStaff(p, 4, 30); assert.equal(await abc(p), 'E2 E2 z4 | _E2'); // the measure remembers, and the next one starts afresh
  await p.click('[data-e=up]'); assert.match(await now(p), /F4/); await p.click('[data-e=down]'); assert.match(await now(p), /E♭4/);
  await field('2,7,9,0'); await tapStaff(p, 0, 30.2); assert.equal(await abc(p), 'D2'); await tapStaff(p, 1, 31); assert.equal(await abc(p), 'D2 G2'); await p.click('[data-e=down]'); assert.equal(await abc(p), 'D2 F2');
  const [x, y] = await onStaff(p, 0, 29); await p.mouse('mouseMoved', x, y, { button: 'none' }); await p.mouse('mousePressed', x, y); const seen = []; for (let k = 1; k <= 8; k++) { await p.mouse('mouseMoved', x, y - 7 * k, { buttons: 1 }); seen.push((await now(p)).split(/\s/)[0]); } await p.mouse('mouseReleased', x, y - 56); assert.deepEqual([...new Set(seen)], ['D4', 'G4', 'A4', 'C5', 'D5']);
  await field(''); await tapStaff(p, 0, 30); assert.equal(await abc(p), 'E2'); await p.fine(); await p.close();
});
test('a blank piece starts on the white notes', async () => {
  const p = await app.page(); await blank(p); assert.deepEqual(await p.ask('[piece.sections[0].pcs.slice().sort((a,b)=>a-b),piece.sections[0].home]'), [[0, 2, 4, 5, 7, 9, 11], 2]); await p.close();
});
test('a new note survives a finger that drifts, and follows it to another beat', async () => {
  const p = await app.page({ width: 820, height: 1180, touch: true }); const drop = async (dx, dy) => { await p.ask("(()=>{makeEdit(()=>{piece.ev[0].abc='A2';fixStaff(piece.ev[0])});noteEditor.i=0;noteEditor.len=24;showPanel()})()"); const [x, y] = await onStaff(p, 1, 33); await p.fingers([[x, y]], [[x + dx, y + dy]]); assert.equal(await p.ask('noteEditor.i') > 0, true); return abc(p); };
  await staff(p, 'A2'); assert.equal(await drop(0, -21), 'A2 d2'); assert.equal(await drop(18, -21), 'A2 d2'); assert.equal(await drop(-18, -21), 'A2 d2'); assert.equal(await drop(25, -2), 'A2 A2'); assert.equal(await drop(70, -4), 'A2 z2 A2'); assert.equal(await drop(70, -28), 'A2 z2 e2'); assert.equal(await drop(-60, 0), 'A2 A2'); await p.fine(); await p.close(); // it can't land on the note before
});
test('a note already there slides to another beat, if there is room', async () => {
  const p = await app.page({ width: 820, height: 1180, touch: true }); await staff(p, 'A2 z2 c2 z2 |'); const slide = async (beat, step, to) => { const [x, y] = await onStaff(p, beat, step), [x2] = await onStaff(p, to, step); await p.fingers([[x, y]], [[x2, y + 3]]); };
  await slide(0, 33, 1); assert.equal(await abc(p), 'z2 A2 c2 z2 |'); assert.match(await now(p), /A4/); await slide(1, 33, 3); assert.equal(await abc(p), 'z4 c2 A2 |'); await slide(2, 35, 3); assert.equal(await abc(p), 'z4 c2 A2 |'); await slide(3, 33, 0); assert.equal(await abc(p), 'A2 z2 c2 z2 |'); await p.click('#undo'); assert.equal(await abc(p), 'z4 c2 A2 |'); await p.fine(); await p.close();
});
test('touching empty space lets go of a note, and then the lengths are for the next one', async () => {
  const p = await app.page({ width: 820, height: 1180, touch: true }); await staff(p, ''); await tapStaff(p, 0, 33); const on = () => p.ask('noteEditor.i'), text = 'A2', blanks = { heading: '#side h2', name: '#ed-now', ruler: '#ed-bar', title: '#side .does' };
  for (const [name, s] of Object.entries(blanks)) { await p.ask('(()=>{noteEditor.i=0;showPanel()})()'); await p.click(s); await p.wait(40); assert.equal(await on(), -1, name); assert.equal(await abc(p), text); assert.ok(await p.see('#ed-now'), name); }
  await p.click('[data-len="48"]'); assert.equal(await abc(p), 'A2'); await tapStaff(p, 1, 35); assert.equal(await abc(p), 'A2 c4');
  const score = await p.ask("(()=>{const r=document.querySelector('#scroll').getBoundingClientRect();return[r.right-60,r.bottom-60]})()"); await p.clickAt(...score); await p.wait(40); assert.equal(await on(), -1); assert.ok(await p.see('#ed-now')); // the panel stays for the next note
  await p.click('[data-len="12"]'); await p.click('[data-e=dot]'); await tapStaff(p, 3, 34); assert.equal(await on(), 2); assert.equal(await p.ask('noteEditor.dot'), true); assert.deepEqual(await p.ask('Notation.parse(piece.ev[0].abc).map(n=>n.len)'), [24, 48, 18]);
  await p.clickAt(...score); await p.wait(40); await p.clickAt(...score); await p.wait(450); await p.clickAt(...score); assert.equal(await p.see('#ed-now'), null); await p.fine(); await p.close();
});
test('controls, scrolling and the staff itself do not let go of a note', async () => {
  const p = await app.page({ width: 820, height: 900, touch: true }); await staff(p, 'A2 c2'); const on = () => p.ask('noteEditor.i'); await p.click('[data-e=stac]'); assert.equal(await on(), 0); await tapStaff(p, 0, 33); assert.equal(await on(), 0); const [x, y] = await p.where('#side .does'); await p.fingers([[x, y]], [[x, y - 90]]); assert.equal(await on(), 0); await p.key('Escape'); assert.equal(await on(), -1); assert.ok(await p.see('#ed-now')); await p.key('Escape'); assert.equal(await p.see('#ed-now'), null); await p.fine(); await p.close();
});
