/* Open score sketchpad. No build step: edit and reload. */
{
const G=GLYPHS;
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),r1=v=>Math.round(v*10)/10,mm=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const uid=()=>Math.random().toString(36).slice(2,9);
const rng=str=>{let h=1779033703;for(const c of String(str))h=Math.imul(h^c.charCodeAt(0),3432918353),h=h<<13|h>>>19;return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const PC=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'],STEP=[0,0,1,2,2,3,3,4,5,5,6,6],ACC=[0,1,0,-1,0,0,1,0,-1,0,-1,0];
const COL=['#e8432b','#f2b21d','#2457d6','#0f8f86','#8c2f6b','#f08a6c','#5b6fe0','#c9d23a'],LIGHT=[0,1,0,0,0,1,0,1];
const LH=92;
const noteName=m=>PC[m%12]+(Math.floor(m/12)-1);

/* ---------- example piece ---------- */
const lanesDef=()=>[
 {id:'hi',players:7,name:'High',who:'Any treble instruments',kind:'pitch',clef:'treble',lo:67,hi:88},
 {id:'mi',players:5,name:'Middle',who:'Any mid-range instruments',kind:'pitch',clef:'alto',lo:52,hi:74},
 {id:'lo',players:4,name:'Low',who:'Any bass instruments',kind:'pitch',clef:'bass',lo:36,hi:57},
 {id:'pe',players:3,name:'Percussion',who:'Skin, wood, metal: any',kind:'perc',clef:'',lo:40,hi:90},
 {id:'ke',players:1,name:'Keyboard',who:'Piano, harp, mallets',kind:'keys',clef:'treble',lo:48,hi:86},
 {id:'vo',players:1,name:'Voice',who:'Speaker or whole group',kind:'voice',clef:'',lo:48,hi:72},
 {id:'el',players:1,name:'Electronics',who:'Samples, sound design',kind:'tape',clef:'',lo:40,hi:80}];
const example=()=>{
 const S={v:1,example:true,title:'Example: ten minutes',by:'',seed:1,updated:0,lanes:lanesDef(),sections:[
  {id:'a',name:'Breath',d:100,pcs:[2,4,9,11],col:0,note:'Hardly there. Enter one at a time.'},
  {id:'b',name:'Gathering',d:110,pcs:[2,4,5,9,11],col:1,note:'Follow nobody.'},
  {id:'c',name:'Swarm',d:120,pcs:[0,1,3,6,7,10],col:2,note:'Dense, quiet, quick.'},
  {id:'d',name:'Interlock',d:130,pcs:[2,5,7,9,0],col:3,note:'Count your own loop. Drift apart, then meet.'},
  {id:'e',name:'Dispersal',d:140,pcs:[2,4,9],col:4,note:'Leave when your line is done.'}],ev:[]};
 const e=(type,lane,t,d,o)=>S.ev.push({id:uid(),type,lane,t,d,...o});
 e('cue','',0,0,{text:''});e('sample','el',0,70,{text:'Room tone',gain:.5});e('hold','lo',14,60,{y:.75,shape:'swell'});e('hold','mi',34,56,{y:.6,shape:'cresc'});
 e('poem','vo',48,20,{text:'Someone has left\na light on'});e('line','hi',62,46,{pts:[[0,.8],[.2,.62],[.4,.7],[.62,.36],[.8,.45],[1,.2]]});
 e('cue','',100,0,{text:''});e('cell','mi',106,48,{notes:[62,64,69,71,65],speed:1,text:'Any order'});e('cell','hi',124,56,{notes:[74,76,81,77],speed:1,text:'Any order, with silences'});e('line','lo',112,78,{pts:[[0,.9],[.25,.7],[.5,.76],[.75,.4],[1,.5]]});
 e('cloud','pe',130,70,{y0:.2,y1:.85,dens:1.200,mark:'dot'});e('poem','vo',176,24,{text:'and the river keeps\ncounting its stones'});e('hold','el',160,50,{y:.6,shape:'cresc'});
 e('cue','',210,0,{text:''});e('cloud','ke',212,100,{y0:.1,y1:.9,dens:3,mark:'dot'});e('cloud','hi',222,84,{y0:.1,y1:.6,dens:2.500,mark:'dash'});e('cloud','pe',240,76,{y0:.1,y1:.9,dens:4,mark:'x'});e('line','mi',236,70,{pts:[[0,.2],[.15,.7],[.3,.3],[.5,.85],[.7,.3],[.85,.6],[1,.1]]});e('cell','lo',250,60,{notes:[36,39,42,43],speed:2,text:'Fast, very quiet'});e('sample','el',300,34,{text:'River, reversed',gain:.7});
 e('cue','',330,0,{text:'All together'});const P=o=>({steps:8,on:[0,3,6],bpm:88,groups:2,mode:'shift',every:2,lens:[8,9,10,11],pct:2,unfold:'none',...o});e('pulse','mi',332,92.700,P({notes:[62,65,69],unfold:'build'}));e('pulse','pe',345,98.200,P({on:[0,2,5],notes:[60],groups:3,mode:'length',lens:[8,9,12]}));e('pulse','hi',372,82,P({notes:[74,79,81,77],on:[0,2,4,7],unfold:'arch',every:4}));e('hold','lo',332,68,{y:.55,shape:'swell'});e('hold','lo',406,52,{y:.8,shape:'dim'});e('poem','vo',442,14,{text:'Say it again,\nbut slower'});
 e('cue','',460,0,{text:''});e('line','hi',466,70,{pts:[[0,.3],[.3,.45],[.6,.2],[1,.05]]});e('cloud','ke',480,90,{y0:.1,y1:.5,dens:.5,mark:'dot'});e('hold','lo',470,96,{y:.8,shape:'dim'});e('pulse','mi',468,90,P({notes:[64,62,69],groups:2,mode:'length',unfold:'thin'}));e('poem','vo',540,26,{text:'Leave the light on'});e('sample','el',520,76,{text:'Room tone returns',gain:.4});
 return S};
const blank=()=>({v:1,title:'Untitled',by:'',seed:1,updated:0,lanes:lanesDef(),ev:[],sections:[{id:uid(),name:'Section A',d:120,pcs:[0,2,3,5,7,9,10],col:0,note:''}]});

/* ---------- state ---------- */
const KEY='open-score-sketch';
let S,sel=null,tool='select',pps=1.5,pos=0,playing=false,past=[],future=[],drag=null,dirty=false;
try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
if(!S?.lanes)S=example();
const total=()=>S.sections.reduce((a,s)=>a+s.d,0);
const secs=()=>{let t=0;return S.sections.map((s,i)=>{const o={s,i,t,e:t+s.d};t+=s.d;return o})};
const secAt=t=>secs().find(o=>t<o.e)||secs().at(-1);
const lane=id=>S.lanes.find(l=>l.id===id),li=id=>S.lanes.findIndex(l=>l.id===id);
const evs=id=>S.ev.find(e=>e.id===id);
let mark0=null;
const begin=()=>{mark0=JSON.stringify(S)};
const done=()=>{const n=JSON.stringify(S);if(mark0&&mark0!==n){past.push(mark0);if(past.length>80)past.shift();future=[];stamp()}mark0=null;draw()};
const act=f=>{begin();f();done()};
const stamp=()=>{S.updated=Date.now();dirty=true;try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}saveSoon()};
const swap=(a,b)=>{if(!a.length)return;b.push(JSON.stringify(S));S=JSON.parse(a.pop());if(sel?.k==='ev'&&!evs(sel.id)||sel?.k==='sec'&&!S.sections.some(s=>s.id===sel.id))sel=null;stamp();draw();panel()};
let mt;const say=t=>{$('msg').textContent=t;$('msg').hidden=false;clearTimeout(mt);mt=setTimeout(()=>$('msg').hidden=true,3500)};

/* ---------- sync ---------- */
let doc=null,ready=false,busy=false,st;
const saveSoon=()=>{clearTimeout(st);st=setTimeout(save,1200)};
const save=async()=>{if(!doc||!ready||!dirty)return;if(busy)return saveSoon();busy=true;dirty=false;try{await doc.set({json:JSON.stringify(S),updated:S.updated})}catch{dirty=true}busy=false};
window.claude?.use?.('db').then(db=>{if(!db)return;doc=db.doc('scores/main');doc.onSnapshot(sn=>{
  if(sn.metadata?.fromCache)return;const first=!ready;ready=true;
  if(sn.exists){const d=sn.data();if(d.updated>S.updated&&!drag&&(first||!dirty)){try{const n=JSON.parse(d.json);if(n?.lanes){S=n;dirty=false;try{localStorage.setItem(KEY,d.json)}catch{}draw();if(!$('side').contains(document.activeElement))panel()}}catch{}return}
   if(first&&S.updated>d.updated){dirty=true;save()}}
  else if(S.updated){dirty=true;save()}
 },()=>{})}).catch(()=>{});
let dl=window.claude?null:{save:({filename,data})=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data]));a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),9000)}};window.claude?.use?.('downloads').then(d=>{dl=d;if(sel?.k==='piece')panel()}).catch(()=>{});

/* ---------- drawing (screen and print share this) ---------- */
const SCR={ink:'var(--ink)',mute:'var(--mute)',line:'var(--line)',staff:'var(--staff)',bg:'var(--bg)',hot:'var(--hot)',tint:.07};
const PRN={ink:'#141216',mute:'#645e66',line:'#cfcad0',staff:'#8b848d',bg:'#fff',hot:'#d3301b',tint:.06};
const gl=(n,x,y,k,f)=>`<path d="${G[n]}" transform="translate(${r1(x)} ${r1(y)}) scale(${k})" fill="${f}"/>`;
const BOT={treble:30,alto:24,bass:18};
const stepOf=m=>Math.floor(m/12-1)*7+STEP[m%12];
const env=(sh,u)=>sh==='cresc'?.12+.88*u:sh==='dim'?1-.9*u:sh==='swell'?.12+.88*Math.sin(Math.PI*u):1;
const lines=(t,w)=>{const o=[];for(const p of String(t||'').split('\n')){let c='';for(const k of p.split(' ')){if(c&&(c+' '+k).length*7.300>w){o.push(c);c=k}else c=c?c+' '+k:k}o.push(c)}return o};
const txt=(x,y,s,o='')=>`<text x="${r1(x)}" y="${r1(y)}" ${o}>${esc(s)}</text>`;
const box=(e,p)=>{const y=li(e.lane)*LH,x=e.t*p,w=Math.max(e.d*p,14);
 if(e.type==='cue')return{x:x-14,y:0,w:28,h:S.lanes.length*LH};
 if(e.type==='line'){const ys=e.pts.map(q=>q[1]);return{x,y:y+Math.min(...ys)*LH-14,w,h:(Math.max(...ys)-Math.min(...ys))*LH+28}}
 if(e.type==='hold')return{x,y:y+e.y*LH-16,w,h:32};
 if(e.type==='cloud')return{x,y:y+e.y0*LH-3,w,h:Math.max(24,(e.y1-e.y0)*LH+6)};
 return{x,y:y+7,w,h:LH-14}};
