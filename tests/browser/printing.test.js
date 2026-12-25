const { test, before, after } = require('node:test'), assert = require('node:assert'), T = require('../../tools/pieces.js');
const { open, text } = require('./app.js');
let app; before(async () => { app = await open(); }); after(() => app.close());
const show = (p, f) => p.ask('openPiece(readPiece(args[0]))', text(f));

for (const q of T.find()) test(`${q.name} draws and prints, with no missing symbols`, async () => {
  const p = await app.page(); await show(p, q.file); for (const v of ['whole', 'section', 'notes']) await p.ask(`setLevel('${v}',${v === 'notes' ? 300 : 0},60)`);
  const f = await p.ask('(()=>{const r=repoFiles(JSON.parse(args[0]));return{sheet:r.sheet.length,files:r.files.map(f=>[f.file,f.pages.length])}})()', text(q.file)); assert.equal(f.files[0][0], 'score'); assert.ok(f.files.length > 1 && f.files.every(x => x[1] > 0)); assert.equal(new Set(f.files.map(x => x[0])).size, f.files.length); assert.ok(f.sheet > 500); await p.fine(); await p.close();
});
test('each listed instrument gets a part in its own key', async () => {
  const p = await app.page(), names = await p.ask('repoFiles(JSON.parse(args[0])).files.map(f=>f.file)', text('examples/ten-minutes.json')); for (const n of ['parts/part-2-clarinet-in-b-flat', 'parts/part-2-alto-sax-in-e-flat', 'parts/part-3-horn-in-f', 'parts/part-3-viola']) assert.ok(names.includes(n), n + ' is missing from ' + names); await p.close();
});
test('hard notation: chords, free time and a change of pulse draw without faults', async () => {
  const p = await app.page(); await p.click('[data-shape=blank]'); await p.click('#h-go');
  await p.ask(`(()=>{makeEdit(()=>{piece.sections[0].d=60;piece.sections[0].pulse=[{at:0,bpm:72},{at:16,bpm:108},{at:30,bpm:null}];const e=(type,lane,t,d,o)=>piece.ev.push({id:'x'+piece.ev.length,type,lane,t,d,...o});
    e('staff','p1',2,1,{abc:'"^Pick one"!p!!<(![CEG]4 [_Bd]2 !<)![^FGA]2 | (3A[Bd]c "sing"d4 z2 | !fermata![ce]8- | [ce]4 z4',meter:'4/4',bars:4});e('staff','p2',2,1,{abc:'A B c d e f g | (g f) .e !>!d !tenuto!c B A',meter:'7/8',bars:3});e('staff','p3',2,1,{abc:'E2 B2 f2 [Ef]2',meter:'4/4',bars:2,lines:3,heads:'x'});e('chord','ke',2,9,{notes:[61,62,66,69,73],text:'',shape:'dim'});e('loop','ke',17,12,{steps:8,on:[0,3,4],notes:[[60,64,67],62],groups:2,mode:'length',every:1,lens:[8,9,10,11],unfold:'none'});e('staff','p1',32,14,{abc:'"freely"d2 e/f/ ^g3 [Bd]2',meter:'4/4',bars:2})});setLevel('notes',0,0)})()`);
  assert.deepEqual(await p.ask('Format.problems(piece)'), []); const after = 2 * 72 / 60; const d = await p.ask("piece.ev.find(e=>e.id==='x0').d"); assert.ok(d < 16 * 60 / 72 + .1, 'notes should not outlast their beats: ' + d + after); await p.ask('printPages().length'); await p.fine(); await p.close();
});
test('downloads have a name and a type', async () => {
  const p = await app.page({ before: "window.made=[];const u=URL.createObjectURL;URL.createObjectURL=f=>{made.push([f.name,f.type,f.size>1000]);return u(f)};HTMLAnchorElement.prototype.click=function(){}" }); await show(p, 'pieces/river.json'); await p.click('#piece'); for (const b of ['#p-json', '#p-svg', '#p-pdf']) await p.click(b); await p.until('made.length===3', 'the PDF');
  assert.deepEqual(await p.ask('made'), [['A River.json', 'application/json', true], ['A River.svg', 'image/svg+xml', true], ['A River.pdf', 'application/pdf', true]]); await p.fine(); await p.close();
});
test('every loop in a part is written out, however many there are', async () => {
  const p = await app.page();
  for (const f of ['pieces/river.json', 'pieces/rhythm-2.json']) {
    const got = await p.ask(`(()=>withPiece(JSON.parse(args[0]),()=>partGroups().map(g=>{const ids=g.ls.map(l=>l.id),want=piece.ev.filter(e=>e.type==='loop'&&ids.includes(e.lane)).map(e=>clockTime(e.t)),text=pagesFor(g.id,'auto').join('');return[g.name,want.length,want.filter(t=>!text.includes('>'+t))]})))()`, text(f));
    assert.ok(got.some(q => q[1] > 1)); for (const [name, , missing] of got) assert.deepEqual(missing, [], f + ' ' + name);
  }
  await p.close();
});
test('loop pages stay on the page, and transpose', async () => {
  const p = await app.page();
  const long = JSON.parse(text('pieces/rhythm-2.json')); long.ev.filter(e => e.type === 'loop').forEach((e, i) => { if (i % 2) Object.assign(e, { unit: 16, measure: [16, 14, 20][i % 3], steps: [32, 28, 80][i % 3], on: [0, 3, 6, 7, 13, 18, 25], lens: [32, 34, 36, 38] }); });
  const bad = await p.ask(`(()=>withPiece(JSON.parse(args[0]),()=>{const out=[],host=document.createElement('div');host.style.cssText='position:absolute;left:0;top:0;width:1800px';document.body.append(host);for(const g of partGroups())for(const read of['','bb'])withParts(g.ls.map(l=>l.id),()=>loopPages(l=>read&&l.clef?Notation.reading(read,l,'auto'):null).forEach((q,i)=>{host.innerHTML='<svg width="1800" height="1273" viewBox="0 0 1800 1273">'+q+'</svg>';const o=host.getBoundingClientRect();for(const e of host.querySelectorAll('text,path,rect:not(:first-child)')){const r=e.getBoundingClientRect();if(r.left<o.left+20||r.right>o.left+1780||r.bottom>o.top+1235||r.top<o.top+20)out.push([g.name,i,e.tagName,e.textContent,Math.round(r.left),Math.round(r.top)])}}));host.remove();return out.slice(0,5)}))()`, JSON.stringify(long));
  assert.deepEqual(bad, []);
  const [c, b] = await p.ask(`(()=>withPiece(JSON.parse(args[0]),()=>{const g=partGroups().find(g=>g.ls[0].clef&&piece.ev.some(e=>e.type==='loop'&&e.lane===g.ls[0].id));return withParts([g.ls[0].id],()=>['','bb'].map(r=>loopPages(l=>r?Notation.reading(r,l,'auto'):null).join('')))}))()`, text('pieces/river.json'));
  assert.notEqual(c, b); await p.fine(); await p.close();
});

