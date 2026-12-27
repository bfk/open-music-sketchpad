/* The rules that settings panels follow. See the start of app/controls.js. */
const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open, text } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
const PIECE = text('pieces/feel-my-goosebumps.json'), page = async more => { const p = await app.page(more); await p.ask('openPiece(readPiece(args[0]))', PIECE); return p; };
const choose = (p, s) => p.ask(`(()=>{selected=${s};redraw();showPanel()})()`), tint = p => p.ask("getComputedStyle(document.querySelector('#side')).getPropertyValue('--tint').trim()");

test('a panel wears the colour of the section it is about', async () => {
  const p = await page(); await choose(p, "{k:'sec',id:piece.sections[5].id}"); assert.equal(await tint(p), '#f2b21d'); await p.click('#s-col [value="3"]'); assert.equal(await p.ask('piece.sections[5].col'), 3); assert.equal(await tint(p), '#0f8f86');
  await choose(p, "{k:'ev',id:piece.ev.find(e=>e.type==='chord').id}"); assert.equal(await tint(p), '#f2b21d'); await choose(p, "{k:'piece'}"); assert.ok(!['#f2b21d', ''].includes(await tint(p))); await p.fine(); await p.close();
});
test('choices on show work by tapping and from the keyboard, and hold what the piece says', async () => {
  const p = await page(); await choose(p, "{k:'ev',id:piece.ev.find(e=>e.type==='hold').id}"); const shape = () => p.ask('eventById(selected.id).shape'), marked = () => p.ask("document.querySelector('#i-shape :checked').value");
  assert.equal(await marked(), await shape()); await p.click('#i-shape [value=dim]'); assert.equal(await shape(), 'dim'); assert.equal(await marked(), 'dim'); await p.click('#undo'); assert.equal(await marked(), await shape()); assert.notEqual(await shape(), 'dim');
  const names = await p.ask("[...document.querySelectorAll('#i-shape input')].map(e=>e.getAttribute('aria-label'))"); assert.deepEqual(names, ['Swell', 'Grow', 'Fade', 'Even']); await p.fine(); await p.close();
});
test('explanations wait behind a question mark, and stay open once opened', async () => {
  const p = await page(); await choose(p, "{k:'sec',id:piece.sections[1].id}"); const hint = "[...document.querySelectorAll('#side .hint')].find(e=>/Generated material uses/.test(e.textContent))";
  assert.equal(await p.ask(hint + '.hidden'), true); await p.click('[data-hint="Pitch field"]'); assert.equal(await p.ask(hint + '.hidden'), false); await choose(p, "{k:'sec',id:piece.sections[2].id}"); assert.equal(await p.ask(hint + '.hidden'), false); await p.click('[data-hint="Pitch field"]'); assert.equal(await p.ask(hint + '.hidden'), true); await p.fine(); await p.close();
});
test('a group stays as it was left', async () => {
  const p = await page(); await choose(p, "{k:'sec',id:piece.sections[1].id}"); await p.click('#s-gen summary'); await choose(p, "{k:'sec',id:piece.sections[2].id}"); assert.ok(await p.see('#g-go')); await p.click('#s-gen summary'); await choose(p, "{k:'sec',id:piece.sections[1].id}"); assert.ok(!await p.see('#g-go')); await p.fine(); await p.close();
});
test('warnings of one kind share a heading, and each goes to its place', async () => {
  const p = await page(); await p.click('#piece'); const n = await p.ask('checkPiece().length'); assert.ok(n > 10); await p.click('#p-checks summary'); assert.equal(await p.ask("document.querySelectorAll('#p-checks [data-c]').length"), n); assert.ok(await p.ask("document.querySelector('#p-checks').offsetHeight") < 700);
  await p.click('#p-checks [data-c="3"]'); assert.equal(await p.ask('playhead'), await p.ask('checkPiece()[3].t')); assert.equal(await p.see('#msg'), await p.ask('checkPiece()[3].m')); await p.fine(); await p.close();
});
test('the ball bounces on the beat, and stays down with no pulse', async () => {
  const p = await page(); const at = t => p.ask(`(()=>{playing=true;playhead=${t};const h=ballHeight();playing=false;return h})()`), s = await p.ask("(()=>{const s=spans().find(q=>q.bpm===60);return s.t})()");
  assert.equal(await at(3), 0); assert.ok(await at(s + 4) < .01); assert.ok(await at(s + 4.5) > 15); assert.ok(await at(s + 5) < .01); assert.equal(await p.ask('ballHeight()'), 0); await p.fine(); await p.close();
});
test('every panel fits its width, and everything in it has a name', async () => {
  for (const width of [1180, 390]) {
    const p = await page({ width, height: 844 }); const all = ["{k:'piece'}", "{k:'lane',id:'p1'}", "{k:'lane',id:'pe'}", "{k:'sec',id:piece.sections[5].id}", "{k:'pulse',id:piece.sections[4].id,i:0}", ...['line', 'hold', 'cloud', 'cell', 'chord', 'loop', 'staff', 'poem', 'sample', 'cue', 'note'].map(t => `{k:'ev',id:piece.ev.find(e=>e.type==='${t}').id}`)];
    for (const s of all) {
      await choose(p, s); await p.ask("document.querySelectorAll('#side details').forEach(d=>d.open=true)");
      const [wide, bare] = await p.ask("[document.querySelector('#side').scrollWidth-document.querySelector('#side').clientWidth,[...document.querySelectorAll('#side :is(input,select,textarea,button)')].filter(e=>!(e.labels?.length&&e.labels[0].textContent.trim())&&!e.getAttribute('aria-label')&&!e.textContent.trim()).map(e=>e.id||e.outerHTML.slice(0,80))]");
      assert.ok(wide <= 0, `${s} is ${wide} too wide at ${width}`); assert.deepEqual(bare, [], s);
    }
    await p.fine(); await p.close();
  }
});