const dots=e=>{const r=rng(S.seed+e.id),n=clamp(Math.round(e.dens*e.d),1,900),o=[];for(let i=0;i<n;i++)o.push([(i+r())/n,e.y0+r()*(e.y1-e.y0),r()]);return o};
const smooth=(pts,X,Y)=>{let d=`M${r1(X(pts[0][0]))} ${r1(Y(pts[0][1]))}`;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],m=X((a[0]+b[0])/2);d+=`C${r1(m)} ${r1(Y(a[1]))} ${r1(m)} ${r1(Y(b[1]))} ${r1(X(b[0]))} ${r1(Y(b[1]))}`}return d};
const glyph=(e,p,C,cueNo)=>{const b=box(e,p),y0=li(e.lane)*LH,L=lane(e.lane),on=sel?.k==='ev'&&sel.id===e.id&&C===SCR,k=on?C.hot:C.ink;let o='';
 const clipT=(x,y,w,h,ls,at)=>w<26?'':ls.slice(0,Math.floor(h/17)).map((s,i)=>txt(x,y+i*17,s.length*7.300>w?s.slice(0,Math.max(1,Math.floor(w/7.300)-1))+'…':s,`font-size="14" fill="${k}" ${at||''}`)).join('');
 if(e.type==='line')o=`<path d="${smooth(e.pts,u=>b.x+u*b.w,v=>y0+v*LH)}" fill="none" stroke="${k}" stroke-width="3.500" stroke-linecap="round"/>`;
 if(e.type==='hold'){const y=y0+e.y*LH,N=24;let a='',c='';for(let i=0;i<=N;i++){const h=1.500+5.500*env(e.shape,i/N),x=r1(b.x+b.w*i/N);a+=`${i?'L':'M'}${x} ${r1(y-h)}`;c=`L${x} ${r1(y+h)}`+c}o=`<path d="${a}${c}Z" fill="${k}"/>`}
 if(e.type==='cloud'){const s=Math.min(1,.55+p*.16);let d='';for(const[u,v,z]of dots(e)){const x=r1(b.x+u*b.w),y=r1(y0+v*LH),q=r1((1.800+z*2)*s);d+=e.mark==='x'?`M${r1(x-q)} ${r1(y-q)}l${2*q} ${2*q}m0 ${-2*q}l${-2*q} ${2*q}`:e.mark==='dash'?`M${x} ${y}h${r1(q*2.500)}`:`M${r1(x-q)} ${y}a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0 ${-2*q} 0`}
  o=`<path d="${d}" ${e.mark==='dot'?`fill="${k}"`:`fill="none" stroke="${k}" stroke-width="1.800"`}/>`}
 if(e.type==='cell'){const n=e.notes,need=Math.max(n.length*17+48,L.clef?(e.text||'').length*6.800+16:0),w=Math.min(b.w,need),mid=b.y+b.h/2;
  o=`<path d="M${r1(b.x+w)} ${mid}H${r1(b.x+b.w-3)}" stroke="${k}" stroke-width="2.500"/><path d="M${r1(b.x+b.w)} ${mid}l-9 -5v10z" fill="${k}"/><rect x="${r1(b.x)}" y="${b.y}" width="${r1(w)}" height="${b.h}" fill="${C.bg}" stroke="${k}" stroke-width="2"/>`;
  if(L.clef&&w>=need-1){const g=6.500,bot=b.y+(e.text?45:52)-(Math.min(...n.map(stepOf))-BOT[Math.min(...n)<50&&L.kind==='keys'?'bass':L.clef]<-2?9:0),x2=b.x+w-5;for(let i=0;i<5;i++)o+=`<path d="M${r1(b.x+5)} ${bot-i*g}H${r1(x2)}" stroke="${C.staff}"/>`;
   const base=Math.min(...n)<50&&L.kind==='keys'?'bass':L.clef;o+=gl(base,b.x+6,bot,g/250,k);
   n.forEach((m,i)=>{const s=stepOf(m)-BOT[base],x=b.x+44+i*17,y=bot-s*g/2;for(let q=-2;q>=s;q-=2)o+=`<path d="M${x-7} ${bot-q*g/2}h14" stroke="${C.staff}"/>`;for(let q=10;q<=s;q+=2)o+=`<path d="M${x-7} ${bot-q*g/2}h14" stroke="${C.staff}"/>`;
    if(ACC[m%12])o+=gl(ACC[m%12]>0?'sharp':'flat',x-14,y+(ACC[m%12]>0?3.400:3.200),g/250,k);o+=`<ellipse cx="${x}" cy="${y}" rx="4" ry="3" transform="rotate(-20 ${x} ${y})" fill="${k}"/>`});
   if(e.text)o+=txt(b.x+7,b.y+b.h-6,e.text.length*6.800>w-10?e.text.slice(0,Math.floor((w-10)/6.800)-1)+'…':e.text,`font-size="13" fill="${k}"`)}
  else if(w>20)n.slice(0,Math.floor((w-8)/9)).forEach((m,i)=>{o+=`<circle cx="${r1(b.x+9+i*9)}" cy="${r1(b.y+b.h-10-(m-L.lo)/(L.hi-L.lo||1)*(b.h-20))}" r="3" fill="${k}"/>`})}
 if(e.type==='pulse')o=pulseArt(e,p,C,b,L,k);
 if(e.type==='poem')o=`<path d="M${r1(b.x)} ${b.y}v${b.h}" stroke="${k}" stroke-width="3"/><path d="M${r1(b.x)} ${b.y+b.h}h${r1(b.w)}" stroke="${k}"/>`+clipT(b.x+8,b.y+16,Math.max(b.w-10,p>3?90:0),b.h-8,lines(e.text,Math.max(b.w-10,90)));
 if(e.type==='note')o=clipT(b.x+4,b.y+16,Math.max(b.w,p>3?90:0),b.h,lines(e.text||'Note',Math.max(b.w,90)),'font-style="italic"');
 if(e.type==='sample'){const r=rng(e.id),m=b.y+b.h/2+8;let d='';for(let x=2;x<b.w-1;x+=3){const h=(.2+.8*r())*(b.h/2-12)*Math.sin(Math.PI*clamp(x/b.w,.04,.96));d+=`M${r1(b.x+x)} ${r1(m-h)}V${r1(m+h)}`}
  o=`<rect x="${r1(b.x)}" y="${b.y}" width="${r1(b.w)}" height="${b.h}" fill="none" stroke="${k}" stroke-width="1.500" ${e.file?'':'stroke-dasharray="5 4"'}/><path d="${d}" stroke="${k}" stroke-width="1.500" opacity=".55"/>`+clipT(b.x+6,b.y+16,b.w-10,18,[e.text||'Sample'])}
 if(e.type==='cue'){const x=e.t*p;o=`<path d="M${r1(x)} 16V${b.h}" stroke="${k}" stroke-width="1.500" stroke-dasharray="2 5"/><path d="M${r1(x-9)} 2h18l-9 15z" fill="${k}"/>`+(p>2.200||C===PRN?txt(x+13,14,cueNo+(e.text?'  '+e.text:''),`font-size="14" font-weight="700" fill="${k}" stroke="${C.bg}" stroke-width="4" paint-order="stroke"`):'')}
 return o};
/* A pulse: the written pattern in a box, then one line per group. Lines join when the groups are in sync and part as they drift. */
const pulseArt=(e,p,C,b,L,k)=>{const st=Phase.stepSec(e),mid=b.y+b.h/2,cw=13,need=(L.clef?44:14)+e.steps*cw+8,cap=`${e.bpm} bpm`,box=b.w>=need+90;let o='',bx=0;
 const Y=(g,t)=>mid+(g-(e.groups-1)/2)*(4+Phase.offset(e,g,t)*(e.groups>2?26:58))+(g?0:(e.groups-1)*Phase.offset(e,1,t)*-6);
 if(box){bx=need;const g=6,bot=b.y+52,base=L.clef&&Math.min(...e.notes)<50&&L.kind==='keys'?'bass':L.clef,x0=b.x+(L.clef?44:16);o+=`<rect x="${r1(b.x)}" y="${b.y}" width="${need}" height="${b.h}" fill="${C.bg}" stroke="${k}" stroke-width="2"/>`;
  if(L.clef){for(let i=0;i<5;i++)o+=`<path d="M${r1(b.x+5)} ${bot-i*g}H${r1(b.x+need-5)}" stroke="${C.staff}"/>`;o+=gl(base,b.x+6,bot,g/250,k)}else o+=`<path d="M${r1(b.x+5)} ${bot-12}H${r1(b.x+need-5)}" stroke="${C.staff}"/>`;
  const on=[...e.on].sort((a,q)=>a-q),ny=i=>L.clef?bot-(stepOf(e.notes[i%e.notes.length])-BOT[base])*g/2:bot-12,top=Math.min(b.y+16,...on.map((_,i)=>ny(i)-15)),ty=Math.max(b.y+4,top);
  on.forEach((s,i)=>{const x=x0+s*cw,y=ny(i),m=e.notes[i%e.notes.length],sx=x+3.600;if(L.clef){const q=stepOf(m)-BOT[base];for(let z=-2;z>=q;z-=2)o+=`<path d="M${r1(x-6)} ${bot-z*g/2}h12" stroke="${C.staff}"/>`;for(let z=10;z<=q;z+=2)o+=`<path d="M${r1(x-6)} ${bot-z*g/2}h12" stroke="${C.staff}"/>`;if(ACC[m%12])o+=gl(ACC[m%12]>0?'sharp':'flat',x-11,y+3,.020,k)}
   o+=`<ellipse cx="${r1(x)}" cy="${y}" rx="3.700" ry="2.800" transform="rotate(-20 ${r1(x)} ${y})" fill="${k}"/><path d="M${r1(sx)} ${y}V${ty}" stroke="${k}" stroke-width="1.200"/>`;
   if(on.includes(s+1))o+=`<path d="M${r1(sx)} ${ty+1.500}h${cw}" stroke="${k}" stroke-width="3"/>`;else if(!on.includes(s-1))o+=`<path d="M${r1(sx)} ${ty}c1 5 6 5 4 12" fill="none" stroke="${k}" stroke-width="1.600"/>`});
  for(let s=0;s<e.steps;s++)if(!on.includes(s))o+=gl('rest',x0+s*cw-4,L.clef?bot-0:bot-0,.024,C.mute);
  o+=txt(b.x+(L.clef?28:7),b.y+b.h-5,cap,`font-size="13" fill="${k}"`)}
 const from=bx/p;for(let g=0;g<e.groups;g++){let d='';const N=clamp(Math.round((b.w-bx)/3),8,700);for(let i=0;i<=N;i++){const t=from+(e.d-from)*i/N;d+=(i?'L':'M')+r1(b.x+t*p)+' '+r1(Y(g,t))}o+=`<path d="${d}" fill="none" stroke="${k}" stroke-width="${g?1.300:2.200}"/>`}
 if(st*p>=2.500){let d='';for(const n of Phase.notes(e))if(n.t>=from){const x=r1(b.x+n.t*p),y=Y(n.g,n.t),q=n.first?3.200:2.100;d+=`M${r1(x-q)} ${r1(y)}a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0 ${-2*q} 0`}o+=`<path d="${d}" fill="${k}"/>`}
 for(const t of Phase.meetings(e))if(t>=from&&t*p>=bx+5)o+=`<circle cx="${r1(b.x+t*p)}" cy="${mid}" r="6.500" fill="${C.bg}" stroke="${k}" stroke-width="2.500"/>`;
 return o};
