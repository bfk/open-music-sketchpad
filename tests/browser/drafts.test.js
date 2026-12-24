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
  const bad = await p.ask(`(()=>{const f=${FAULTS},bad=[];for(const s of Object.keys(SHAPES))for(const m of[.5,1,3,10,10,25])for(let i=0;i<8;i++){draftOptions.choice={[s]:i%(SHAPES[s].choices?.length||1)};const o=f(s,m,i%12,Math.random(),q=>i===7?q>3:q<1||Math.random()<.75);if(o.length)bad.push([s,m,...o.slice(0,3)])}return bad})()`);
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
test('Pitches: a list for shapes and for stories with choices, and text for the other stories', async () => {
  const q = await app.page(), pick = s => q.click(`[data-shape=${s}]`), value = () => q.ask("document.querySelector('#h-scale').value");
  for (const [shape, list] of await q.ask('Object.entries(SHAPES).map(([k, s]) => [k, !s.story ? Object.values(SCALE_NAMES) : s.choices?.map(c => c.n)])')) {
    await pick(shape); assert.equal(!!await q.see('#h-fixed'), !list, shape); assert.equal(!!await q.see('#h-scale'), !!list, shape);
    if (list) assert.deepEqual(await q.ask("[...document.querySelector('#h-scale').options].map(o => o.textContent)"), list, shape);
  }
  await pick('arch'); await q.choose('#h-scale', 'whole');
  await pick('river'); assert.equal(await value(), '0'); await q.choose('#h-scale', '1'); assert.match(await q.see('#h-about'), /Lydian/);
  const river = () => q.ask("currentDraft.sections[3].pcs.length === 7 && [0, 4, 6, 11].every(x => currentDraft.sections[3].pcs.includes((x + +draftOptions.root) % 12))");
  await q.choose('#h-root', '2'); assert.ok(await river(), 'the wide river is Lydian on D'); await q.click('#h-again'); assert.ok(await river(), 'and still is after Try another');
  await pick('arch'); assert.equal(await value(), 'whole'); await pick('river'); assert.equal(await value(), '1'); await q.fine(); await q.close();
});
test('Every choice of pitches can be read in full, on a tablet and a phone', async () => {
  for (const width of [1180, 1024, 820, 390]) {
    const q = await app.page({ width });
    const cut = await q.ask("(()=>{const e=document.querySelector('#h-scale'),c=document.createElement('canvas').getContext('2d'),out=[];for(const k of Object.keys(SHAPES)){if(SHAPES[k].story&&!SHAPES[k].choices)continue;document.querySelector(`[data-shape=${k}]`).click();c.font=getComputedStyle(e).font;for(const o of e.options)if(c.measureText(o.textContent).width>e.clientWidth-24-parseFloat(getComputedStyle(e).paddingLeft)*2)out.push(o.textContent)}return out})()");
    assert.deepEqual(cut, [], 'at ' + width); await q.close();
  }
});
test('Story choices shift mode once at most, through notes that both modes have', async () => {
  for (const [name, list] of await p.ask('Object.entries(Stories).filter(q => q[1].choices).map(([k, s]) => [k, s.choices])')) for (const c of list) {
    const both = c.first.filter(x => c.then.includes(x)), why = name + ', ' + c.n;
    assert.ok(both.length >= 3, why); assert.ok(c.shared.every(x => both.includes(x)), why); assert.ok(c.rest.every(x => c.then.includes(x)), why);
    assert.equal(/throughout/.test(c.n), c.first.join() === c.then.join(), why); if (!/throughout/.test(c.n)) assert.deepEqual(c.shared, both, why);
  }
});
