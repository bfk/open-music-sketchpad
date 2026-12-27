/* The bar along the top: playing, where you are, and zoom. */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), { open } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
const blank = async p => { await p.click('[data-shape=blank]'); await p.click('#h-go'); };
/* A 40s, B open for 20s, C 100s, D 30s */
const page = async () => {
  const p = await app.page(); await blank(p);
  await p.ask("(()=>{makeEdit(()=>{const s=piece.sections[0];piece.sections=[['A',40],['B',20,true],['C',100],['D',30]].map(([name,d,open],i)=>({...s,id:'s'+i,name,d,pulse:[{at:0,bpm:null}],...(open?{open:true}:{})}))});selected=null;redraw();showPanel()})()");
  return p;
};
const at = p => p.ask("[document.querySelector('#clock span').textContent,document.querySelector('#clock b').textContent]");
const shown = p => p.ask('[screenMap.t(scroller.scrollLeft),screenMap.t(scroller.scrollLeft+visibleWidth())].map(Math.round)');
test('back and on step through the sections, and back returns to the start of this one first', async () => {
  const p = await page(); assert.deepEqual(await at(p), ['A', '0:00']); assert.equal(await p.ask("document.querySelector('#prev').disabled"), true);
  await p.click('#next'); assert.deepEqual(await at(p), ['B', '0:40']); await p.click('#next'); assert.deepEqual(await at(p), ['C', '0:00'], 'the clock starts again after an open section');
  await p.ask('seekTo(90)'); await p.click('#prev'); assert.equal(await p.ask('playhead'), 60); await p.click('#prev'); assert.equal(await p.ask('playhead'), 40);
  await p.ask('seekTo(170)'); assert.equal(await p.ask("document.querySelector('#next').disabled"), true); await p.fine(); await p.close();
});
test('in Section view, back and on turn the page and fit it to the section', async () => {
  const p = await page(); await p.ask("setLevel('section',0)"); assert.deepEqual(await shown(p), [0, 40]);
  await p.click('#next'); await p.click('#next'); assert.deepEqual(await shown(p), [60, 160]); await p.click('#prev'); assert.deepEqual(await shown(p), [40, 60]); await p.fine(); await p.close();
});
test('the page turns with the music, and stepping while it plays keeps it playing', async () => {
  const p = await page(); await p.ask("setLevel('section',0)"); await p.ask('seekTo(39.5)'); await p.click('#play'); assert.equal(await p.ask("document.querySelector('#play').getAttribute('aria-label')"), 'Pause');
  await p.until('playhead>40.3'); assert.deepEqual(await shown(p), [40, 60]); await p.click('#next'); await p.until('playing&&playhead>60.2'); assert.deepEqual(await shown(p), [60, 160]);
  await p.click('#play'); assert.equal(await p.ask("document.querySelector('#play').getAttribute('aria-label')"), 'Play'); assert.ok(await p.ask('playhead>60')); await p.fine(); await p.close();
});
test('a time can be typed, and counts on the clock that was showing', async () => {
  const p = await page(), type = async (t, key) => { await p.click('#clock'); await p.ask(`(()=>{const x=document.querySelector('#goto');x.value='${t}';x.dispatchEvent(new KeyboardEvent('keydown',{key:'${key}',bubbles:true}))})()`); };
  await type('0:45', 'Enter'); assert.equal(await p.ask('playhead'), 45); await p.ask('seekTo(70)'); await type('1:05', 'Enter'); assert.equal(await p.ask('playhead'), 125); assert.deepEqual(await at(p), ['C', '1:05']);
  await type('0:10', 'Escape'); assert.equal(await p.ask('playhead'), 125); await type('soon', 'Enter'); assert.equal(await p.ask('playhead'), 125); assert.equal(await p.ask("document.querySelector('#goto').hidden"), false); await p.fine(); await p.close();
});
test('zoom goes out and in on a narrow screen, by name on a wide one, and space still plays afterwards', async () => {
  const p = await page(), seen = q => p.ask(`!!document.querySelector('${q}').getClientRects().length`); await p.call('Emulation.setDeviceMetricsOverride', { width: 820, height: 1100, deviceScaleFactor: 1, mobile: false }); await p.wait(80);
  assert.deepEqual([await seen('#in'), await seen('[data-lv=whole]')], [true, false]); assert.equal(await p.ask("document.querySelector('#out').disabled"), true); await p.click('#in'); assert.equal(await p.ask('viewLevel'), 'section'); await p.click('#in'); assert.equal(await p.ask('viewLevel'), 'notes'); assert.equal(await p.ask("document.querySelector('#in').disabled"), true);
  await p.call('Emulation.setDeviceMetricsOverride', { width: 1300, height: 820, deviceScaleFactor: 1, mobile: false }); await p.wait(80); assert.deepEqual([await seen('#in'), await seen('[data-lv=whole]')], [false, true]); await p.click('[data-lv=whole]'); assert.equal(await p.ask('viewLevel'), 'whole');
  assert.equal(await p.ask('document.activeElement===document.body'), true); await p.fine(); await p.close();
});
test('every button in the bar has a name', async () => {
  const p = await page(); assert.deepEqual(await p.ask("[...document.querySelectorAll('header button')].filter(b=>!(b.getAttribute('aria-label')||b.textContent.trim())).map(b=>b.id)"), []); await p.close();
});