const cueNos=()=>Object.fromEntries(S.ev.filter(e=>e.type==='cue').sort((a,b)=>a.t-b.t).map((e,i)=>[e.id,i+1]));
const art=(p,C)=>{const W=total()*p,H=S.lanes.length*LH,cn=cueNos();let o='';
 for(const{s,t}of secs())o+=`<rect x="${r1(t*p)}" width="${r1(s.d*p)}" height="${H}" fill="${COL[s.col]}" opacity="${C.tint}"/><path d="M${r1(t*p)} 0V${H}" stroke="${C.staff}"/>`;
 S.lanes.forEach((l,i)=>o+=`<path d="M0 ${(i+1)*LH-.5}H${r1(W)}" stroke="${C.line}"/>`);
 const rank={cue:3,cloud:1};for(const e of[...S.ev].sort((a,b)=>(rank[a.type]??2)-(rank[b.type]??2)))if(e.type==='cue'||lane(e.lane))o+=`<g>${glyph(e,p,C,cn[e.id])}</g>`;
 return o};
const ruler=(p,C)=>{let o='';const W=total(),g=[5,10,15,30,60,120].find(g=>g*p>=52)||120;
 for(const{s,t}of secs()){const x=t*p,w=s.d*p,on=sel?.k==='sec'&&sel.id===s.id&&C===SCR,f=LIGHT[s.col]?'#141216':'#fff';
  o+=`<rect data-sec="${esc(s.id)}" x="${r1(x)}" y="0" width="${r1(w)}" height="38" fill="${COL[s.col]}"/>`;
  if(on)o+=`<rect x="${r1(x+2)}" y="2" width="${r1(Math.max(1,w-4))}" height="34" fill="none" stroke="${f}" stroke-width="2.500" pointer-events="none"/>`;
  const fit=Math.floor((w-12)/8.600);if(fit>1)o+=txt(x+7,24,s.name.length>fit?s.name.slice(0,fit-1)+'…':s.name,`font-size="15" font-weight="700" fill="${f}" pointer-events="none"`);
  if(w>s.name.length*8.600+70)o+=txt(x+w-10,24,mm(s.d),`font-size="14" text-anchor="end" fill="${f}" pointer-events="none"`)}
 for(let t=0;t<W;t+=g)o+=`<path d="M${r1(t*p)} 38v7" stroke="${C.mute}" pointer-events="none"/>`+txt(t*p+4,56,mm(t),`font-size="13" fill="${C.mute}" pointer-events="none"`);
 return o};
const draw=()=>{const W=Math.ceil(total()*pps),H=S.lanes.length*LH;
 $('ttl').textContent=S.title||'Untitled';
 $('inner').style.width=W+96+'px';
 $('ruler').setAttribute('width',W);$('score').setAttribute('width',W);$('score').setAttribute('height',H);
 $('art').innerHTML=art(pps,SCR);
 if(!drag){$('ruler').innerHTML=`<rect id="seek" y="38" width="${W}" height="24" fill="transparent"/>`+ruler(pps,SCR)+secs().map(o=>`<rect class="rs" data-rs="${esc(o.s.id)}" x="${r1(o.e*pps-12)}" width="14" height="38" fill="transparent"/>`).join('');
  $('hits').innerHTML=[...S.ev].sort((a,b)=>(b.type==='cue')-(a.type==='cue')||b.d-a.d).filter(e=>e.type==='cue'||lane(e.lane)).map(e=>{const b=box(e,pps),on=sel?.k==='ev'&&sel.id===e.id;if(e.type==='cue')b.h=24;return`<rect data-id="${esc(e.id)}" x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" fill="transparent"/>`+(on&&e.type!=='cue'?`<g class="rs" data-id="${esc(e.id)}"><rect x="${r1(b.x+b.w-8)}" y="${r1(b.y)}" width="26" height="${r1(b.h)}" fill="transparent"/><circle cx="${r1(b.x+b.w+4)}" cy="${r1(b.y+b.h/2)}" r="7" fill="var(--hot)"/></g>`:'')}).join('');
  $('labels').innerHTML=S.lanes.map(l=>`<button data-lane="${esc(l.id)}" class="${l.mute?'off':''}" style="height:${LH}px">${esc(l.name)}<small>${l.mute?'Muted':l.kind==='pitch'||l.kind==='keys'?noteName(l.lo)+' to '+noteName(l.hi):''}</small></button>`).join('')}
 $('corner').textContent=mm(total())+' long';
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;moveHead()};
const moveHead=()=>{$('head').style.left=96+pos*pps+'px';$('clock').innerHTML=`${mm(pos)} <small>/ ${mm(total())}</small>`};

