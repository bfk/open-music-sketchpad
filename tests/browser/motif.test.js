/* Building from a motif, from writing it to choosing an idea */
const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open, text } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
/* without its video, because the panel moves when GitHub answers about the clips */
const PIECE = JSON.stringify({ ...JSON.parse(text('pieces/feel-my-goosebumps.json')), video: undefined }), page = async more => { const p = await app.page(more); await p.ask('openPiece(readPiece(args[0]))', PIECE); return p; };
const choose = (p, s) => p.ask(`(()=>{selected=${s};redraw();showPanel()})()`), inside = (p, i) => choose(p, `{k:'sec',id:piece.sections[${i}].id}`), clear = (p, i) => p.ask(`makeEdit(()=>{const o=sectionSpans()[${i}];piece.ev=piece.ev.filter(e=>!isInSection(e,o))})`);
const ready = async (p, i, style) => { await clear(p, i); await inside(p, i); await p.click('#s-motif summary'); await p.choose('#s-home', '2'); await p.fill('#m-abc', 'D4 F2 _E2'); await p.click(`#m-style [value=${style}]`); };

test('the app asks for a motif, a home note and a style before it offers anything', async () => {
  const p = await page(); await inside(p, 1); await p.click('#s-motif summary'); const say = () => p.see('#m-missing'), off = () => p.ask("document.querySelector('#m-go').disabled");
  assert.match(await say(), /Write a motif/); assert.ok(await off()); await p.fill('#m-abc', 'D4'); assert.match(await p.see('#msg'), /two notes/); assert.equal(await p.ask('piece.motif'), null);
  await p.fill('#m-abc', 'D4 F2 _E2'); assert.match(await say(), /home note/); await p.choose('#s-home', '2'); assert.match(await say(), /style/); await p.click('#m-style [value=pattern]'); assert.ok(!await off());
  await inside(p, 0); await p.choose('#s-home', '2'); await p.click('#m-style [value=pattern]'); assert.match(await say(), /needs a pulse/); await p.click('#m-style [value=narrative]'); assert.ok(!await off());
  await p.click('.piano [data-pc="2"]'); assert.equal(await p.ask('piece.sections[0].home'), null); await p.fine(); await p.close();
});
test('ideas are heard and shown without touching the piece, and the one chosen goes in', async () => {
  for (const [i, style, type] of [[4, 'narrative', 'staff'], [1, 'pattern', 'loop'], [0, 'narrative', 'staff']]) {
    const p = await page(); await ready(p, i, style); const all = await p.ask('JSON.stringify(piece)'); await p.click('#m-go'); assert.equal(await p.ask("document.querySelectorAll('.offer').length"), 4);
    await p.click('[data-hear="1"]'); assert.ok(await p.ask('playing')); assert.equal(await p.ask('JSON.stringify(piece)'), all);
    await p.click('[data-use="0"]'); assert.ok(!await p.ask('playing')); const mine = await p.ask(`(()=>{const o=sectionSpans()[${i}];return piece.ev.filter(e=>e.lane==='p1'&&isInSection(e,o)).map(e=>[e.type,e.t>=o.t-.01&&e.t+e.d<=o.e+.05,!!e.gen])})()`);
    assert.ok(mine.length); for (const q of mine) assert.deepEqual(q, [type, true, false]); assert.deepEqual(await p.ask('Format.problems(piece)'), []); assert.equal(await p.see('.offer'), null);
    await p.click('#undo'); assert.equal(await p.ask('JSON.stringify(piece)'), all); await p.fine(); await p.close();
  }
});
test('an idea goes around what is already there, and is refused if the space has gone', async () => {
  const p = await page(); await ready(p, 4, 'narrative'); await p.ask("makeEdit(()=>{const o=sectionSpans()[4];piece.ev.push({id:'mine',type:'hold',lane:'p1',t:o.t,d:20,y:.5,shape:'swell'})})"); await inside(p, 4); await p.click('#m-go'); assert.ok(await p.ask('motifIdeas.list.every(q=>q.ev[0].t>=sectionSpans()[4].t+20)'));
  await p.ask("makeEdit(()=>{piece.ev.push({id:'late',type:'hold',lane:'p1',t:sectionSpans()[4].t+20,d:30,y:.5,shape:'swell'})})"); const n = await p.ask('piece.ev.length'); await p.click('[data-use="0"]'); assert.equal(await p.ask('piece.ev.length'), n); assert.match(await p.see('#msg'), /there now/); await p.fine(); await p.close();
});
test('a motif can come from a staff, as far as the note chosen', async () => {
  const p = await page(); const tune = "piece.ev.find(e=>e.type==='staff'&&e.lane==='p2')"; await choose(p, `{k:'ev',id:${tune}.id}`); const before = await p.ask(tune + '.abc');
  await p.ask('(()=>{noteEditor.i=2;showPanel()})()'); await p.click('#i-motif'); assert.deepEqual(await p.ask('Motif.read(piece.motif).map(n=>n.m)'), [62, 65, 63]); assert.equal(await p.ask('piece.motif.home'), 2); assert.equal(await p.ask(tune + '.abc'), before); await p.fine(); await p.close();
});
test('a triplet in the motif is engraved as one, and a pattern says what it cannot do', async () => {
  const p = await page(); await ready(p, 4, 'narrative'); await p.fill('#m-abc', '(3DF_E D2 z2'); await p.click('#m-go'); assert.equal(await p.ask("document.querySelectorAll('.offer').length"), 4); await p.click('[data-use="0"]');
  assert.ok(await p.ask("piece.ev.find(e=>e.lane==='p1'&&e.type==='staff'&&e.t<sectionSpans()[4].e&&e.t>=sectionSpans()[4].t-.01).abc.includes('(3')")); await p.ask("setLevel('notes',sectionSpans()[4].t)"); await p.wait(200);
  await inside(p, 1); await p.choose('#s-home', '2'); await p.click('#m-style [value=pattern]'); assert.match(await p.see('#s-motif'), /triplets can’t go in one yet/); await p.fine(); await p.close();
});