/* Every piece of text that runs into another or off the page: on the first pages, and in the strips above the parts */
const COLLISIONS = `(()=>{const out=[],host=document.createElement('div');host.style.cssText='position:absolute;left:0;top:0;width:1800px';document.body.append(host);
  const look=(where,page)=>{host.innerHTML=page;const strips=host.querySelectorAll('svg svg'),sets=strips.length?[...strips].map(s=>[s,[...s.children].flatMap(c=>c.tagName==='text'?[c]:c.tagName==='g'&&!c.hasAttribute('transform')?[...c.querySelectorAll('text')]:[])]):[[host.firstChild,[...host.querySelectorAll('text')]]];
    for(const[box,texts]of sets){const o=box.getBoundingClientRect(),r=texts.map(t=>[t.textContent,t.getBoundingClientRect()]).filter(q=>q[0].trim());
      r.forEach(([t,a],i)=>{if(a.right>o.right+1||a.bottom>o.bottom+1||a.left<o.left-1)out.push([where,'off the edge',t]);for(const[u,b]of r.slice(i+1))if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>5)out.push([where,t,u])})}};
  withPiece(Upgrade.run(JSON.parse(args[0])),()=>{for(const e of piece.ev)settleEvent(e);pagesFor().forEach((p,i)=>{if(!p.includes('>Your loops'))look('score '+(i+1),p)});for(const g of partGroups())pagesFor(g.id,'auto').forEach((p,i)=>{if(!p.includes('>Your loops<')&&!p.includes('>Your loops, '))look(g.name+' '+(i+1),p)})});host.remove();return out.slice(0,8)})()`;
const FRONT = `(()=>withPiece(Upgrade.run(JSON.parse(args[0])),()=>[pagesFor(),...partGroups().map(g=>pagesFor(g.id,'auto'))].map(p=>{const d=document.createElement('div');d.innerHTML=p.filter(q=>!q.includes('<svg x=')).join('');return[...d.querySelectorAll('text')].map(t=>t.textContent).join(' ').replace(/\\s+/g,' ')})))()`;
const crowded = () => {
  const q = JSON.parse(text('pieces/river.json')); q.title = 'A very long title that goes on for much longer than one line of the first page would ever have room for'; q.by = 'Words by one person, music by another';
  const [a] = q.sections; q.sections = Array.from({ length: 22 }, (_, i) => ({ ...a, id: 'n' + i, name: i % 5 ? `Section ${i}` : `A section whose name is itself rather long, number ${i}`, d: 12 + (i % 4) * 9, note: `Words for section ${i}. `.repeat(1 + (i % 6)) + `The end of ${i}.` })); delete q.sections[0].starts; q.ev = q.ev.filter(e => e.type !== 'cue'); q.sections.forEach((s, i) => q.ev.push({ id: 'cue' + i, type: 'cue', lane: '', t: q.sections.slice(0, i).reduce((x, y) => x + y.d, 0) + 3, d: 0, text: 'Everyone together now' })); return JSON.stringify(q);
};
test('no words collide or run off the page', async () => { const p = await app.page(); for (const j of [...T.find().map(q => text(q.file)), crowded()]) assert.deepEqual(await p.ask(COLLISIONS, j), []); await p.close(); });
test('the first page lists every section, with all of its description', async () => {
  const p = await app.page();
  for (const j of [...T.find().map(q => text(q.file)), crowded()]) { const q = JSON.parse(j); for (const words of await p.ask(FRONT, j)) for (const s of q.sections) for (const t of [s.name, s.note]) assert.ok(words.includes((t || '').replace(/\s+/g, ' ').trim()), `"${t}" is missing from ${words.slice(0, 80)}`); }
  await p.close();
});