/* ---------- tools ---------- */
const TOOLS=[['select','Select','<path d="M9 2v15l4-4 3 6 2.500-1.200-3-6H21z" fill="currentColor"/>'],['line','Line','<path d="M3 15C8 0 11 22 16 9s5-4 9-5"/>'],['hold','Held','<path d="M2 10 14 5l12 5-12 5z" fill="currentColor"/>'],['cloud','Cloud','<g fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="11" cy="5" r="2"/><circle cx="14" cy="14" r="2"/><circle cx="20" cy="8" r="2"/><circle cx="25" cy="15" r="2"/></g>'],['cell','Cell','<path d="M2 3h15v14H2zM17 10h9"/><circle cx="7" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="8" r="1.500" fill="currentColor"/>'],['pulse','Pulse','<path d="M2 10h4c5 0 5-7 9-7s5 7 11 7M6 10c5 0 5 7 9 7s5-7 9-7"/>'],['poem','Poem','<path d="M4 3v14M9 5h15M9 10h11M9 15h14"/>'],['sample','Sample','<path d="M3 8v4M7 5v10M11 2v16M15 6v8M19 4v12M23 8v4"/>'],['cue','Cue','<path d="M8 3h12l-6 10z" fill="currentColor"/><path d="M14 13v6"/>'],['note','Note','<path d="M7 4h14M14 4v13"/>']];
$('tools').innerHTML=TOOLS.map(t=>`<button data-tool="${t[0]}"><svg viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${t[2]}</svg>${t[1]}</button>`).join('');
const setTool=t=>{tool=t;for(const b of $('tools').children)b.setAttribute('aria-pressed',b.dataset.tool===t);$('score').classList.toggle('drawing',t!=='select')};
$('tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;setTool(b.dataset.tool);const h={line:'Draw a line across a part',hold:'Drag along a part',cloud:'Drag out a rectangle',cue:'Tap where the conductor cues'}[tool];if(h)say(h);else if(tool!=='select')say('Drag along a part, or tap')};
const make=(type,L,t,d,y,y1,pts)=>{const s=secAt(t).s,e={id:uid(),type,lane:type==='cue'?'':L.id,t:r1(t),d:type==='cue'?0:r1(Math.max(1,d))};
 if(type==='line')e.pts=pts;if(type==='hold')Object.assign(e,{y,shape:'swell'});if(type==='cloud')Object.assign(e,{y0:Math.min(y,y1),y1:Math.max(y,y1),dens:1.500,mark:L.kind==='perc'?'x':'dot'});
 if(type==='cell')Object.assign(e,{notes:field(s,L,5),speed:1,text:'Any order'});if(type==='pulse')Object.assign(e,{steps:8,on:[0,3,6],notes:field(s,L,3),bpm:beatNear(t),groups:2,mode:'shift',every:4,lens:[8,9,10,11],pct:2,unfold:'none'});if(type==='poem')e.text='New line';if(type==='sample')Object.assign(e,{text:'Sample',gain:.7});if(type==='cue'||type==='note')e.text='';return e};
const beatNear=t=>{const q=secAt(t);return S.ev.find(e=>e.type==='pulse'&&e.t>=q.t&&e.t<q.e)?.bpm||88};
const field=(s,L,n,r=Math.random)=>{const a=[];for(let m=L.lo;m<=L.hi;m++)if(s.pcs.includes(m%12))a.push(m);if(!a.length)a.push(Math.round((L.lo+L.hi)/2));const st=Math.floor(r()*Math.max(1,a.length-n));return a.slice(st,st+n).sort(()=>r()-.5)};
const snap=(m,s)=>{if(!s.pcs.length)return m;let b=m,bd=99;for(let q=Math.floor(m)-6;q<=m+7;q++)if(s.pcs.includes(((q%12)+12)%12)&&Math.abs(q-m)<bd)bd=Math.abs(q-m),b=q;return b};
const simplify=(p,tol)=>{if(p.length<3)return p;let i=0,m=0;const[a,b]=[p[0],p.at(-1)];for(let k=1;k<p.length-1;k++){const u=(p[k][0]-a[0])/((b[0]-a[0])||1),d=Math.abs(p[k][1]-(a[1]+u*(b[1]-a[1])));if(d>m)m=d,i=k}return m>tol?[...simplify(p.slice(0,i+1),tol).slice(0,-1),...simplify(p.slice(i),tol)]:[a,b]};

/* ---------- pointer ---------- */
const at=e=>{const r=$('score').getBoundingClientRect();return{t:clamp((e.clientX-r.left)/pps,0,total()),v:(e.clientY-r.top)/LH}};
const sv=$('score');
sv.onpointerdown=e=>{if(e.button||drag)return;const p=at(e),i=clamp(Math.floor(p.v),0,S.lanes.length-1),L=S.lanes[i];
 if(tool!=='select'){drag={k:'new',L,i,a:p,pts:[[p.t,clamp(p.v-i,.03,.97)]]};sv.setPointerCapture(e.pointerId);return}
 const h=e.target.closest('[data-id]');if(!h)return;const ev=evs(h.dataset.id);if(!ev)return;
 begin();drag={k:h.classList.contains('rs')?'size':'move',ev,a:p,o:JSON.parse(JSON.stringify(ev)),x:e.clientX,y:e.clientY,i:li(ev.lane)};sv.setPointerCapture(e.pointerId)};
sv.onpointermove=e=>{if(!drag)return;const p=at(e),D=drag,ev=D.ev;
 if(D.k==='new'){const v=clamp(p.v-D.i,.03,.97),l=D.pts.at(-1);if(tool==='line'){if(p.t>l[0])D.pts.push([p.t,v])}else D.pts[1]=[p.t,v];
  const Y=v=>(D.i+v)*LH,a=D.pts[0],b=D.pts.at(-1);$('ghost').setAttribute('d',tool==='line'?D.pts.map((q,i)=>(i?'L':'M')+q[0]*pps+' '+Y(q[1])).join(''):tool==='cue'?'':tool==='cloud'?`M${a[0]*pps} ${Y(a[1])}H${b[0]*pps}V${Y(b[1])}H${a[0]*pps}Z`:`M${a[0]*pps} ${Y(a[1])}H${b[0]*pps}`);return}
 if(D.k==='size'){ev.d=r1(clamp(p.t-ev.t,1,total()-ev.t));draw();return}
 if(D.k!=='move')return;if(!D.moved&&Math.hypot(e.clientX-D.x,e.clientY-D.y)<6)return;D.moved=true;
 ev.t=r1(clamp(D.o.t+p.t-D.a.t,0,total()-(ev.d||0)));
 if(ev.type!=='cue'){let dv=p.v-D.a.v;const ni=clamp(Math.floor(p.v),0,S.lanes.length-1);ev.lane=S.lanes[ni].id;dv-=ni-D.i;
  if(ev.type==='hold')ev.y=clamp(D.o.y+dv,.08,.92);
  if(ev.type==='cloud'){dv=clamp(dv,-D.o.y0,1-D.o.y1);ev.y0=D.o.y0+dv;ev.y1=D.o.y1+dv}
  if(ev.type==='line'){const ys=D.o.pts.map(q=>q[1]);dv=clamp(dv,.03-Math.min(...ys),.97-Math.max(...ys));ev.pts=D.o.pts.map(q=>[q[0],Math.round((q[1]+dv)*1000)/1000])}}
 draw()};
const up=e=>{const D=drag;if(!D)return;drag=null;$('ghost').setAttribute('d','');
 if(D.k==='new'){if(e.type==='pointercancel')return;const a=D.pts[0],b=D.pts.at(-1);let t=a[0],d=b[0]-a[0];const small=Math.abs(d)*pps<10;
  if(tool==='line'&&small){say('Draw left to right to make a line');return}
  if(d<0){t=b[0];d=-d}if(small)d=Math.max(8,110/pps);d=Math.min(d,total()-t);let y1=b[1];if(tool==='cloud'&&(small||Math.abs(y1-a[1])<.12)){a[1]=.15;y1=.85}
  const pts=tool==='line'?simplify(D.pts,.03).map(q=>[Math.round((q[0]-t)/d*1000)/1000,Math.round(q[1]*1000)/1000]):0;
  const ev=make(tool,D.L,t,d,a[1],y1,pts);act(()=>S.ev.push(ev));sel={k:'ev',id:ev.id};if(tool!=='line'&&tool!=='cue')setTool('select');draw();if(tool==='select')panel();return}
 if(D.k==='move'&&!D.moved||D.k==='size'||D.k==='move')sel={k:'ev',id:D.ev.id};
 if(e.type==='pointercancel')Object.assign(D.ev,D.o);
 done();panel()};
sv.onpointerup=up;sv.onpointercancel=up;
sv.onclick=e=>{if(tool==='select'&&!e.target.closest('[data-id]')&&sel){const r=sv.getBoundingClientRect();if(e.clientX>=r.left){sel=null;draw();panel()}}};
const ru=$('ruler');
ru.onpointerdown=e=>{const rs=e.target.closest('[data-rs]');if(!rs)return;begin();const o=secs().find(o=>o.s.id===rs.dataset.rs);drag={k:'sec',o,x:e.clientX,snap:JSON.stringify(S)};ru.setPointerCapture(e.pointerId)};
ru.onpointermove=e=>{if(drag?.k!=='sec')return;const d=Math.round(clamp(drag.o.s.d+(e.clientX-drag.x)/pps,5,1200));if(d===drag.d)return;drag.d=d;S=JSON.parse(drag.snap);resizeSec(drag.o.s.id,d);draw();ru.innerHTML=ruler(pps,SCR)};
ru.onpointerup=ru.onpointercancel=()=>{if(drag?.k!=='sec')return;const id=drag.o.s.id;drag=null;done();sel={k:'sec',id};draw();panel()};
ru.onclick=e=>{const s=e.target.closest('[data-sec]');if(s){sel={k:'sec',id:s.dataset.sec};draw();panel()}else if(e.target.id==='seek')seek((e.clientX-ru.getBoundingClientRect().left)/pps)};
const resizeSec=(id,d)=>{const o=secs().find(o=>o.s.id===id),k=d/o.s.d,dl=d-o.s.d;for(const e of S.ev){if(e.t>=o.e)e.t=r1(e.t+dl);else if(e.t>=o.t){e.t=r1(o.t+(e.t-o.t)*k);if(e.d)e.d=r1(Math.max(1,e.d*k))}}o.s.d=d};
$('labels').onclick=e=>{const b=e.target.closest('[data-lane]');if(b){sel={k:'lane',id:b.dataset.lane};draw();panel()}};
const zoom=p=>{const sc=$('scroll'),c=(sc.scrollLeft+(sc.clientWidth-96)/2)/pps;pps=clamp(p,.3,40);draw();sc.scrollLeft=c*pps-(sc.clientWidth-96)/2};
$('zin').onclick=()=>zoom(pps*1.600);$('zout').onclick=()=>zoom(pps/1.600);const fit=()=>{pps=Math.max(.3,($('scroll').clientWidth-100)/total());draw();$('scroll').scrollLeft=0};$('zfit').onclick=fit;
$('undo').onclick=()=>swap(past,future);$('redo').onclick=()=>swap(future,past);
$('piece').onclick=()=>{sel=sel?.k==='piece'?null:{k:'piece'};draw();panel()};

/* ---------- side panel ---------- */
const fld=(id,l,v,o='')=>`<label for="${id}">${l}</label><input id="${id}" value="${esc(v)}" ${o}>`;
const sl=(id,l,v,a,b,s)=>`<label for="${id}">${l}</label><input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}">`;
const opt=(id,l,v,os)=>`<label for="${id}">${l}</label><select id="${id}">${os.map(o=>`<option value="${o[0]}" ${String(o[0])===String(v)?'selected':''}>${o[1]}</option>`).join('')}</select>`;
const hd=t=>`<div class="hd"><h2>${esc(t)}</h2><button id="x">Close</button></div>`;
const secParse=s=>{const m=String(s).trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);return m?(+m[1]||0)*60+ +m[2]:null};
const parseNotes=s=>{const o=[];for(const w of s.split(/[\s,]+/)){const m=w.match(/^([A-Ga-g])(##|bb|[#♯b♭]?)(-?\d)$/);if(m){const n={c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1].toLowerCase()]+({'#':1,'♯':1,'##':2,'b':-1,'♭':-1,'bb':-2}[m[2]]||0)+(+m[3]+1)*12;if(n>=21&&n<=108)o.push(n)}}return o};
const bind=(id,f,ev='change')=>{const x=$(id);if(x)x.addEventListener(ev,()=>act(()=>f(x.value,x)))};
const live=(id,f)=>{const x=$(id);if(!x)return;x.addEventListener('focus',begin);x.addEventListener('pointerdown',begin);x.addEventListener('input',()=>{mark0??=JSON.stringify(S);f(x.value);draw();try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}});x.addEventListener('change',done);x.addEventListener('blur',()=>{if(mark0)done()})};
const nm={line:'Line',hold:'Held tone',cloud:'Cloud',cell:'Boxed cell',pulse:'Pulse',poem:'Poem line',sample:'Sample',cue:'Conductor cue',note:'Note'};
const panel=()=>{const a=$('side');if(!sel){a.hidden=true;return}a.hidden=false;a.scrollTop=0;
 if(sel.k==='ev'){const e=evs(sel.id);if(!e){sel=null;a.hidden=true;return}
  let h=hd(nm[e.type]);
  if(e.type==='poem')h+=`<label for="i-text">Words</label><textarea id="i-text">${esc(e.text)}</textarea>`;
  if(e.type==='cell')h+=fld('i-notes','Notes',e.notes.map(noteName).join(' '),'autocapitalize="off" autocorrect="off" spellcheck="false"')+fld('i-text','Instruction',e.text)+opt('i-speed','Pace when heard',e.speed,[[.4,'Slow'],[1,'Moderate'],[2,'Fast']]);
  if(e.type==='pulse'){const m=Phase.meetings(e,3600).filter(t=>t>0);
   h+=`<label>Pattern, in quavers</label><div class="pcs steps">${Array.from({length:e.steps},(_,i)=>`<button data-st="${i}" aria-pressed="${e.on.includes(i)}">${i+1}</button>`).join('')}</div><div class="two"><div>${opt('i-steps','Loop length',e.steps,Array.from({length:14},(_,i)=>[i+3,i+3+' quavers']))}</div><div>${fld('i-bpm','Beats a minute',e.bpm,'inputmode="decimal"')}</div></div>`+
   (lane(e.lane)?.kind==='perc'?'':fld('i-notes','Notes, in turn',e.notes.map(noteName).join(' '),'autocapitalize="off" autocorrect="off" spellcheck="false"'))+
   opt('i-groups','Groups',e.groups,[[1,'Everyone together'],[2,'2 groups'],[3,'3 groups'],[4,'4 groups']])+
   (e.groups<2?'':opt('i-mode','How they drift',e.mode,[['shift','Slip: wait an extra quaver now and then'],['length','Unequal loops on a shared beat'],['tempo','Slightly different speeds']])+
    (e.mode==='shift'?opt('i-every','Slip after',e.every,[1,2,3,4,6,8,12,16].map(n=>[n,n+(n>1?' times through':' time through')])):e.mode==='length'?fld('i-lens','Loop length of each group',Array.from({length:e.groups},(_,g)=>Phase.loopLen(e,g)).join(' '),'inputmode="text"'):sl('i-pct',`Each group ${e.pct}% faster than the last`,e.pct,.5,12,.5)))+
   opt('i-unfold','Unfolding',e.unfold,[['none','Whole pattern throughout'],['build','Build up, note by note'],['thin','Thin out, note by note'],['arch','Build, then thin']])+
   (e.groups<2?'':`<p>${m.length?`Back in sync after ${mm(m[0])}${m[1]?', then '+mm(m[1]):''}.`:'These loops take over an hour to meet.'}</p>${m.length&&m[0]<=total()-e.t&&Math.abs(m[0]-e.d)>.2?'<div class="acts"><button id="i-meet">End where they meet</button></div>':''}`)+`<h3>What players are told</h3><p>${Phase.words(e).map(esc).join('<br>')}</p>`}
  if(['sample','cue','note'].includes(e.type))h+=fld('i-text',e.type==='sample'?'What it is':'Text',e.text);
  if(e.type==='sample')h+=`<label for="i-file">Audio file</label><input type="file" id="i-file" accept="audio/*"><p>${e.file?'Loaded: '+esc(e.file)+'. ':''}Audio stays on this device only.</p>`+sl('i-gain','Level',e.gain,0,1,.05);
  if(e.type==='hold')h+=opt('i-shape','Shape',e.shape,[['swell','Swell'],['cresc','Grow'],['dim','Fade'],['flat','Even']]);
  if(e.type==='line')h+=opt('i-glide','Between pitches',e.steps?1:0,[[0,'Slide freely'],[1,"Step through the section's pitches"]]);
  if(e.type==='cloud')h+=sl('i-dens','Density: '+e.dens+' a second',e.dens,.1,12,.1)+opt('i-mark','Mark',e.mark,[['dot','Dots: short notes'],['dash','Dashes: brushed'],['x','Crosses: noise, key clicks']]);
  h+=`<div class="two"><div>${fld('i-t','Starts',mm(e.t),'inputmode="text"')}</div>${e.type==='cue'?'':`<div>${fld('i-d','Seconds',e.d,'inputmode="decimal"')}</div>`}</div>`;
  if(e.type!=='cue')h+=opt('i-lane','Part',e.lane,S.lanes.map(l=>[l.id,esc(l.name)]));
  a.innerHTML=h+`<div class="acts">${e.type==='cue'?'':'<button id="hear">Hear it</button>'}<button id="dup">Duplicate</button><button id="del">Delete</button></div>`;
  live('i-text',v=>e.text=v);live('i-gain',v=>e.gain=+v);live('i-dens',v=>{e.dens=+v;document.querySelector('label[for=i-dens]').textContent=`Density: ${v} a second`});
  const E=()=>evs(sel?.id)||e;
  bind('i-notes',(v,x)=>{const n=parseNotes(v);if(n.length)E().notes=n;else say('Write notes like C4 E♭4 F#5');x.value=E().notes.map(noteName).join(' ')});
  if(e.type==='pulse'){const re=()=>setTimeout(()=>{const y=$('side').scrollTop;panel();$('side').scrollTop=y}),num=(id,k)=>bind(id,v=>{E()[k]=+v;re()});
   a.querySelector('.steps').onclick=x=>{const q=x.target.closest('button');if(!q)return;const i=+q.dataset.st,O=E();if(O.on.includes(i)&&O.on.length<2){say('Keep at least one note');return}act(()=>{const n=E();n.on=n.on.includes(i)?n.on.filter(z=>z!==i):[...n.on,i].sort((c,d)=>c-d)});re()};
   bind('i-steps',v=>{const n=E();n.steps=+v;n.on=n.on.filter(z=>z<n.steps);if(!n.on.length)n.on=[0];n.lens=[0,1,2,3].map(g=>n.steps+g);re()});
   bind('i-bpm',v=>{const q=+v;if(q>=20&&q<=240)E().bpm=q;else say('Between 20 and 240');re()});num('i-groups','groups');num('i-every','every');bind('i-mode',v=>{E().mode=v;re()});bind('i-unfold',v=>{E().unfold=v;re()});num('i-pct','pct');
   bind('i-lens',v=>{const q=v.split(/[^\d]+/).filter(Boolean).map(Number).filter(n=>n>1&&n<33);if(q.length)E().lens=[0,1,2,3].map(g=>q[g]??q.at(-1)+g-q.length+1);re()});
   if($('i-meet'))$('i-meet').onclick=()=>{act(()=>{const n=E();n.d=r1(Phase.meetings(n,3600).filter(t=>t>0)[0])});re()}}
  bind('i-speed',v=>E().speed=+v);bind('i-shape',v=>E().shape=v);bind('i-glide',v=>E().steps=v==='1');bind('i-mark',v=>E().mark=v);bind('i-lane',v=>E().lane=v);
  bind('i-t',(v,x)=>{const n=secParse(v);if(n!=null)E().t=clamp(n,0,total()-(E().d||0));x.value=mm(E().t)});bind('i-d',(v,x)=>{const n=secParse(v);if(n)E().d=clamp(n,1,total()-E().t);x.value=E().d});
  if($('i-file'))$('i-file').onchange=async x=>{const f=x.target.files[0];if(!f)return;const b=await f.arrayBuffer();try{const c=ctx(),q=await c.decodeAudioData(b.slice(0));bufs[e.id]=q;await idb('readwrite',s=>s.put(b,e.id)).catch(()=>say('Loaded for now, but this browser would not keep it'));act(()=>{const n=E();n.file=f.name;if(n.text==='Sample')n.text=f.name.replace(/\.\w+$/,'')});panel()}catch{say("That file wouldn't decode as audio")}};
  if($('hear'))$('hear').onclick=()=>{start(E().t,E())};
  $('dup').onclick=()=>{const n=JSON.parse(JSON.stringify(E()));n.id=uid();n.t=clamp(r1(n.t+(n.d||10)+1),0,Math.max(0,total()-n.d));if(bufs[e.id]){bufs[n.id]=bufs[e.id];idb('readonly',s=>s.get(e.id)).then(b=>b&&idb('readwrite',s=>s.put(b,n.id))).catch(()=>{})}act(()=>S.ev.push(n));sel={k:'ev',id:n.id};draw();panel()};$('del').onclick=del}
 if(sel.k==='sec'){const s=S.sections.find(s=>s.id===sel.id);if(!s){sel=null;a.hidden=true;return}const i=S.sections.indexOf(s),Q=()=>S.sections.find(q=>q.id===s.id);
  a.innerHTML=hd('Section')+`<div class="two"><div>${fld('s-name','Name',s.name)}</div><div>${fld('s-d','Length',mm(s.d))}</div></div>`+fld('s-note','Instruction to players',s.note)+`<label>Pitch field</label><div class="pcs">${PC.map((n,k)=>`<button data-pc="${k}" aria-pressed="${s.pcs.includes(k)}">${n}</button>`).join('')}</div>`+opt('s-col','Colour',s.col,['Vermilion','Yellow','Cobalt','Teal','Plum','Coral','Periwinkle','Lime'].map((n,k)=>[k,n]))+
  `<h3>Generate material</h3><p>Fills the parts that are empty in this section, using its pitch field. Undo and try again until something interesting turns up.</p>`+opt('g-tex','Texture',gen.tex,[['still','Still: held tones'],['drift','Drifting: lines'],['cells','Cellular: boxed notes'],['swarm','Swarming: clouds'],['phase','Phasing: rhythms that slip in and out of sync'],['mix','Mixed']])+sl('g-den','Fullness',gen.den,.1,1,.05)+
  `<div class="acts"><button id="g-go" class="go">Generate</button><button id="s-clear">Clear section</button></div><h3>Order</h3><div class="acts"><button id="s-l" ${i?'':'disabled'}>Earlier</button><button id="s-r" ${i<S.sections.length-1?'':'disabled'}>Later</button><button id="s-add">Add after</button><button id="s-dup">Duplicate</button><button id="s-play">Play from here</button><button id="s-del" ${S.sections.length>1?'':'disabled'}>Delete</button></div>`;
  live('s-name',v=>Q().name=v);live('s-note',v=>Q().note=v);
  bind('s-d',(v,x)=>{const n=secParse(v);if(n)resizeSec(s.id,clamp(Math.round(n),5,1200));x.value=mm(Q().d)});bind('s-col',v=>Q().col=+v);
  a.querySelector('.pcs').onclick=x=>{const b=x.target.closest('button');if(!b)return;const k=+b.dataset.pc,on=!Q().pcs.includes(k);act(()=>{const q=Q();q.pcs=on?[...q.pcs,k]:q.pcs.filter(z=>z!==k)});b.setAttribute('aria-pressed',on)};
  $('g-tex').onchange=x=>gen.tex=x.target.value;$('g-den').oninput=x=>gen.den=+x.target.value;$('g-go').onclick=()=>generate(s.id);
  $('s-clear').onclick=()=>act(()=>{const o=secs()[i];S.ev=S.ev.filter(e=>e.t<o.t||e.t>=o.e)});
  const move=j=>act(()=>{const o=secs(),A=o[Math.min(i,j)],B=o[Math.max(i,j)];for(const e of S.ev){if(e.t>=A.t&&e.t<A.e)e.t=r1(e.t+B.s.d);else if(e.t>=B.t&&e.t<B.e)e.t=r1(e.t-A.s.d)}[S.sections[i],S.sections[j]]=[S.sections[j],S.sections[i]]});
  $('s-l').onclick=()=>{move(i-1);panel()};$('s-r').onclick=()=>{move(i+1);panel()};
  const ins=(n,copy)=>{act(()=>{const o=secs()[i],inS=S.ev.filter(e=>e.t>=o.t&&e.t<o.e);for(const e of S.ev)if(e.t>=o.e)e.t=r1(e.t+n.d);S.sections.splice(i+1,0,n);if(copy)for(const e of inS)S.ev.push({...JSON.parse(JSON.stringify(e)),id:uid(),t:r1(e.t+o.s.d)})});sel={k:'sec',id:n.id};draw();panel()};
  $('s-add').onclick=()=>ins({id:uid(),name:'New section',d:60,pcs:[...Q().pcs],col:(Q().col+1)%8,note:''});$('s-dup').onclick=()=>ins({...JSON.parse(JSON.stringify(Q())),id:uid(),name:Q().name+' again'},true);
  $('s-play').onclick=()=>start(secs()[i].t);
  $('s-del').onclick=()=>{act(()=>{const o=secs()[i];S.ev=S.ev.filter(e=>e.t<o.t||e.t>=o.e);for(const e of S.ev)if(e.t>=o.e)e.t=r1(e.t-o.s.d);S.sections.splice(i,1)});sel=null;draw();panel()}}
 if(sel.k==='lane'){const l=lane(sel.id);if(!l){sel=null;a.hidden=true;return}const Q=()=>lane(l.id),pit=l.kind==='pitch'||l.kind==='keys';
  a.innerHTML=hd('Part')+fld('l-name','Name',l.name)+fld('l-who','Who plays it',l.who)+fld('l-n','Players',l.players??'','inputmode="numeric"')+opt('l-kind','Kind',l.kind,[['pitch','Pitched'],['keys','Keyboard or plucked'],['perc','Percussion'],['voice','Voice'],['tape','Electronics']])+(pit?opt('l-clef','Clef',l.clef,[['treble','Treble'],['alto','Alto'],['bass','Bass']])+`<div class="two"><div>${fld('l-lo','Lowest note',noteName(l.lo))}</div><div>${fld('l-hi','Highest note',noteName(l.hi))}</div></div><p>Players may read at any octave. Keep the range to a tenth or so if beginners will play.</p>`:'')+`<div class="acts"><button id="l-mute">${l.mute?'Unmute':'Mute'}</button><button id="l-add">Add part below</button><button id="l-del" ${S.lanes.length>1?'':'disabled'}>Delete</button></div>`;
  live('l-name',v=>Q().name=v);live('l-who',v=>Q().who=v);bind('l-n',(v,x)=>{const n=parseInt(v,10);Q().players=n>=0?n:undefined;x.value=Q().players??''});bind('l-kind',v=>{Q().kind=v;if((v==='pitch'||v==='keys')&&!Q().clef)Q().clef='treble';setTimeout(panel)});bind('l-clef',v=>Q().clef=v);
  const nb=(id,k)=>bind(id,(v,x)=>{const n=parseNotes(v)[0],q=Q();if(n&&(k==='lo'?n<q.hi:n>q.lo))q[k]=n;else say('Write a note like C4, with the lowest below the highest');x.value=noteName(q[k])});nb('l-lo','lo');nb('l-hi','hi');
  $('l-mute').onclick=()=>{act(()=>Q().mute=!Q().mute);panel()};$('l-add').onclick=()=>{const n={id:uid(),name:'New part',who:'',kind:'pitch',clef:'treble',lo:60,hi:79};act(()=>S.lanes.splice(li(l.id)+1,0,n));sel={k:'lane',id:n.id};draw();panel()};
  $('l-del').onclick=()=>{act(()=>{S.ev=S.ev.filter(e=>e.lane!==l.id);S.lanes=S.lanes.filter(q=>q.id!==l.id)});sel=null;draw();panel()}}
 if(sel.k==='piece'){const c=check();
  a.innerHTML=hd('Piece')+(S.example?'<p>This is a made-up example. Start blank when you want your own page.</p>':'')+fld('p-title','Title',S.title)+fld('p-by','Composer',S.by)+`<p>${heads()?heads()+' players across the parts. Tap a part name to change its count.':''}</p>`+
  `<div class="acts"><button id="p-roll">New realisation</button><button id="p-new">Start blank</button></div><p>A new realisation scatters the clouds and cells differently. The score's instructions stay the same.</p>
  <h3>Check for players</h3>${c.length?`<ul class="chk">${c.map((q,i)=>`<li><button data-c="${i}">${esc(q.m)}</button></li>`).join('')}</ul>`:'<p>Nothing to flag.</p>'}
  <h3>Take it away</h3>${dl?opt('p-which','PDF of','',[['','Full score'],...S.lanes.map(l=>[l.id,esc(l.name)+' part'])]):''}<div class="acts">${dl?'<button id="p-pdf" class="go">Make PDF</button><button id="p-svg">Drawing as SVG</button><button id="p-json">Backup file</button>':''}<button id="p-md">Copy timing sheet</button></div><textarea id="p-out" readonly hidden aria-label="Timing sheet"></textarea>
  <label for="p-open">Open a backup file</label><input type="file" id="p-open" accept=".json">`;
  live('p-title',v=>S.title=v);live('p-by',v=>S.by=v);
  $('p-roll').onclick=()=>{act(()=>S.seed=1+Math.floor(Math.random()*9999));say('Realisation '+S.seed)};
  $('p-new').onclick=()=>{act(()=>{S=blank()});sel={k:'sec',id:S.sections[0].id};stop();pos=0;fit();panel();say('Undo brings the last piece back')};
  a.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const q=c[b.dataset.c];pos=q.t;zoom(Math.max(pps,4));$('scroll').scrollLeft=q.t*pps-40;if(q.id){sel={k:'ev',id:q.id};draw();panel()}});
  $('p-md').onclick=async()=>{const m=sheet();try{await navigator.clipboard.writeText(m);say('Timing sheet copied as Markdown')}catch{$('p-out').hidden=false;$('p-out').value=m;$('p-out').select()}};
  if(dl){$('p-json').onclick=()=>out('json',JSON.stringify(S,null,1));$('p-svg').onclick=()=>out('svg',longSvg());$('p-pdf').onclick=pdf}
  $('p-open').onchange=async x=>{try{const n=JSON.parse(await x.target.files[0].text());if(!Array.isArray(n.lanes)||!Array.isArray(n.ev)||!Array.isArray(n.sections)||!n.sections.length)throw 0;act(()=>S=n);sel=null;fit();panel()}catch{say("That isn't a sketch backup")}}}
 $('x').onclick=()=>{if(mark0)done();sel=null;draw();panel()}};
const del=()=>{if(sel?.k!=='ev')return;act(()=>S.ev=S.ev.filter(e=>e.id!==sel.id));sel=null;draw();panel()};

/* ---------- generate ---------- */
const gen={tex:'mix',den:.5};
const generate=id=>{const o=secs().find(o=>o.s.id===id),r=Math.random,add=[];let n=0;
 const gb=beatNear(o.t)===88?[60,72,80,88,96,108][Math.floor(r()*6)]:beatNear(o.t),bpm=S.ev.some(e=>e.type==='pulse'&&e.t>=o.t&&e.t<o.e)?beatNear(o.t):gb,gs=[6,7,8,8,9,10,12][Math.floor(r()*7)];for(const L of S.lanes){if(L.kind==='voice'||S.ev.some(e=>e.lane===L.id&&e.t<o.e&&e.t+e.d>o.t))continue;n++;
  let t=o.t+r()*o.s.d*.3*(1.200-gen.den);while(t<o.e-4){const sp=o.s.d*(.15+r()*.4)*(.5+gen.den*.7),d=Math.min(sp,o.e-t);if(d<4)break;
   const tx=gen.tex==='mix'?['still','drift','cells','swarm','phase'][Math.floor(r()*5)]:gen.tex;let ty={still:'hold',drift:r()<.7?'line':'hold',cells:'cell',swarm:'cloud',phase:'pulse'}[tx];
   if(L.kind==='perc'&&ty!=='pulse')ty='cloud';if(L.kind==='tape'&&(ty==='cell'||ty==='pulse'))ty='hold';if(L.kind==='keys'&&(ty==='line'||ty==='hold'))ty=r()<.5?'cloud':'cell';
   const e={id:uid(),type:ty,lane:L.id,t:r1(t),d:r1(d)};
   if(ty==='hold')Object.assign(e,{y:.15+r()*.7,shape:['swell','swell','cresc','dim'][Math.floor(r()*4)]});
   if(ty==='line'){const k=3+Math.floor(r()*5);let v=.2+r()*.6;e.pts=Array.from({length:k+1},(_,i)=>{v=clamp(v+(r()-.5)*.55,.08,.92);return[Math.round(i/k*1000)/1000,Math.round(v*1000)/1000]})}
   if(ty==='cloud'){const c=.25+r()*.5,w=.15+r()*.3;Object.assign(e,{y0:clamp(c-w,.05,.8),y1:clamp(c+w,.2,.95),dens:Math.round((.3+gen.den*(tx==='swarm'?5:1.500)*r())*10)/10,mark:L.kind==='perc'?'x':r()<.7?'dot':'dash'})}
   if(ty==='cell')Object.assign(e,{notes:field(o.s,L,3+Math.floor(r()*4),r),speed:[.4,1,1,2][Math.floor(r()*4)],text:['Any order','In order, own time','With long silences'][Math.floor(r()*3)]});
   if(ty==='pulse'){const k=2+Math.floor(r()*3+gen.den),ln=[0,1,2,3].map(g=>gs+g);Object.assign(e,{steps:gs,on:Phase.euclid(Math.min(k,gs-1),gs),notes:field(o.s,L,2+Math.floor(r()*4),r),bpm,groups:clamp(Math.floor((L.players||6)/2),1,2+Math.floor(r()*2)),mode:r()<.5?'shift':'length',every:[1,2,2,4][Math.floor(r()*4)],lens:ln,pct:2,unfold:['none','build','thin','arch'][Math.floor(r()*4)]});
    const M=Phase.meetings(e,o.e-e.t).filter(x=>x>8);if(M.length)e.d=r1(M.reduce((a,x)=>Math.abs(x-d)<Math.abs(a-d)?x:a))}
   add.push(e);t+=e.d+o.s.d*(1-gen.den)*(.1+r()*.35)}}
 if(!n){say('Every part already has something here. Clear the section first, or draw by hand');return}act(()=>S.ev.push(...add));say(add.length+' ideas added')};

/* ---------- check, timing sheet ---------- */
const heads=()=>S.lanes.reduce((a,l)=>a+(l.players||0),0);
const check=()=>{const o=[],pu=S.ev.filter(e=>e.type==='pulse'&&lane(e.lane)).sort((a,b)=>a.t-b.t),cn=S.ev.filter(e=>e.type==='cue');
 for(const q of secs()){if(!cn.some(c=>Math.abs(c.t-q.t)<4))o.push({t:q.t,m:`${q.s.name} starts at ${mm(q.t)} with no conductor cue.`});if(!q.s.pcs.length)o.push({t:q.t,m:`${q.s.name} has no pitches in its field.`})}
 for(const e of pu){const L=lane(e.lane);if(L.players&&e.groups>1&&L.players/e.groups<2)o.push({t:e.t,id:e.id,m:`The ${L.name} pulse at ${mm(e.t)} splits ${L.players} player${L.players>1?'s':''} into ${e.groups} groups, so someone counts alone.`});
  if(e.mode==='tempo'&&e.groups>1)o.push({t:e.t,id:e.id,m:`The ${L.name} pulse at ${mm(e.t)} uses different speeds. A conductor can't beat that, so each group needs a leader.`})}
 for(let i=0;i<pu.length;i++)for(let j=i+1;j<pu.length;j++)if(pu[j].t<pu[i].t+pu[i].d&&pu[j].bpm!==pu[i].bpm)o.push({t:pu[j].t,id:pu[j].id,m:`Two beats at once from ${mm(pu[j].t)}: ${pu[i].bpm} and ${pu[j].bpm} a minute. One conductor can show only one.`});
 for(const e of S.ev){if(e.type==='poem'){const w=e.text.split(/\s+/).filter(Boolean).length/e.d;if(w>2.500)o.push({t:e.t,id:e.id,m:`Poem line at ${mm(e.t)} needs ${r1(w)} words a second. Relaxed speech is nearer 2.`});
   const b=S.ev.filter(x=>x.id!==e.id&&!['cue','note','poem'].includes(x.type)&&x.t<e.t+e.d&&x.t+x.d>e.t&&!lane(x.lane)?.mute),n=new Set(b.map(x=>x.lane)).size;if(n>=4)o.push({t:e.t,id:e.id,m:`${n} parts are playing under the poem line at ${mm(e.t)}. The words may not carry.`})}
  const L=lane(e.lane);if(e.type==='cell'&&L&&e.notes.some(m=>m<L.lo||m>L.hi))o.push({t:e.t,id:e.id,m:`The ${L.name} cell at ${mm(e.t)} goes outside the part's range.`})}
 for(const L of S.lanes){if(!['pitch','perc'].includes(L.kind))continue;let t=0,g=0,at=0;for(const e of[...S.ev.filter(e=>e.lane===L.id).sort((a,b)=>a.t-b.t),{t:total(),d:0}]){if(e.t-t>g)g=e.t-t,at=t;t=Math.max(t,e.t+e.d)}if(g>120)o.push({t:at,m:`${L.name} rests for ${mm(g)} from ${mm(at)}. That's long for a group to sit out.`})}
 return o.sort((a,b)=>a.t-b.t)};
const cell=s=>String(s||'').replace(/\n/g,' / ').replace(/\|/g,'\\|');
const sheet=()=>{let m=`# ${S.title}\n\n${S.by?S.by+'. ':''}Duration ${mm(total())}\n\n## Parts\n\n`+S.lanes.map(l=>`- **${l.name}**: ${l.who||'open'}${l.players?', '+l.players+(l.players>1?' players':' player'):''}${l.kind==='pitch'||l.kind==='keys'?`, ${l.clef} clef, ${noteName(l.lo)} to ${noteName(l.hi)}`:''}`).join('\n')+'\n';
 for(const q of secs()){m+=`\n## ${q.s.name} (${mm(q.t)} to ${mm(q.e)})\n\n${q.s.note?q.s.note+'\n\n':''}Pitch field: ${q.s.pcs.slice().sort((a,b)=>a-b).map(k=>PC[k]).join(' ')||'none'}\n\n| Time | Length | Part | Event |\n|---|---|---|---|\n`;
  for(const e of S.ev.filter(e=>e.t>=q.t&&e.t<q.e).sort((a,b)=>a.t-b.t))m+=`| ${mm(e.t)} | ${e.d?Math.round(e.d)+' s':''} | ${cell(lane(e.lane)?.name||'Conductor')} | ${nm[e.type]}${e.type==='cell'?': '+e.notes.map(noteName).join(' ')+(e.text?', '+cell(e.text):''):e.type==='pulse'?`: ${e.steps}-quaver loop on ${e.on.map(i=>i+1).join(' ')}, ${e.bpm} bpm, ${e.notes.map(noteName).join(' ')}. ${Phase.words(e).join('. ').replace(/\.\./g,'.')}`:e.text?': '+cell(e.text):''} |\n`}
 return m};

/* ---------- export ---------- */
const fn=(x,sfx='')=>(S.title.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'sketch')+sfx+'.'+x;
const out=async(x,d,sfx)=>{try{await dl.save({filename:fn(x,sfx),data:d});return true}catch(e){if(e?.code!=='declined')say("This view couldn't save the file");return false}};
const FF='font-family="Helvetica Neue,Arial,sans-serif"';
const longSvg=()=>{const p=8,W=Math.ceil(total()*p),H=S.lanes.length*LH;return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W+120} ${H+62}" width="${W+120}" height="${H+62}" ${FF}><rect width="100%" height="100%" fill="#fff"/>${S.lanes.map((l,i)=>txt(4,62+i*LH+20,l.name,'font-size="14" font-weight="700"')).join('')}<g transform="translate(110 0)">${ruler(p,PRN)}<g transform="translate(0 62)">${art(p,PRN)}</g></g></svg>`};
const part=(id,f)=>{const full=S;S={...full,lanes:full.lanes.filter(l=>l.id===id),ev:full.ev.filter(e=>e.type==='cue'||e.lane===id)};try{return f()}finally{S=full}};
const pages=only=>only?part(only,()=>sheets(true)):sheets(false);
const sheets=one=>{const PW=1800,PH=1273,M=60,LW=130,H=S.lanes.length*LH,sH=H+62,pg=[],two=(PH-130)/(sH*2+50),few=S.lanes.length<4,per=few?Math.floor((PH-130+62)/((sH+50)*1.250)):two>=.7?2:1,k=few?1.250:Math.min(1,per===2?two:(PH-130)/sH),SY=!few&&per===2?75:60,W=(PW-2*M)/k-LW,p=W/SY,T=total(),bw=e=>e.type==='pulse'?148+e.steps*13:e.type==='cell'?Math.max(e.notes.length*17+48,(e.text||'').length*6.800+16):e.type==='poem'?130:0,br=[0];
 while(br.at(-1)<T-.01){const a=br.at(-1);let z=Math.min(a+SY,T);if(z<T)for(let q=0;q<9;q++){const c=S.ev.filter(e=>bw(e)&&e.t>a+SY*.5&&e.t<z&&e.t+Math.min(e.d,bw(e)/p)>z).map(e=>e.t);if(!c.length)break;z=Math.min(...c)}br.push(z)}/* a system ends early rather than cut a notation box in half */
 const n=br.length-1;
 const R=ruler(p,PRN),A=art(p,PRN);
 let f=`<rect width="${PW}" height="${PH}" fill="#fff"/>`+txt(M,150,S.title,'font-size="64" font-weight="700"')+txt(M,200,(S.by?S.by+'   ':'')+(one?S.lanes[0].name+' part, ':'for open ensemble, ')+mm(total()),'font-size="26"');let y=280;
 f+=txt(M,y,'Parts','font-size="28" font-weight="700"');S.lanes.forEach(l=>{y+=38;f+=txt(M,y,l.name,'font-size="22" font-weight="700"')+txt(M+170,y,(l.who||'Open')+(l.players?` (${l.players})`:'')+(l.kind==='pitch'||l.kind==='keys'?`. ${l.clef[0].toUpperCase()+l.clef.slice(1)} clef, ${noteName(l.lo)} to ${noteName(l.hi)}`:''),'font-size="22"')});
 y=280;const X=960;f+=txt(X,y,'Sections','font-size="28" font-weight="700"');for(const q of secs()){y+=38;if(y>PH-330)break;f+=`<rect x="${X}" y="${y-18}" width="22" height="22" fill="${COL[q.s.col]}"/>`+txt(X+34,y,mm(q.t)+'  '+q.s.name,'font-size="22" font-weight="700"');if(q.s.note){y+=28;f+=txt(X+34,y,q.s.note.slice(0,70),'font-size="20"')}}
 f+=txt(M,PH-280,'Signs','font-size="28" font-weight="700"');[['Line','follow the shape; height is pitch within the part'],['Wedge','one held tone; thickness is loudness'],['Dots, dashes, crosses','short notes, brushed notes, noises; scatter them freely'],['Lines that part and join','groups drifting apart; a ring marks where they meet'],['Box with arrow','repeat the notes as instructed until the arrow ends'],['Black triangle','conductor cue']].forEach((q,i)=>f+=txt(M,PH-242+i*34,q[0],'font-size="20" font-weight="700"')+txt(M+250,PH-242+i*34,q[1],'font-size="20"'));
 if(one){let v=400;const wrap=(t,n)=>{const a=[''];for(const w of t.split(' '))(a.at(-1)+w).length>n?a.push(w):a[a.length-1]+=(a.at(-1)?' ':'')+w;return a};
  const L=S.ev.filter(e=>e.type==='pulse').sort((a,b)=>a.t-b.t);if(L.length)f+=txt(M,v,'Counting','font-size="28" font-weight="700"');for(const e of L){if(v>PH-380)break;v+=40;f+=txt(M,v,`${mm(e.t)}: ${e.steps}-quaver loop, ${e.bpm} bpm`,'font-size="22" font-weight="700"');for(const w of Phase.words(e))for(const q of wrap(w,74)){v+=27;f+=txt(M,v,q,'font-size="20"')}}}
 pg.push(f);
 for(let i=0;i<n;i+=per){let o=`<rect width="${PW}" height="${PH}" fill="#fff"/>`+txt(PW-M,PH-30,S.title+'   '+(pg.length+1),'font-size="16" text-anchor="end"')+`<g transform="translate(${M} 60) scale(${k})">`;
  for(let j=0;j<per&&i+j<n;j++){const x0=br[i+j]*p,w=br[i+j+1]*p-x0,oy=j*(sH+50);o+=`<g transform="translate(0 ${oy})">${S.lanes.map((l,q)=>txt(0,62+q*LH+24,l.name,'font-size="17" font-weight="700"')+(l.clef?gl(l.clef,4,62+q*LH+68,.026,PRN.ink):'')).join('')}<svg x="${LW}" y="0" width="${w}" height="${sH}" viewBox="${x0} 0 ${w} ${sH}">${R}<g transform="translate(0 62)">${A}</g></svg></g>`}
  pg.push(o+'</g>')}
 return pg.map(q=>`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}" ${FF} fill="#141216">${q}</svg>`)};
const lib=()=>window.jspdf?Promise.resolve():new Promise((a,b)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=a;s.onerror=b;document.head.append(s)});
const makePdf=async(note,only)=>{await lib();const d=new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a3',compress:true}),P=pages(only);for(let i=0;i<P.length;i++){note?.(i+1,P.length);const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(P[i]);await im.decode();const c=document.createElement('canvas');c.width=2700;c.height=1910;c.getContext('2d').drawImage(im,0,0,2700,1910);if(i)d.addPage();d.addImage(c.toDataURL('image/jpeg',.88),'JPEG',0,0,420,297)}return d.output('blob')};
const pdf=async()=>{const b=$('p-pdf'),w=$('p-which').value,L=lane(w);b.disabled=true;try{const d=await makePdf((i,n)=>b.textContent=`Page ${i} of ${n}`,w);await out('pdf',d,L?' '+L.name.replace(/[^\p{L}\p{N} _-]/gu,''):'')}catch{say("The PDF wouldn't build here. Try the SVG")}b.disabled=false;b.textContent='Make PDF'};

/* ---------- sound ---------- */
let ac,bus,wet,nodes=[],timer,t0=0,p0=0,endAt=0,queue=[],nz;const bufs={};
const idb=(m,f)=>new Promise((a,b)=>{const q=indexedDB.open('open-score-audio',1);q.onupgradeneeded=()=>q.result.createObjectStore('a');q.onerror=b;q.onsuccess=()=>{const r=f(q.result.transaction('a',m).objectStore('a'));r.onsuccess=()=>a(r.result);r.onerror=b}});
const ctx=()=>{if(ac)return ac;ac=new(window.AudioContext||window.webkitAudioContext)();const sr=ac.sampleRate,c=ac.createDynamicsCompressor();c.threshold.value=-20;c.ratio.value=5;bus=ac.createGain();bus.gain.value=.8;bus.connect(c);c.connect(ac.destination);
 const L=sr*3.200|0,ir=ac.createBuffer(2,L,sr);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*(1-i/L)**3}wet=ac.createConvolver();wet.buffer=ir;const g=ac.createGain();g.gain.value=.28;wet.connect(g);g.connect(bus);
 nz=ac.createBuffer(1,sr*2,sr);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return ac};
