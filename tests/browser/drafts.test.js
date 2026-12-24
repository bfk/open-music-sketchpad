const { test, before, after } = require('node:test'), assert = require('node:assert');
const { open } = require('./app.js');
let app, p; before(async () => { app = await open(); p = await app.page({ before: SEEDED }); }); after(() => app.close());

/* Runs in the page: makes a draft and lists what's wrong with it */
const FAULTS = `(shape,min,root,den,on)=>{const h={...draftOptions,shape,min,root,den,title:'',parts:draftOptions.parts.map((l,i)=>({...l,on:on(i)}))},d=makeDraft(h);return withPiece(d,()=>{const o=[...Format.problems(d)],T=totalTime(),near=.6;
  if(min>=1&&Math.abs(T-min*60)>1)o.push('length '+T);
  for(const e of d.ev)if(!(e.t>=0)||e.t+e.d>T+near)o.push('outside: '+e.type+' '+e.t);
  for(const L of d.lanes){const q=d.ev.filter(e=>e.lane===L.id).sort((a,b)=>a.t-b.t);q.forEach((e,i)=>i&&e.t<q[i-1].t+q[i-1].d-.2&&o.push('overlap in '+L.name+': '+q[i-1].type+', '+e.type))}
  for(const e of d.ev){if(e.type==='cue')continue;const L=partById(e.lane),s=sectionOf(e).s;if(e.type==='loop'&&!pulseAt(e.t))o.push('loop with no pulse');
    const ms=e.type==='staff'?(roughLines(e,L)?[]:Notation.parse(e.abc).flatMap(n=>n.p.map(Notation.midi))):L.kind!=='perc'&&e.notes?e.notes.flat():[];for(const m of ms){if(!s.pcs.includes(m%12))o.push('wrong pitch in '+s.name);if(m<L.lo||m>L.hi)o.push('out of range in '+L.name)}}
  return[...new Set(o)]})}`;
/* The same drafts every time, so a failure can be found again */
const SEEDED = "let seed=7;Math.random=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}";
test('drafts of every kind are sound, long or short, with or without parts', async () => {
  const bad = await p.ask(`(()=>{const f=${FAULTS},bad=[];for(const s of Object.keys(SHAPES))for(const m of[.5,1,3,10,10,25])for(let i=0;i<8;i++){const o=f(s,m,i%12,Math.random(),q=>i===7?q>3:q<1||Math.random()<.75);if(o.length)bad.push([s,m,...o.slice(0,3)])}return bad})()`);
  assert.deepEqual(bad, []);
});
const many = (shape, check) => p.ask(`(()=>{const out=[];for(let i=0;i<25;i++){const d=makeDraft({...draftOptions,shape:'${shape}',title:'',min:[4,7,10,15][i%4],den:Math.random()}),at=n=>d.sections.slice(0,n).reduce((a,s)=>a+s.d,0);const r=(${check})(d,at);if(r!==true)out.push(r)}return out})()`);
test('Clock shop: every loop comes round exactly at noon', async () => assert.deepEqual(await many('clocks', "(d,at)=>d.ev.filter(e=>e.type==='loop'&&e.t<at(3)-.01&&/^p\\d/.test(e.lane)).every(e=>{const n=(at(3)-e.t)*2/e.steps;return Math.abs(n-Math.round(n))<.01})"), []));
test('Everest: exactly one part does not come back', async () => assert.deepEqual(await many('everest', "(d,at)=>new Set(d.ev.filter(e=>e.t>=at(5)&&/^p\\d/.test(e.lane)).map(e=>e.lane)).size===3"), []));
test('Murmuration: no pulse anywhere', async () => assert.deepEqual(await many('murmuration', "d=>d.sections.every(s=>s.pulse.every(q=>!q.bpm))"), []));
test('Zoo: the walk gets shorter', async () => assert.deepEqual(await many('zoo', "(d,at)=>{const b=k=>Math.max(0,...d.ev.filter(e=>e.type==='staff'&&e.t>=at(k)-.01&&e.t<at(k+1)).map(e=>e.bars));return b(0)>b(2)&&b(2)>=b(4)&&b(4)>0}"), []));
test('Try another replaces what was generated, and leaves what was touched', async () => {
  await p.click('[data-shape=arch]'); await p.click('#h-go'); const r = await p.ask("(()=>{const o=sectionSpans()[0],e=piece.ev.find(e=>e.gen);selected={k:'ev',id:e.id};makeEdit(()=>e.d+=.5);const kept=e.id,was=piece.ev.map(e=>e.id).join();generate(o.s.id,true);return[piece.ev.some(e=>e.id===kept),was!==piece.ev.map(e=>e.id).join()]})()"); assert.deepEqual(r, [true, true]); await p.fine();
});
test('A story says which pitches it uses, and a shape lets you choose', async () => {
  const q = await app.page();
  for (const [shape, story] of await q.ask('Object.entries(SHAPES).map(([k, s]) => [k, !!s.story])')) {
    await q.click(`[data-shape=${shape}]`);
    assert.equal(!!await q.see('#h-fixed'), story, shape); assert.equal(!!await q.see('#h-scale'), !story, shape);
  }
  await q.choose('#h-scale', 'whole'); await q.click('[data-shape=river]'); assert.match(await q.see('#h-fixed'), /Whole tone, then Dorian/);
  await q.click('[data-shape=arch]'); assert.equal(await q.ask("document.querySelector('#h-scale').value"), 'whole'); await q.fine(); await q.close();
});
