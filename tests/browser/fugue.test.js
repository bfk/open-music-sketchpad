/* Starting a fugue from a subject */
const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
const start = async ({ abc = '!p!E3 F G2 z B | A3 c F2 G F | E4', d = 120, home = true, more = '' } = {}) => { const p = await app.page({ width: 1180, height: 900 }); await p.ask(`(()=>{openPiece(blankPiece());makeEdit(()=>{const s=piece.sections[0];s.d=${d};s.pcs=[4,5,7,9,11,0,2];s.home=4;${home ? '' : 'delete s.home;'}s.pulse=[{at:0,bpm:60}];piece.ev.push(fixStaff({id:'st',type:'staff',lane:'p2',t:4,d:12,meter:'4/4',bars:3,abc:'${abc}'}));${more}});selected={k:'ev',id:'st'};redraw();showPanel()})()`); await p.click('#i-fugue summary'); return p; };
const press = (p, s) => p.ask(`document.querySelector(${JSON.stringify(s)}).click()`), plan = p => p.ask('fugueOptions.plan.map(q=>[q.id,q.bar,q.level,q.how])');

test('a subject is planned, heard and written, and its marks are kept', async () => {
  const p = await start(), all = await p.ask('JSON.stringify(piece)'); assert.deepEqual(await plan(p), [['p2', 0, 4, 'mode'], ['p1', 2, 9, 'mode'], ['p3', 6, 4, 'mode'], ['p4', 8, 9, 'mode']]); assert.match(await p.see('#i-fugue'), /13 measures in all/);
  await p.click('#f-go'); await p.until("document.querySelector('[data-f-hear]')"); await p.click('[data-f-hear="0"]'); await p.until('playing'); assert.equal(await p.ask('JSON.stringify(piece)'), all);
  await p.click('[data-f-use="0"]'); assert.deepEqual(await p.ask('piece.ev.map(e=>[e.lane,e.t,e.d,e.bars,e.fill]).sort()'), ['p1', 'p2', 'p3', 'p4'].map(l => [l, 4, 52, 13, 13])); assert.match(await p.ask("eventById('st').abc"), /^!p!E3 F G2 z B \| A3 c F2 G F \| E4/); assert.deepEqual(await p.ask('Format.problems(piece)'), []); await p.click('#undo'); assert.equal(await p.ask('JSON.stringify(piece)'), all); await p.fine(); await p.close();
});
test('the plan can be changed a block at a time', async () => {
  const p = await start(); await p.click('[data-entry="p3"]'); await p.choose('#f-bar', '3'); await p.choose('#f-level', '7'); await press(p, '#f-how [value=key]'); assert.deepEqual((await plan(p)).find(q => q[0] === 'p3'), ['p3', 3, 7, 'key']);
  assert.ok(!(await p.ask("[...document.querySelector('#f-bar').options].map(o=>+o.value)")).includes(2)); // Part 1 has that one
  await press(p, '[data-entry="p4"]'); await press(p, '#f-out'); assert.equal((await plan(p)).length, 3); await press(p, '[data-enter="p4"]'); assert.deepEqual((await plan(p)).at(-1), ['p4', 5, 4, 'mode']); await press(p, '#f-go'); await p.until("document.querySelector('[data-f-use]')"); await press(p, '[data-f-use="0"]'); assert.equal(await p.ask('piece.ev.length'), 4); await p.fine(); await p.close();
});
test('it says what is in the way', async () => {
  const says = async (o, re) => { const p = await start(o); assert.match(await p.see('#f-missing'), re); await p.fine(); await p.close(); };
  await says({ abc: '' }, /Write a subject/); await says({ home: false }, /home note/); await says({ d: 30 }, /needs 9 measures.*room for 6/); await says({ abc: Array(9).fill('E4 G4').join(' | ') }, /too long/);
  const later = await start({ more: "piece.ev.push(fixStaff({id:'b',type:'staff',lane:'p1',t:30,d:4,meter:'4/4',bars:1,abc:'A8'}))" }); assert.match(await later.see('#f-missing'), /Part 1 already has notes in these 13 measures/); await later.close();
  const p = await start({ more: "piece.ev.push(fixStaff({id:'b',type:'staff',lane:'p1',t:4,d:4,meter:'4/4',bars:1,abc:'A8'}))" }); assert.deepEqual((await plan(p)).map(q => q[0]), ['p2', 'p3', 'p4']); assert.match(await p.see('.plan'), /Has notes already/); await p.fine(); await p.close();
});
test('links can be longer, shorter or left out, and a part can rest', async () => {
  const p = await start(), bars = () => p.ask('fugueOptions.plan.map(q=>q.bar)'); assert.deepEqual(await bars(), [0, 2, 6, 8]); await press(p, '#f-link [value="0"]'); assert.deepEqual(await bars(), [0, 2, 4, 6]); assert.match(await p.see('#i-fugue'), /9 measures in all/); await press(p, '#f-link [value="1"]'); assert.deepEqual(await bars(), [0, 2, 5, 7]);
  await press(p, '[data-entry="p2"]'); assert.equal(await p.see('#f-bar'), null); assert.equal(await p.see('#f-out'), null); await press(p, '#f-rest'); assert.equal(await p.ask("fugueOptions.plan[0].rest"), true); await press(p, '#f-go'); await p.until("document.querySelector('[data-f-use]')"); await press(p, '[data-f-use="0"]'); assert.deepEqual(await p.ask('[...new Set(piece.ev.map(e=>e.bars))]'), [11]); assert.deepEqual(await p.ask('Format.problems(piece)'), []); await p.fine(); await p.close();
  const small = await start({ d: 41 }); assert.equal(await small.ask('fugueOptions.link'), 0); assert.equal(await small.see('#f-missing'), null); await small.close(); // it only offers what there's room for
});