const hz=m=>440*2**((m-69)/12);
const keep=(n,g)=>{nodes.push(n);n.onended=()=>{nodes=nodes.filter(q=>q!==n);g?.disconnect()}};
const outTo=(g,pan)=>{if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(bus);p.connect(wet)}else{g.connect(bus);g.connect(wet)}};
const pluck=(w,m,d,v,L,pan,mark)=>{const g=ac.createGain(),sus=L.kind==='pitch';g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+(sus?.03:.004));g.gain.exponentialRampToValueAtTime(.0001,w+d);outTo(g,pan);let n;
 if(L.kind==='perc'||mark==='x'){n=ac.createBufferSource();n.buffer=nz;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=hz(m)*3;f.Q.value=6;n.connect(f);f.connect(g);g.gain.value=v;n.start(w,Math.random());n.stop(w+Math.min(d,.35))}
 else{n=ac.createOscillator();n.type=L.kind==='keys'?'triangle':L.lo<45?'sawtooth':'triangle';n.frequency.value=hz(m);const f=ac.createBiquadFilter();f.frequency.value=Math.min(5000,hz(m)*4);n.connect(f);f.connect(g);n.start(w);n.stop(w+d+.02)}keep(n,g)};
const long=(e,L,w,off)=>{const d=e.d-off,N=28,s=u=>secAt(e.t+u*e.d).s,at=u=>{let y=e.y;if(e.type==='line'){const P=e.pts;let i=P.findIndex(q=>q[0]>=u);if(i<1)i=1;const a=P[i-1],b=P[i]||a,k=clamp((u-a[0])/((b[0]-a[0])||1),0,1);y=a[1]+(b[1]-a[1])*k*k*(3-2*k)}const m=L.lo+(1-y)*(L.hi-L.lo);return e.type==='hold'||e.steps?snap(m,s(u)):m};
 const vol=u=>env(e.type==='line'?'swell':e.shape,u)*Math.min(1,u*e.d/.8+.01,(1-u)*e.d/.8+.001);
 for(let k=0;k<3;k++){const n=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter(),peak=L.kind==='tape'?.045:.07;n.type=L.kind==='tape'?'sine':'sawtooth';n.detune.value=(k-1)*9;f.frequency.value=Math.min(4200,hz(at(off/e.d))*(L.kind==='tape'?8:2.600));n.connect(f);f.connect(g);outTo(g,(k-1)*.5);
  const lag=k*.12;for(let i=0;i<=N;i++){const u=(off+d*i/N)/e.d,x=w+lag+d*i/N;const q=hz(at(u)),v=vol(clamp(u,0,1))*peak;if(!i){n.frequency.setValueAtTime(q,x);g.gain.setValueAtTime(0,x);g.gain.linearRampToValueAtTime(v,x+.05)}else{e.steps?n.frequency.setValueAtTime(q,x):n.frequency.linearRampToValueAtTime(q,x);g.gain.linearRampToValueAtTime(i===N?0:v,x)}}
  n.start(w+lag);n.stop(w+lag+d+.05);keep(n,g)}};
