const { test, before, after } = require('node:test'), assert = require('node:assert'), T = require('../../tools/pieces.js');
const { open, text } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
const show = (p, f) => p.ask('openPiece(readPiece(args[0]))', text(f));

for (const q of T.find()) test(`${q.name} draws and prints, with no missing symbols`, async () => {
  const p = await app.page(); await show(p, q.file); for (const v of ['whole', 'section', 'notes']) await p.ask(`setLevel('${v}',${v === 'notes' ? 300 : 0},60)`);
  const f = await p.ask('(()=>{const r=repoFiles(JSON.parse(args[0]));return{sheet:r.sheet.length,files:r.files.map(f=>[f.file,f.pages.length])}})()', text(q.file)); assert.equal(f.files[0][0], 'score'); assert.ok(f.files.length > 1 && f.files.every(x => x[1] > 0)); assert.equal(new Set(f.files.map(x => x[0])).size, f.files.length); assert.ok(f.sheet > 500); await p.fine(); await p.close();
});
test('each listed instrument gets a part in its own key', async () => {
  const p = await app.page(), names = await p.ask('repoFiles(JSON.parse(args[0])).files.map(f=>f.file)', text('examples/ten-minutes/input/ten-minutes.json')); for (const n of ['parts/part-2-clarinet-in-b-flat', 'parts/part-2-alto-sax-in-e-flat', 'parts/part-3-horn-in-f', 'parts/part-3-viola']) assert.ok(names.includes(n), n + ' is missing from ' + names); await p.close();
});
test('hard notation: chords, free time and a change of pulse draw without faults', async () => {
  const p = await app.page(); await p.click('[data-shape=blank]'); await p.click('#h-go');
  await p.ask(`(()=>{makeEdit(()=>{piece.sections[0].d=60;piece.sections[0].pulse=[{at:0,bpm:72},{at:16,bpm:108},{at:30,bpm:null}];const e=(type,lane,t,d,o)=>piece.ev.push({id:'x'+piece.ev.length,type,lane,t,d,...o});
    e('staff','p1',2,1,{abc:'"^Pick one"!p!!<(![CEG]4 [_Bd]2 !<)![^FGA]2 | (3A[Bd]c "sing"d4 z2 | !fermata![ce]8- | [ce]4 z4',meter:'4/4',bars:4});e('staff','p2',2,1,{abc:'A B c d e f g | (g f) .e !>!d !tenuto!c B A',meter:'7/8',bars:3});e('staff','p3',2,1,{abc:'E2 B2 f2 [Ef]2',meter:'4/4',bars:2,lines:3,heads:'x'});e('chord','ke',2,9,{notes:[61,62,66,69,73],text:'',shape:'dim'});e('loop','ke',17,12,{steps:8,on:[0,3,4],notes:[[60,64,67],62],groups:2,mode:'length',every:1,lens:[8,9,10,11],unfold:'none'});e('staff','p1',32,14,{abc:'"freely"d2 e/f/ ^g3 [Bd]2',meter:'4/4',bars:2})});setLevel('notes',0,0)})()`);
  assert.deepEqual(await p.ask('Format.problems(piece)'), []); const after = 2 * 72 / 60; const d = await p.ask("piece.ev.find(e=>e.id==='x0').d"); assert.ok(d < 16 * 60 / 72 + .1, 'notes should not outlast their beats: ' + d + after); await p.ask('printPages().length'); await p.fine(); await p.close();
});
test('downloads have a name and a type', async () => {
  const p = await app.page({ before: "window.made=[];const u=URL.createObjectURL;URL.createObjectURL=f=>{made.push([f.name,f.type,f.size>1000]);return u(f)};HTMLAnchorElement.prototype.click=function(){}" }); await show(p, 'pieces/river/input/river.json'); await p.click('#piece'); for (const b of ['#p-json', '#p-svg', '#p-pdf']) await p.click(b); await p.until('made.length===3', 'the PDF');
  assert.deepEqual(await p.ask('made'), [['A River.json', 'application/json', true], ['A River.svg', 'image/svg+xml', true], ['A River.pdf', 'application/pdf', true]]); await p.fine(); await p.close();
});
