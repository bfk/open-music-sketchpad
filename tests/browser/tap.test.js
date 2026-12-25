/* Tap a loop, on a phone */
const test = require('node:test'), assert = require('node:assert');
const { open, makeHub } = require('./app.js');
let app; test.before(async () => { app = await open(); }); test.after(() => app.close());
const phone = more => app.page({ width: 390, height: 780, phone: true, touch: true, file: 'tap.html', ...more });
const TOKEN = "localStorage.setItem('oms:token','github_pat_good')";
/* tap at these sixteenths after the count, a little early or late */
const tapAt = (p, steps) => p.ask("new Promise(done=>{let i=0;const f=()=>{const x=(audio.currentTime-soundDelay()-startTime)/STEP;if(i<args[0].length&&x>=args[0][i]+(i%2?-.2:.2)){tap();i++}i>=args[0].length?done([...on].sort((a,b)=>a-b)):setTimeout(f,4)};f()})", steps);
const kept = { v: 1, name: 'Bus stop', meter: '4/4', steps: 16, on: [0, 3, 6, 11], parts: [0, -2, 3], unfold: 'none' };

test('a phone opens Tap a loop, a tablet opens the sketchpad, and a link to a piece opens the piece', async () => {
  const where = async o => { const p = await app.page(o), at = await p.ask('location.pathname'); await p.close(); return at.split('/').pop(); };
  assert.equal(await where({ width: 390, height: 780, phone: true }), 'tap.html'); assert.equal(await where({ width: 820, height: 1180, phone: true }), 'index.html'); assert.equal(await where({ width: 390, height: 780, phone: true, at: 'river' }), 'index.html');
  const p = await phone(); assert.match(await p.ask("document.querySelector('header a').href"), /\?score$/); await p.close();
});
test('tapping lands on the nearest sixteenth, and a box fixes a mistake', async () => {
  const p = await phone(); assert.match(await p.see('#say'), /Pick a time signature/); await p.click('#pad'); assert.match(await p.see('#say'), /four|4 clicks/);
  assert.deepEqual(await tapAt(p, [0, 3, 6, 7, 11, 17]), [0, 1, 3, 6, 7, 11]); await p.click('.grid button:nth-child(2)'); assert.deepEqual(await p.ask('notesInOrder()'), [0, 3, 6, 7, 11]); assert.equal(await p.see('#kept'), null); await p.fine(); await p.close();
});
test('parts join, change length and leave, and it says when they meet', async () => {
  const p = await phone(); await p.click('#pad'); await tapAt(p, [0, 6]); await p.click('#next'); assert.match(await p.see('#say'), /every 20 seconds/); await p.click('#add'); await p.click('#add'); assert.equal(await p.ask('parts.length'), 4); assert.equal(await p.see('#add'), null);
  await p.ask("[...document.querySelectorAll('.controls button')].filter(b=>b.textContent==='Remove').slice(1).forEach(b=>b.click())"); await p.ask("[...document.querySelectorAll('.controls button')].find(b=>b.textContent==='Remove').click()"); assert.equal(await p.ask('parts.length <= 2'), true); await p.fine(); await p.close();
});
test('filling in starts everyone together on one note', async () => {
  const p = await phone(); await p.ask('openLoop(args[0])', kept); await p.click('#fill'); await p.until('nextStep > 4'); assert.deepEqual(await p.ask('parts.map(q=>[q.line,q.begins===unfoldAt])'), [[1, true], [1, true], [1, true]]);
  assert.deepEqual(await p.ask('[0,1,2,3,9].map(n=>notesOnLine(unfoldAt+n*lineLength()))'), [1, 2, 3, 4, 4]); await p.click('#empty'); assert.deepEqual(await p.ask('[0,1,2,3,9].map(n=>notesOnLine(unfoldAt+n*lineLength()))'), [4, 3, 2, 1, 1]); await p.fine(); await p.close();
});
test('keeping saves one file, and it can be opened, changed and kept again', async () => {
  const p = await phone({ before: TOKEN }); await p.ask('openLoop(args[0])', kept); await p.click('#keep'); await p.fill('#k-name', 'Night bus'); await p.click('#k-form .go'); await p.until("kept.name === 'Night bus'");
  assert.deepEqual(JSON.parse(p.hub.files['loops/night-bus.json'].text), { ...kept, name: 'Night bus' }); assert.equal(await p.see('#keep'), 'Kept'); await p.click('#again'); await p.until("document.querySelector('[data-loop]')");
  await p.click('[data-loop=night-bus]'); await p.until("kept.name === 'Night bus'"); assert.equal(await p.see('#keep'), 'Kept'); await p.ask("[...document.querySelectorAll('.controls button')].find(b=>b.textContent==='Longer').click()"); assert.equal(await p.see('#keep'), 'Keep');
  await p.click('#keep'); await p.click('#k-form .go'); await p.until("!document.querySelector('#keeping').open"); assert.deepEqual(JSON.parse(p.hub.files['loops/night-bus.json'].text).parts, [0, -1, 3]); await p.fine(); await p.close();
});
test("somebody else's loop with the same name isn't overwritten", async () => {
  const p = await phone({ before: TOKEN, files: { 'loops/bus-stop.json': 'theirs' } }); await p.ask('openLoop(args[0])', kept); await p.click('#keep'); await p.fill('#k-name', 'Bus stop'); await p.click('#k-form .go'); await p.until("document.querySelector('#k-say').textContent"); assert.match(await p.see('#k-say'), /already a loop/); assert.equal(p.hub.files['loops/bus-stop.json'].text, 'theirs'); await p.close();
});
test('without a token it sends you to connect, and the loop is still there afterwards', async () => {
  const p = await phone(); await p.ask('openLoop(args[0])', kept); await p.click('#keep'); await p.ask("document.querySelector('#r-token').click()"); await p.until("location.pathname.endsWith('token.html') && document.readyState === 'complete' && document.querySelector('#t-form').onsubmit");
  await p.fill('#token', 'github_pat_good'); await p.click('#t-form button'); await p.until("location.pathname.endsWith('tap.html') && document.readyState === 'complete' && typeof on !== 'undefined' && on.size > 0"); assert.deepEqual(await p.ask('notesInOrder()'), kept.on);
  await p.click('#keep'); await p.fill('#k-name', 'x'); p.hub.down = true; await p.click('#k-form .go'); await p.until("document.querySelector('#k-say').textContent"); assert.match(await p.see('#k-say'), /Nothing was kept/); assert.equal(await p.ask('kept.name'), ''); await p.close();
});
test('a reload brings the sketch back, stopped', async () => {
  const p = await phone(); await p.ask('openLoop(args[0])', kept); await p.reload(); assert.deepEqual(await p.ask('[notesInOrder(),parts.map(q=>q.diff),running,isKept()]'), [kept.on, kept.parts, false, false]); await p.click('#again'); await p.reload(); assert.equal(await p.ask('on.size'), 0); await p.close();
});
test('everything fits a phone and is big enough to press', async () => {
  for (const width of [390, 360]) for (const [m, n] of [['4/4', 1], ['5/4', 4], ['7/8', 2]]) for (const where of ['tap', 'parts']) {
    const p = await phone({ width }), steps = { '4/4': 16, '5/4': 20, '7/8': 14 }[m] * n; await p.ask('openLoop(args[0],undefined,args[1])', { ...kept, meter: m, steps, parts: [0, -2, 3, 1] }, where);
    assert.deepEqual(await p.ask("[document.documentElement.scrollWidth>innerWidth,[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length&&!b.closest('.grid')).filter(b=>b.getBoundingClientRect().height<44||b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)]"), [false, []], `${width} ${m} ${where}`); await p.close();
  }
});
test('a kept loop can be used in a score, keeping its place, notes and length', async () => {
  const p = await app.page({ files: { 'loops/bus-stop.json': JSON.stringify(kept) } }); await p.click('[data-shape=blank]'); await p.click('#h-go');
  await p.ask("makeEdit(()=>{piece.sections[0].d=60;piece.sections[0].pulse=[{at:0,bpm:80}];piece.ev.push({id:'lp',type:'loop',lane:'p1',t:3,d:40,steps:8,on:[0,3],notes:[67,69],groups:1,mode:'shift',every:1,lens:[8,9,10,11],unfold:'none'})});selected={k:'ev',id:'lp'};setLevel('notes',0,0);showPanel()");
  await p.until("document.querySelector('#i-kept option[value=bus-stop]')"); await p.choose('#i-kept', 'bus-stop'); await p.until("piece.ev[0].unit === 16");
  assert.deepEqual(await p.ask("(({t,d,notes,steps,on,groups,mode,lens,measure})=>({t,d,notes,steps,on,groups,mode,lens,measure}))(piece.ev[0])"), { t: 3, d: 40, notes: [67, 69], steps: 16, on: [0, 3, 6, 11], groups: 3, mode: 'length', lens: [16, 14, 19, 19], measure: 16 });
  assert.deepEqual(await p.ask('Format.problems(JSON.parse(JSON.stringify(piece)))'), []); await p.ask('undo()').catch(() => p.click('#undo')); assert.equal(await p.ask('piece.ev[0].steps'), 8); await p.fine(); await p.close();
});