const tape=(e,w,off)=>{const b=bufs[e.id],n=ac.createBufferSource(),g=ac.createGain(),d=e.d-off,v=e.gain*(b?.9:.12);n.buffer=b||nz;n.loop=!b;g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+Math.min(d/3,b?.05:4));g.gain.setValueAtTime(v,w+d*.8);g.gain.linearRampToValueAtTime(0,w+d);if(b)n.connect(g);else{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;n.connect(f);f.connect(g)}outTo(g,0);if(b&&off>=b.duration)return;n.start(w,b?off:0);n.stop(w+d+.05);keep(n,g)};
const plan=(from,only)=>{const q=[];for(const e of only?[only]:S.ev){const L=lane(e.lane);if(!L||L.mute&&!only||e.t+e.d<=from)continue;const p=(t,f)=>{if(t>=from)q.push({t,f})};
  if(e.type==='line'||e.type==='hold'||e.type==='sample'){const o=Math.max(0,from-e.t);q.push({t:Math.max(from,e.t),f:w=>e.type==='sample'?tape(e,w,o):long(e,L,w,o)})}
  if(e.type==='cloud')for(const[u,v,z]of dots(e)){const t=e.t+u*e.d,m=snap(L.lo+(1-v)*(L.hi-L.lo),secAt(t).s);p(t,w=>pluck(w,m,e.mark==='dash'?.9:.18+z*.6,.05+z*.09,L,z*1.400-.7,e.mark))}
  if(e.type==='pulse')for(const n of Phase.notes(e)){const m=e.notes[n.n];p(e.t+n.t,w=>pluck(w,L.kind==='perc'?52+n.g*9+n.n*4:m,L.kind==='perc'?.2:.34,n.first?.13:.09,L,e.groups>1?(n.g/(e.groups-1)-.5)*1.500:0))}
  if(e.type==='cell'){for(let k=0;k<3;k++){const r=rng(S.seed+e.id+k);let t=e.t+r()*2,i=0;while(t<e.t+e.d){const m=e.notes[/^in order/i.test(e.text)?i++%e.notes.length:Math.floor(r()*e.notes.length)],d=(.5+r()*1.200)/e.speed;p(t,w=>pluck(w,m,d*1.200,.09,L,(k-1)*.6));t+=d*(r()<.2||/silence/i.test(e.text)&&r()<.5?3:1)}}}}
 return q.sort((a,b)=>a.t-b.t)};
const tick=()=>{const now=p0+ac.currentTime-t0;while(queue.length&&queue[0].t<now+.5){const q=queue.shift(),w=t0+q.t-p0;if(w>ac.currentTime-.4)q.f(Math.max(w,ac.currentTime+.01))}if(now>=endAt)stop()};
const start=async(from,only)=>{stop();const c=ctx();await c.resume();for(const e of S.ev)if(e.file&&!bufs[e.id])try{const b=await idb('readonly',s=>s.get(e.id));if(b)bufs[e.id]=await c.decodeAudioData(b.slice(0))}catch{}
 if(from>=total()-.5)from=0;pos=from;queue=plan(from,only);p0=from;t0=c.currentTime+.12;endAt=only?only.t+only.d+.4:total();playing=true;$('play').textContent='Stop';tick();if(playing){timer=setInterval(tick,120);requestAnimationFrame(frame)}};
const stop=()=>{clearInterval(timer);playing=false;queue=[];for(const n of nodes.slice())try{n.stop()}catch{}nodes=[];$('play').textContent='Play'};
const seek=t=>{t=clamp(t,0,total());if(playing)start(t);else{pos=t;moveHead()}};
const frame=()=>{if(!playing)return;pos=clamp(p0+ac.currentTime-t0,0,total());moveHead();const s=$('scroll'),x=pos*pps-s.scrollLeft,w=s.clientWidth-96;if(!drag&&(x>w*.9||x<0)&&total()*pps>w)s.scrollLeft=pos*pps-w*.1;requestAnimationFrame(frame)};
$('play').onclick=()=>playing?stop():start(pos);
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const m=e.metaKey||e.ctrlKey;
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}else if(m&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?swap(future,past):swap(past,future)}else if((e.key==='Delete'||e.key==='Backspace')&&sel?.k==='ev'){e.preventDefault();del()}else if(e.key==='Escape'){setTool('select');sel=null;draw();panel()}else if(m&&e.key.toLowerCase()==='d'&&$('dup')){e.preventDefault();$('dup').click()}});
setTool('select');fit();
let lw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==lw){lw=innerWidth;fit()}});
if(location.hostname==='localhost'||location.protocol==='file:')window.__t={get S(){return S},plan,pages,makePdf,sheet,check,act,gen,generate,example,load(j){S=j;fit()}};
}
