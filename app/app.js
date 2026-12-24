/* Open music sketchpad. No build step: edit and reload. */
{
const G=GLYPHS;
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),r1=v=>Math.round(v*10)/10,mm=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const uid=()=>Math.random().toString(36).slice(2,9);
const rng=str=>{let h=1779033703;for(const c of String(str))h=Math.imul(h^c.charCodeAt(0),3432918353),h=h<<13|h>>>19;return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return((h^=h>>>16)>>>0)/4294967296}};
const PC=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const COL=['#e8432b','#f2b21d','#2457d6','#0f8f86','#8c2f6b','#f08a6c','#5b6fe0','#c9d23a'],LIGHT=[0,1,0,0,0,1,0,1];
const LH=92;
const noteName=m=>PC[m%12]+(Math.floor(m/12)-1);
/* notes in turn: each is one pitch, or a list to play together, written C4+E4+G4 */
const arr=n=>Array.isArray(n)?n:[n],nn=n=>arr(n).map(noteName).join('+');

/* ---------- example piece ---------- */
const lanesDef=()=>[
 {id:'p1',name:'Part 1',who:'',kind:'pitch',clef:'treble',lo:67,hi:88},
 {id:'p2',name:'Part 2',who:'',kind:'pitch',clef:'treble',lo:57,hi:77},
 {id:'p3',name:'Part 3',who:'',kind:'pitch',clef:'bass',lo:45,hi:65},
 {id:'p4',name:'Part 4',who:'',kind:'pitch',clef:'bass',lo:36,hi:57},
 {id:'pe',name:'Percussion',who:'',kind:'perc',clef:'',lo:40,hi:90},
 {id:'ke',name:'Keyboard',who:'',kind:'keys',clef:'treble',lo:48,hi:86},
 {id:'vo',name:'Voice',who:'',kind:'voice',clef:'',lo:48,hi:72},
 {id:'el',name:'Electronics',who:'',kind:'tape',clef:'',lo:40,hi:80}];
/* Parts split into sub-parts share a grp, so they print together */
const grp=l=>l.grp||l.id;
const groups=()=>[...new Set(S.lanes.map(grp))].map(g=>{const ls=S.lanes.filter(l=>grp(l)===g);return{id:g,ls,name:ls.map(l=>l.name).join(', ')}});
const example=()=>{
 const S={v:Format.VERSION,title:'Example: ten minutes',by:'',seed:1,updated:0,lanes:lanesDef(),sections:[
  {id:'a',name:'Breath',d:100,pulse:[{at:0,bpm:null}],pcs:[2,4,9,11],col:0,note:'Hardly there. Enter one at a time.'},
  {id:'b',name:'Gathering',d:110,pulse:[{at:0,bpm:null}],pcs:[2,4,5,9,11],col:1,note:'Follow nobody.'},
  {id:'c',name:'Swarm',d:120,pulse:[{at:0,bpm:null}],pcs:[0,1,3,6,7,10],col:2,note:'Dense, quiet, quick.'},
  {id:'d',name:'Interlock',d:130,pulse:[{at:0,bpm:88}],pcs:[2,5,7,9,0],col:3,note:'Count your own loop. Drift apart, then meet.'},
  {id:'e',name:'Dispersal',d:140,pulse:[{at:0,bpm:88},{at:70,bpm:72}],pcs:[2,4,9],col:4,note:'Leave when your line is done.'}],ev:[]};
 const e=(type,lane,t,d,o)=>S.ev.push({id:uid(),type,lane,t,d,...o});
 e('cue','',0,0,{text:''});e('sample','el',0,70,{text:'Room tone',gain:.5});e('hold','p4',14,60,{y:.75,shape:'swell'});e('hold','p2',34,56,{y:.6,shape:'cresc'});
 e('poem','vo',48,20,{text:'Someone has left\na light on'});e('chord','p3',92,17,{notes:[50,57,59,64],text:'Pick one',shape:'swell'});e('chord','ke',330,14,{notes:[50,57,62,65,69],text:'',shape:'dim'});e('line','p1',62,46,{pts:[[0,.8],[.2,.62],[.4,.7],[.62,.36],[.8,.45],[1,.2]]});
 e('cue','',100,0,{text:''});e('cell','p2',106,48,{notes:[62,64,69,71,65],speed:1,text:'Any order'});e('cell','p1',124,56,{notes:[74,76,81,77],speed:1,text:'Any order, with silences'});e('line','p4',112,78,{pts:[[0,.9],[.25,.7],[.5,.76],[.75,.4],[1,.5]]});
 e('cloud','pe',130,70,{y0:.2,y1:.85,dens:1.200,mark:'dot'});e('poem','vo',176,24,{text:'and the river keeps\ncounting its stones'});e('hold','el',160,50,{y:.6,shape:'cresc'});
 e('cue','',210,0,{text:''});e('cloud','ke',212,100,{y0:.1,y1:.9,dens:3,mark:'dot'});e('cloud','p1',222,84,{y0:.1,y1:.6,dens:2.500,mark:'dash'});e('cloud','pe',240,76,{y0:.1,y1:.9,dens:4,mark:'x'});e('line','p2',236,70,{pts:[[0,.2],[.15,.7],[.3,.3],[.5,.85],[.7,.3],[.85,.6],[1,.1]]});e('cell','p4',250,60,{notes:[36,39,42,43],speed:2,text:'Fast, very quiet'});e('sample','el',300,34,{text:'River, reversed',gain:.7});
 e('cue','',330,0,{text:'All together'});const P=o=>({steps:8,on:[0,3,6],groups:2,mode:'shift',every:2,lens:[8,9,10,11],unfold:'none',...o});e('loop','p2',332,92.700,P({notes:[62,65,69],unfold:'build'}));e('loop','pe',345,98.200,P({on:[0,2,5],notes:[60],groups:3,mode:'length',lens:[8,9,12]}));e('loop','p1',372,82,P({notes:[74,79,81,77],on:[0,2,4,7],unfold:'arch',every:4}));e('hold','p4',332,68,{y:.55,shape:'swell'});e('hold','p4',406,52,{y:.8,shape:'dim'});e('poem','vo',442,14,{text:'Say it again,\nbut slower'});
 e('cue','',460,0,{text:''});e('line','p1',466,50,{pts:[[0,.3],[.3,.45],[.6,.2],[1,.05]]});e('cloud','ke',480,90,{y0:.1,y1:.5,dens:.5,mark:'dot'});e('hold','p4',470,54,{y:.8,shape:'dim'});e('loop','p2',468,49.100,P({notes:[64,62,69],groups:2,mode:'length',unfold:'thin'}));e('hold','p3',26,64,{y:.4,shape:'swell'});e('line','p3',118,66,{pts:[[0,.3],[.3,.6],[.55,.45],[.8,.75],[1,.6]]});e('cloud','p3',234,72,{y0:.2,y1:.8,dens:1.500,mark:'dash'});e('loop','p3',352,92.700,P({notes:[50,57,53],on:[0,4,6],unfold:'arch'}));e('cue','',530,0,{text:'In time'});for(const[l,abc]of[['p1','!pp!d6 e2 | f4 e2 d2 | e8 | d4 c4 | (A3 B c2 A2 | A8)'],['p2','!pp!A8 | A4 G2 F2 | G8 | F4 E4 | E8- | E8'],['p3','!pp!F,4 E,4 | D,4 C,4 | C,8 | D,4 A,,4 | C,8- | C,8'],['p4','!pp!D,,8 | D,,4 F,,4 | C,,8 | D,,4 A,,4 | A,,8- | A,,8']])e('staff',l,530,20,{abc,meter:'4/4',bars:6});e('poem','vo',556,26,{text:'Leave the light on'});e('sample','el',520,76,{text:'Room tone returns',gain:.4});
 const W={p1:['Flute, Oboe, Violin',6],p2:['Clarinet, Alto sax, Violin',5],p3:['Viola, Tenor sax, Horn',4],p4:['Cello, Bassoon, Bass clarinet',3],pe:['Skin, wood, metal: any',2],ke:['Piano',1],vo:['Speaker',1],el:['Laptop']};for(const l of S.lanes)[l.who,l.players]=W[l.id];
 return S};
const blank=()=>({v:Format.VERSION,title:'Untitled',by:'',seed:1,updated:0,lanes:lanesDef(),ev:[],sections:[{id:uid(),name:'Section A',d:120,pulse:[{at:0,bpm:null}],pcs:[0,2,3,5,7,9,10],col:0,note:''}]});

/* ---------- state ---------- */
let S,cur=null,atHome=true,sel=null,tool='select',pos=0,playing=false,past=[],future=[],drag=null;
S=blank();
const total=()=>S.sections.reduce((a,s)=>a+s.d,0);
/* What's on screen: lv is the level (whole, section or notes); focus is a part being worked on alone, or '' for all.
   P maps time to the drawing's own units, Z is how much the drawing is enlarged, PZ maps time to screen pixels. */
let lv='whole',focus='',P=null,PZ=null,Z=1,madeFor='';
const vis=()=>focus&&S.lanes.some(l=>grp(l)===focus)?S.lanes.filter(l=>grp(l)===focus):S.lanes,vi=id=>vis().findIndex(l=>l.id===id);
const plainly=f=>{const q=focus;focus='';try{return f()}finally{focus=q}};
const secs=()=>{let t=0;return S.sections.map((s,i)=>{const o={s,i,t,e:t+s.d};t+=s.d;return o})};
/* A part can start a section early or late: starts holds seconds either side of the section line, by part */
const staggered=()=>S.sections.some(q=>q.starts&&Object.values(q.starts).some(Boolean));
const laneSecs=id=>{const a=secs(),b=a.map(o=>o.t+(o.i&&o.s.starts?.[id]||0));for(let i=1;i<a.length;i++)b[i]=clamp(b[i],b[i-1]+1,a[i].e-1);return a.map((o,i)=>({...o,t:b[i],e:i<a.length-1?b[i+1]:o.e}))};
const secAt=(t,id)=>{const q=id&&staggered()?laneSecs(id):secs();return q.find(o=>t<o.e-1e-6)||q.at(-1)};
const secOf=e=>secAt(e.t,e.lane);
/* An open section lasts until the conductor moves on, so its length is a guess and the stopwatch starts again after it */
const anyOpen=()=>S.sections.some(q=>q.open),origin=t=>{let o=0;for(const q of secs())if(q.s.open&&q.e<=t+.01)o=q.e;return o};
const tm=(t,ref=t)=>mm(t-origin(ref)),long_=()=>(anyOpen()?'about ':'')+mm(total());
/* things that can keep going until the conductor moves on */
const GOES=['line','hold','cloud','cell','chord','loop','sample'];
const reaches=(e,k=.15)=>{const o=secOf(e);return!!o.s.open&&GOES.includes(e.type)&&e.t+e.d>=o.e-(o.e-o.t)*k};
const lane=id=>S.lanes.find(l=>l.id===id),li=id=>S.lanes.findIndex(l=>l.id===id);
const evs=id=>S.ev.find(e=>e.id===id);
let mark0=null;
const begin=()=>{mark0=JSON.stringify(S)};
const done=()=>{const n=JSON.stringify(S);if(mark0&&mark0!==n){past.push(mark0);if(past.length>200)past.shift();future=[];if(sel?.k==='ev'){const a=evs(sel.id),b=a?.gen&&JSON.parse(mark0).ev.find(e=>e.id===a.id);if(b&&JSON.stringify(a)!==JSON.stringify(b))delete a.gen}/* touched by hand, so 'Try another' leaves it alone */stamp()}mark0=null;draw()};
const act=f=>{begin();f();done()};
const stamp=()=>{S.updated=Date.now();if(cur){Lib.put({id:cur,kind:'piece',title:S.title,updated:S.updated,len:total(),json:JSON.stringify(S),...link()});Lib.keepHistory(cur,past,future)}};
const swap=(a,b)=>{if(!a.length)return;b.push(JSON.stringify(S));S=JSON.parse(a.pop());if(sel?.k==='ev'&&!evs(sel.id)||sel?.k==='sec'&&!S.sections.some(s=>s.id===sel.id))sel=null;stamp();draw();panel()};
let msgT;const say=t=>{$('msg').textContent=t;$('msg').hidden=false;clearTimeout(msgT);msgT=setTimeout(()=>$('msg').hidden=true,3500)};

/* ---------- library: every piece and saved version is one record, kept in this browser and synced when it can be ---------- */
const Lib=(()=>{const K='oms:',R=new Map,out=new Set;let col=null,ready=false,busy=false,timer;
 const ls=f=>{try{return f(localStorage)}catch{return null}};
 ls(s=>{for(let i=0;i<s.length;i++){const k=s.key(i);if(k.startsWith(K+'r:'))try{const q=JSON.parse(s.getItem(k));if(q?.id&&q.json)R.set(q.id,q)}catch{}}});
 const local=q=>{const v=JSON.stringify(q);if(ls(s=>{s.setItem(K+'r:'+q.id,v);return 1}))return;ls(s=>{for(const k of Object.keys(s))if(k.startsWith(K+'h:'))s.removeItem(k);s.setItem(K+'r:'+q.id,v)})};/* undo history gives way to pieces when space runs out */
 const send=async()=>{if(!col||!ready||busy||!out.size)return;busy=true;const id=[...out][0];out.delete(id);const q=R.get(id);let ok=true;try{if(q){const{synced,...d}=q;await col.doc(id).set(d);if(R.has(id)){R.get(id).synced=true;local(R.get(id))}}else await col.doc(id).delete()}catch(e){ok=false;out.add(id);if(e?.code==='quota_exceeded')say('Online storage is full. Your work is still saved in this browser')}busy=false;if(out.size)later(ok?50:8000)};
 const later=(ms=1200)=>{clearTimeout(timer);timer=setTimeout(send,ms)};
 window.claude?.use?.('db').then(db=>{if(!db)return;col=db.collection('pieces');col.onSnapshot(sn=>{if(sn.metadata?.fromCache)return;const seen=new Set;let ch=false;
   for(const d of sn.docs){const q=d.data(),l=R.get(d.id);seen.add(d.id);if(!q?.json||out.has(d.id)&&!l)continue;
    if(!l||q.updated>l.updated){const n={...q,id:d.id,synced:true};R.set(d.id,n);local(n);ch=true;if(d.id===cur&&!drag&&!mark0)incoming(q.json)}
    else if(l.updated>q.updated)out.add(d.id);else if(!l.synced){l.synced=true;local(l)}}
   for(const[id,l]of R)if(!seen.has(id)){if(l.synced&&id!==cur){R.delete(id);ls(s=>s.removeItem(K+'r:'+id));ch=true}else out.add(id)}
   ready=true;later(50);if(ch&&atHome)list()},()=>{})}).catch(()=>{});
 return{get:id=>R.get(id),all:kind=>[...R.values()].filter(q=>q.kind===kind).sort((a,b)=>b.updated-a.updated),
  put(q){q.synced=R.get(q.id)?.synced;R.set(q.id,q);local(q);out.add(q.id);later()},
  del(id){for(const q of[...R.values()])if(q.id===id||q.of===id){R.delete(q.id);ls(s=>{s.removeItem(K+'r:'+q.id);s.removeItem(K+'h:'+q.id)});out.add(q.id)}later(50)},
  keepHistory(id,p,f){let n=40;const save=()=>ls(s=>{let v=JSON.stringify([p.slice(-n),f.slice(-10)]);while(v.length>6e5&&n>4){n=n>>1;v=JSON.stringify([p.slice(-n),[]])}s.setItem(K+'h:'+id,v);return 1});clearTimeout(this.ht);this.ht=setTimeout(save,400)},
  history:id=>ls(s=>JSON.parse(s.getItem(K+'h:'+id)))||[[],[]],
  pref:(k,v)=>ls(s=>v===undefined?s.getItem(K+k):v===null?s.removeItem(K+k):s.setItem(K+k,v))}})();
/* where a piece lives in the repo, and which versions of it this copy has seen */
const link=()=>{const q=Lib.get(cur);return q?.repo?{repo:q.repo,seen:q.seen||[]}:{}};
const setLink=(repo,h)=>{const q=Lib.get(cur);Lib.put({...q,repo,seen:[...(q.repo===repo&&q.seen||[]),h].slice(-12)})};
const incoming=j=>{try{const n=Upgrade.run(JSON.parse(j));if(Format.problems(n).length)return;past.push(JSON.stringify(S));future=[];S=n;if(sel?.k==='ev'&&!evs(sel.id))sel=null;draw();if(!$('side').contains(document.activeElement))panel()}catch{}};
let dl=window.claude?null:{save:({filename,data})=>{const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data]));a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),9000)}};window.claude?.use?.('downloads').then(d=>{dl=d;if(sel?.k==='piece')panel()}).catch(()=>{});

/* ---------- drawing (screen and print share this) ---------- */
const SCR={ink:'var(--ink)',mute:'var(--mute)',line:'var(--line)',staff:'var(--staff)',bg:'var(--bg)',hot:'var(--hot)',tint:.07};
const PRN={ink:'#141216',mute:'#645e66',line:'#cfcad0',staff:'#8b848d',bg:'#fff',hot:'#d3301b',tint:.06};
/* a Bravura symbol. k is staff space / 250. glC centres it on x. */
const gl=(n,x,y,k,f)=>`<path d="${G[n].d}" transform="translate(${r1(x)} ${r1(y)}) scale(${k})" fill="${f}"/>`;
const glC=(n,x,y,g,f)=>gl(n,x-(G[n].box[0]+G[n].box[2])/2*g,y,g/250,f);
const ACCN={1:'sharp','-1':'flat',0:'natural',2:'dsharp','-2':'dflat'},HW=G.black.box[2]/2,EM=MEASURE;/* HW: half a notehead */
/* an accidental, its right edge clear of a notehead centred on x */
const acc=(a,x,y,g,f)=>gl(ACCN[a],x-(HW+.25+G[ACCN[a]].box[2])*g,y,g/250,f);
const head=(n,x,y,g,f)=>glC(n>=96?'whole':n>=48?'half':'black',x,y,g,f);
const stemX=(x,up,g)=>x+(up?1:-1)*(HW-EM.stemThickness/2)*g;
const leger=(x,q,bot,g,C)=>{let o='';const w=(HW+EM.legerLineExtension)*g;for(let v=-2;v>=q;v-=2)o+=`M${r1(x-w)} ${r1(bot-v*g/2)}h${r1(2*w)}`;for(let v=10;v<=q;v+=2)o+=`M${r1(x-w)} ${r1(bot-v*g/2)}h${r1(2*w)}`;return o?`<path d="${o}" stroke="${C.staff}" stroke-width="${r1(EM.legerLineThickness*g)}"/>`:''};
/* one note or several on a stem: seconds sit side by side, accidentals step left */
const stack=(ms,x,bot,g,base,C,k,len=24)=>{let o='',side=0,last=-99,ax=0,la=-99;for(const m of[...arr(ms)].sort((a,b)=>stepOf(a)-stepOf(b))){const q=stepOf(m)-BOT[base],y=bot-q*g/2,X=x+(side=q-last<2&&!side?1:0)*HW*1.850*g;last=q;o+=leger(X,q,bot,g,C);if(accOf(m)){ax=q-la<6?ax+1:0;la=q;o+=acc(accOf(m),x-ax*g*1.150,y,g*.9,k)}o+=head(len,X,y,g,k)}return o};
/* a tie or slur: thin at the ends, thicker in the middle */
const bow=(x1,y1,x2,y2,h,g,f)=>{const m=(x1+x2)/2,y=(y1+y2)/2,t=EM.slurMidpointThickness*g*.7,s=Math.sign(h);return`<path d="M${r1(x1)} ${r1(y1)}Q${r1(m)} ${r1(y+h+s*t)} ${r1(x2)} ${r1(y2)}Q${r1(m)} ${r1(y+h-s*t)} ${r1(x1)} ${r1(y1)}Z" fill="${f}" stroke="${f}" stroke-width="${r1(EM.slurEndpointThickness*g)}" stroke-linejoin="round"/>`};
const BOT={treble:30,alto:24,bass:18};
/* view: the transposition being drawn, or null for concert pitch. Playback never uses it. */
let view=null;
const spell=m=>{const q=typeof m==='number'?Notation.plain(m):m;return view?Notation.shift(q,view.dm,view.ds):q};
const stepOf=m=>spell(m).st,accOf=m=>spell(m).ac;
const clefFor=(L,ns)=>view?view.clef:L.kind==='keys'&&ns&&Math.min(...ns.flat())<50?'bass':L.clef;
/* ---------- time: one pulse for the whole score, or none ---------- */
let spK='',spV=[];
const spans=()=>{const k=S.sections.map(q=>q.id+q.d+q.pulse.map(p=>p.at+'/'+p.bpm)).join('|');if(k!==spK){spK=k;spV=Tempo.spans(S.sections)}return spV};
const pulseAt=t=>Tempo.at(spans(),t);
const mt=e=>Notation.meter(e.meter)||Notation.meter('4/4');/* the time signature its text is written in */
/* Notes that start where there's no pulse are in free time: spread over the length they're given, with no measures. e.fix is the note editor's own steady spacing. */
const isFree=e=>e.fix?!!e.free:!pulseAt(e.t);
const lm=e=>{const M=mt(e);if(!isFree(e))return M;const n=e.fill||e.bars||1;return{...M,free:true,bar:M.bar*n,beats:Array.from({length:n},()=>M.beats).flat()}};
const barsIn=e=>isFree(e)?1:e.fill||e.bars;
/* seconds from the start of a staff to a given tick */
const ticks=e=>{if(e.fix)return q=>q*e.fix;if(isFree(e)){const k=e.d/(mt(e).bar*(e.fill||e.bars));return q=>q*k}const sp=spans();return q=>Tempo.after(sp,e.t,q/24)-e.t};
/* a loop at a steady speed for Phase to work on, and the way from there to seconds in the score and back */
const steady=e=>{const sp=spans(),b=Tempo.lead(sp,e.t),k=60/b;return{z:{...e,bpm:b,d:Tempo.quarters(sp,e.t,e.t+e.d)*k},real:t=>Tempo.after(sp,e.t,t/k)-e.t,nom:t=>Tempo.quarters(sp,e.t,e.t+t)*k}};
const meets=(e,limit=e.d)=>{const q=steady(e);return Phase.meetings(q.z,q.nom(limit)).map(q.real)};
const cache=new Map,score=e=>{const k=e.meter+'|'+e.abc;if(!cache.has(k)){if(cache.size>300)cache.clear();const n=Notation.parse(e.abc,mt(e).bar);cache.set(k,{n,l:Notation.layout(n,mt(e))})}return cache.get(k)};
const fixStaff=e=>{const M=mt(e),t=score(e).n.reduce((a,n)=>a+n.len,0),was=e.fill;e.bars=Math.max(1,e.bars||1);e.fill=Math.max(e.bars,Math.ceil(t/M.bar-1e-6));
 if(isFree(e)){if(was&&was!==e.fill)e.d=r1(e.d*e.fill/was);e.d=clamp(e.d||4,1,Math.max(1,total()-e.t))}else{e.t=Tempo.snap(spans(),e.t);e.d=Math.round(ticks(e)(e.fill*M.bar)*100)/100}return e};
/* loops and staves start on a beat, so that the conductor can bring them in */
const settle=e=>{if(e.go){const o=secOf(e);if(o.s.open&&GOES.includes(e.type)){if(e.type==='loop')e.t=Tempo.snap(spans(),e.t);e.d=Math.max(1,Math.round((o.e-e.t)*100)/100);return e}delete e.go}if(e.type==='staff')fixStaff(e);else if(e.type==='loop'){e.t=Tempo.snap(spans(),e.t);e.d=Math.max(1,Math.min(e.d,Math.round((total()-e.t)*100)/100))}return e};
/* how many lines a part's staves have, and 0 for five lines or the number of lines where pitch is rough */
const linesOf=L=>L.lines||(L.clef?5:1),rough=(e,L=lane(e.lane))=>{const n=e.lines||linesOf(L);return n===5?(L.clef?0:1):n};
const LINE={2:['Low','High'],3:['Low','Middle','High']},HIT={1:[62],2:[50,74],3:[50,62,74]},hitLevel=(m,n)=>n===1?0:n===2?+(m>=62):m<56?0:m<68?1:2;
const LINES5=[5,'Five lines: exact pitch'],LINESR=[[3,'Three lines: high, middle, low'],[2,'Two lines: high, low'],[1,'One line: rhythm only']];
/* rewrite a staff's notes when it changes between exact and rough pitch */
const reline=(e,L,to)=>{const was=rough(e,L),M=mt(e).bar,n=Notation.parse(e.abc,M),now=to===5?0:to;if(now===was||!n.some(q=>q.p.length))return;const sec=secOf(e).s;let o;
 if(now&&!was)o=Notation.roughen(n,now);else if(now)o=n.map(q=>({...q,p:q.p.map(z=>({st:Notation.LINES[now][was>1?Math.round(Notation.level(z.st,was)/(was-1)*(now-1)):now-1>>1],ac:0}))}));
 else o=n.map(q=>({...q,p:q.p.map(z=>Notation.plain(snap(L.lo+(L.hi-L.lo)*(was>1?.17+.66*Notation.level(z.st,was)/(was-1):.5),sec)))}));e.abc=Notation.write(o,M)};
const GS=6.500;/* staff space, in drawing units */
/* a staff's bars as laid out for the current reading, unfinished bars filled with rests */
const barCache=new Map,barsOf=(e,n=e.fill||e.bars)=>{const fr=isFree(e),R=rough(e),k=[e.meter,e.abc,n,fr?1:0,R,e.heads||'',view?view.dm+'/'+view.ds:''].join('|');if(!barCache.has(k)){if(barCache.size>400)barCache.clear();const M=lm({...e,fill:n}),N=fr?1:n,src=score(e).n,q=R?Notation.rough(src,R):view?Notation.transpose(src,view.dm,view.ds):src,l=Notation.layout(fr?q:Notation.fill(q,M,N),M),o=Array.from({length:N},()=>[]);for(const q of l)if(e.heads)q.x=true;for(const q of l)o[Math.min(N-1,Math.floor(q.t/M.bar+1e-6))].push(q);barCache.set(k,o)}return barCache.get(k)};
/* one bar's notes with times counted from its barline, keeping beam groups intact */
const local=(b,t0)=>{const c=b.map(n=>({...n,t:n.t-t0}));b.forEach((n,i)=>{if(n.beam)c[i].beam=n.beam.map(q=>c[b.indexOf(q)]).filter(Boolean)});return c};
const resting=b=>b.every(n=>!n.p.length)&&(b.length===1||b.every(n=>n.auto));
const boxNeed=(e,L)=>e.type==='chord'?(L?.clef?110:40):e.type==='loop'?(L?.clef?44:14)+e.steps*14+90:e.type==='cell'?Math.max(e.notes.length*17+48,L?.clef?(e.text||'').length*6.800+16:0)+28:e.type==='poem'?clamp(Math.max(...String(e.text).split('\n').map(q=>q.length))*7.300+18,60,300):0;
/* The time map: written notes get the room the engraver asks for, across all staves at once, and everything else follows */
const makeMap=(perSec,lanes,evL=S.ev,T=total(),g=GS,read=null)=>{if(!Engrave.on)return TimeMap.line(T,perSec);const rods=[],cov=[],bars=new Map,pads=new Map,key=t=>Math.round(t*100),was=view;
 try{for(const e of evL){const L=lanes.find(l=>l.id===e.lane);if(!L)continue;if(e.type!=='staff'){const w=boxNeed(e,L);if(w&&g===GS)rods.push({a:e.t,b:Math.min(T,e.t+e.d),w});continue}
   if(read)view=read(L);const M=lm(e),f=ticks(e);cov.push([e.t,e.t+e.d]);barsOf(e).forEach((b,i)=>{const t0=i*M.bar,t=e.t+f(t0),k=key(t)+'|'+e.meter+(M.free?'|'+e.id:'');if(!bars.has(k))bars.set(k,{t,z:e.t+f(t0+M.bar),at:q=>e.t+f(t0+q),st:[]});if(!i&&rough(e,L)>1&&!e.fix)bars.get(k).names=true;if(!resting(b))bars.get(k).st.push({items:local(b,i*M.bar),clef:rough(e,L)?'treble':clefFor(L),one:rough(e,L)})})}}finally{view=was}
 const rooms=[...bars.values()].map(b=>({...b,r:(q=>b.names?{...q,before:q.before+6.500}:q)(Engrave.room(b.st))}));for(const b of rooms)pads.set(key(b.t),Math.max(pads.get(key(b.t))||0,b.r.before*g));
 for(const b of rooms){const on=b.r.at.map(b.at);b.r.gap.forEach((w,i)=>rods.push({a:on[i],b:on[i+1],w:w*g}));if(b.names&&b.t>.05)rods.push({a:Math.max(0,b.t-1),b:b.t,w:(b.r.before+1)*g});rods.push({a:on.at(-1),b:Math.min(T,b.z),w:b.r.after*g+(pads.get(key(b.z))||g*1.200)});if(on[0]>b.t+.005)rods.push({a:b.t,b:on[0],w:g*1.500})}
 return TimeMap.stretch(T,perSec,rods,cov,[...pads].map(([k,w])=>[k/100,w]))};
const env=(sh,u)=>sh==='cresc'?.12+.88*u:sh==='dim'?1-.9*u:sh==='swell'?.12+.88*Math.sin(Math.PI*u):1;
const lines=(t,w)=>{const o=[];for(const p of String(t||'').split('\n')){let c='';for(const k of p.split(' ')){if(c&&(c+' '+k).length*7.300>w){o.push(c);c=k}else c=c?c+' '+k:k}o.push(c)}return o};
const txt=(x,y,s,o='')=>`<text x="${r1(x)}" y="${r1(y)}" ${o}>${esc(s)}</text>`;
const box=(e,p)=>{const y=vi(e.lane)*LH;if(e.type==='cue')return{x:p.edge(e.t)-14,y:0,w:28,h:vis().length*LH};const st=e.type==='staff'&&!p.linear,x=st?p.edge(e.t):p.x(e.t),w=Math.max((st?p.edge(e.t+e.d):p.x(e.t+e.d))-x,14);
 if(e.type==='line'){const ys=e.pts.map(q=>q[1]);return{x,y:y+Math.min(...ys)*LH-14,w,h:(Math.max(...ys)-Math.min(...ys))*LH+28}}
 if(e.type==='hold')return{x,y:y+e.y*LH-16,w,h:32};
 if(e.type==='cloud')return{x,y:y+e.y0*LH-3,w,h:Math.max(24,(e.y1-e.y0)*LH+6)};
 return{x,y:y+7,w,h:LH-14}};
const dots=e=>{const r=rng(S.seed+e.id),n=clamp(Math.round(e.dens*e.d),1,900),o=[];for(let i=0;i<n;i++)o.push([(i+r())/n,e.y0+r()*(e.y1-e.y0),r()]);return o};
/* height of a drawn line at u, 0 to 1 along it. Playback uses the same curve. */
const lineAt=(pts,u)=>{let i=pts.findIndex(q=>q[0]>=u);if(i<1)i=1;const a=pts[i-1],b=pts[i]||a,k=clamp((u-a[0])/((b[0]-a[0])||1),0,1);return a[1]+(b[1]-a[1])*k*k*(3-2*k)};
const glyph=(e,p,C,cueNo)=>{const b=box(e,p),y0=vi(e.lane)*LH,L=lane(e.lane),px=u=>p.x(e.t+u*e.d),on=sel?.k==='ev'&&sel.id===e.id&&C===SCR,k=on?C.hot:C.ink;let o='';
 const clipT=(x,y,w,h,ls,at)=>w<26?'':ls.slice(0,Math.floor(h/17)).map((s,i)=>txt(x,y+i*17,s.length*7.300>w?s.slice(0,Math.max(1,Math.floor(w/7.300)-1))+'…':s,`font-size="14" fill="${k}" ${at||''}`)).join('');
 if(e.type==='line'){const N=clamp(Math.ceil(b.w/5),12,1500);let d='';for(let i=0;i<=N;i++)d+=(i?'L':'M')+r1(px(i/N))+' '+r1(y0+lineAt(e.pts,i/N)*LH);o=`<path d="${d}" fill="none" stroke="${k}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`}
 if(e.type==='hold'){const y=y0+e.y*LH,N=clamp(Math.ceil(b.w/30),24,300);let a='',c='';for(let i=0;i<=N;i++){const h=1.500+5.500*env(e.shape,i/N),x=r1(px(i/N));a+=`${i?'L':'M'}${x} ${r1(y-h)}`;c=`L${x} ${r1(y+h)}`+c}o=`<path d="${a}${c}Z" fill="${k}"/>`}
 if(e.type==='cloud'){const s=Math.min(1,.55+p.base*.16);let d='';for(const[u,v,z]of dots(e)){const x=r1(px(u)),y=r1(y0+v*LH),q=r1((1.800+z*2)*s);d+=e.mark==='x'?`M${r1(x-q)} ${r1(y-q)}l${2*q} ${2*q}m0 ${-2*q}l${-2*q} ${2*q}`:e.mark==='dash'?`M${x} ${y}h${r1(q*2.500)}`:`M${r1(x-q)} ${y}a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0 ${-2*q} 0`}
  o=`<path d="${d}" ${e.mark==='dot'?`fill="${k}"`:`fill="none" stroke="${k}" stroke-width="1.800"`}/>`}
 if(e.type==='cell'){const n=e.notes,need=Math.max(n.length*17+48,L.clef?(e.text||'').length*6.800+16:0),w=Math.min(b.w,need),mid=b.y+b.h/2;
  o=`<path d="M${r1(b.x+w)} ${mid}H${r1(b.x+b.w-3)}" stroke="${k}" stroke-width="2.500"/><path d="M${r1(b.x+b.w)} ${mid}l-9 -5v10z" fill="${k}"/><rect x="${r1(b.x)}" y="${b.y}" width="${r1(w)}" height="${b.h}" fill="${C.bg}" stroke="${k}" stroke-width="2"/>`;
  if(L.clef&&w>=need-1){const g=6.500,bot=b.y+(e.text?45:52)-(Math.min(...n.flat().map(stepOf))-BOT[clefFor(L,n)]<-2?9:0),x2=b.x+w-5;for(let i=0;i<5;i++)o+=`<path d="M${r1(b.x+5)} ${bot-i*g}H${r1(x2)}" stroke="${C.staff}"/>`;
   const base=clefFor(L,n);o+=gl(base,b.x+6,bot,g/250,k);
   n.forEach((m,i)=>o+=stack(m,b.x+44+i*17,bot,g,base,C,k));
   if(e.text)o+=txt(b.x+7,b.y+b.h-6,e.text.length*6.800>w-10?e.text.slice(0,Math.floor((w-10)/6.800)-1)+'…':e.text,`font-size="13" fill="${k}"`)}
  else if(w>20)n.slice(0,Math.floor((w-8)/9)).forEach((q,i)=>{for(const m of arr(q))o+=`<circle cx="${r1(b.x+9+i*9)}" cy="${r1(b.y+b.h-10-(m-L.lo)/(L.hi-L.lo||1)*(b.h-20))}" r="3" fill="${k}"/>`})}
 if(e.type==='loop')o=loopArt(e,p,C,b,L,k);
 if(e.type==='chord'){const n=e.notes,mid=b.y+b.h/2,wide=80,big=L.clef&&b.w>=wide+18,x0=big?b.x+wide:b.x;
  if(big){const base=clefFor(L,n),lo=Math.min(...n.map(stepOf))-BOT[base],bot=b.y+(lo<-2?46:Math.max(...n.map(stepOf))-BOT[base]>9?62:54);for(let i=0;i<5;i++)o+=`<path d="M${r1(b.x)} ${bot-i*GS}h${wide-6}" stroke="${C.staff}"/>`;o+=gl(base,b.x+2,bot,GS/250,k)+stack(n,b.x+54,bot,GS,base,C,k,96)}
  else{let d='';for(const m of n){const y=r1(b.y+b.h-12-clamp((m-L.lo)/(L.hi-L.lo||1),0,1)*(b.h-24));d+=`M${r1(b.x)} ${y}H${r1(b.x+b.w)}`}o+=`<path d="${d}" stroke="${k}" stroke-width="2.500"/>`}
  if(big){const u0=clamp((p.t(x0)-e.t)/e.d,0,.95),N=60;let a='',c='';for(let i=0;i<=N;i++){const u=u0+(1-u0)*i/N,h=1+4.500*env(e.shape,u),x=r1(px(u));a+=`${i?'L':'M'}${x} ${r1(mid-h)}`;c=`L${x} ${r1(mid+h)}`+c}o+=`<path d="${a}${c}Z" fill="${k}"/>`}
  if(e.text&&(big||!L.clef))o+=clipT(x0+4,b.y+20,b.w-(x0-b.x)-6,17,[e.text],'font-weight="700"')}
 if(e.type==='staff')o=staffArt(e,p,C,0,y0+66,L,k);
 if(e.type==='poem')o=`<path d="M${r1(b.x)} ${b.y}v${b.h}" stroke="${k}" stroke-width="3"/><path d="M${r1(b.x)} ${b.y+b.h}h${r1(b.w)}" stroke="${k}"/>`+clipT(b.x+8,b.y+16,Math.max(b.w-10,p.base>3?90:0),b.h-8,lines(e.text,Math.max(b.w-10,90)));
 if(e.type==='note')o=clipT(b.x+4,b.y+16,Math.max(b.w,p.base>3?90:0),b.h,lines(e.text||'Note',Math.max(b.w,90)),'font-style="italic"');
 if(e.type==='sample'){const r=rng(e.id),m=b.y+b.h/2+8;let d='';for(let x=2;x<b.w-1;x+=3){const h=(.2+.8*r())*(b.h/2-12)*Math.sin(Math.PI*clamp(x/b.w,.04,.96));d+=`M${r1(b.x+x)} ${r1(m-h)}V${r1(m+h)}`}
  o=`<rect x="${r1(b.x)}" y="${b.y}" width="${r1(b.w)}" height="${b.h}" fill="none" stroke="${k}" stroke-width="1.500" ${e.file?'':'stroke-dasharray="5 4"'}/><path d="${d}" stroke="${k}" stroke-width="1.500" opacity=".55"/>`+clipT(b.x+6,b.y+16,b.w-10,18,[e.text||'Sample'])}
 if(e.go&&e.type!=='cell'&&e.type!=='sample'){const x=Math.min(b.x+b.w,p.edge(e.t+e.d))-2,y=e.type==='hold'?y0+e.y*LH:e.type==='line'?y0+lineAt(e.pts,1)*LH:b.y+b.h/2;const big=e.type==='chord'||e.type==='hold';o+=`${e.type==='cloud'?`<path d="M${r1(x-34)} ${r1(y)}H${r1(x-8)}" stroke="${k}" stroke-width="2.500"/>`:''}<path d="M${r1(x)} ${r1(y)}l${big?'-18 -13v26z':'-14 -8v16z'}" fill="${k}"/>`}
 if(e.type==='cue'){const x=p.edge(e.t);o=`<path d="M${r1(x)} 16V${b.h}" stroke="${k}" stroke-width="1.500" stroke-dasharray="2 5"/><path d="M${r1(x-9)} 2h18l-9 15z" fill="${k}"/>`+(p.base>2.200||C===PRN?txt(x+13,14,cueNo+(e.text?'  '+e.text:''),`font-size="14" font-weight="700" fill="${k}" stroke="${C.bg}" stroke-width="4" paint-order="stroke"`):'')}
 return o};
/* Metred notation. bot is the y of the bottom line, x0 is added to every position. Without room for notes it draws only their contour. */
const staffArt=(e,p,C,x0,bot,L,k,opt={})=>{const g=opt.g||GS,n0=opt.fill||e.fill||e.bars,M=lm({...e,fill:n0}),f=ticks(e),one=rough(e,L),clef=one?'treble':opt.clef||clefFor(L),n=M.free?1:n0,X=q=>x0+p.x(e.t+f(q)),E=q=>x0+p.edge(e.t+f(q)),xs=E(0),xe=E(n*M.bar),top=bot-4*g,mid=bot-2*g;let o='';
 if(one){Notation.LINES[one].forEach((st,i)=>{const y=r1(bot-(st-30)*g/2);o+=`<path d="M${r1(xs)} ${y}H${r1(xe)}" stroke="${C.staff}" stroke-width="${one>1?1.200:1}"/>`;if(one>1&&(opt.bare||!p.linear&&Engrave.on))o+=txt(opt.bare?xs-5:xs+4,y+4,LINE[one][i],`font-size="11" text-anchor="${opt.bare?'end':'start'}" fill="${C.mute}" stroke="${C.bg}" stroke-width="3" paint-order="stroke"`)})}else{let d='';for(let i=0;i<5;i++)d+=`M${r1(xs)} ${r1(bot-i*g)}H${r1(xe)}`;o+=`<path d="${d}" stroke="${C.staff}" stroke-width="${r1(Math.max(.7,EM.staffLineThickness*g))}"/>`}
 const cap=y=>!opt.bare&&xe-xs>70?txt(xs+3+(y-bot<-46&&!vi(e.lane)&&S.ev.some(q=>q.type==='cue'&&Math.abs(q.t-e.t)<1.500)?26:0),y,M.free?'Free time':e.meter,`font-size="13" font-weight="700" fill="${k}" stroke="${C.bg}" stroke-width="3" paint-order="stroke"`):'';
 let bl='';for(let i=0;i<=n;i++)if(!i||i===n||(xe-xs)/n>7)bl+=`<path d="M${r1(E(i*M.bar))} ${top}V${bot}" stroke="${k}" stroke-width="${i===n?2:1}"/>`;o+=bl;
 if(p.linear||!Engrave.on){let d='';for(const b of barsOf(e,n0))for(const q of b)for(const z of q.p)d+=`M${r1(X(q.t))} ${r1(bot-(z.st-BOT[clef])*g/2)}H${r1(Math.max(X(q.t)+1.500,X(q.t+q.len)-.5))}`;return o+`<path d="${d}" stroke="${k}" stroke-width="2.500"/>`+cap(top-g*1.300)}
 const all=[];let head=top;barsOf(e,n0).forEach((b,i)=>{const t0=i*M.bar,bx=E(t0);if(resting(b)){o+=glC('rest1',(bx+E(t0+M.bar))/2,one?mid-g:bot-3*g,g,b[0]?.auto&&n>1&&score(e).n.length?C.mute:k);return}
  const q=Engrave.bar(local(b,t0),b.map(z=>(X(z.t)-bx)/g),clef,one,opt.sel??-1,C.hot);o+=`<g transform="translate(${r1(bx)} ${r1(bot)}) scale(${g/Engrave.SPACE})" fill="${k}">${q.svg.replaceAll('§',k)}</g>`;b.forEach((z,j)=>all.push({...z,...q.info[j],x:X(z.t)}));if(!i&&b.length)head=Math.min(head,...q.info.map((z,j)=>bot+z.top*g-(b.some(w=>w.trip)?g*2.300:0)-(b[j].text?15:0)))});
 const slur=[],hp=Notation.hairpins(all),base=all.map(z=>Math.min(Math.max(bot,bot+z.low*g)+g*2.200,bot+g*(opt.bare?6:3.400)));for(const[a,b]of hp){const to=all[b+1]?.dyn?b+1:b,y=Math.max(...base.slice(a,to+1));for(let i=a;i<=to;i++)base[i]=y}
 for(const[a,b,w]of hp){const A=all[a],B=all[b],y=base[a]-g*.550,x1=A.x+(A.dyn?(G[A.dyn].box[2]-.2)*g:-g*.400),x2=b>a&&B.dyn?B.x-g*1.100:Math.max(X(B.t+B.len)-g*1.500,x1+g*1.500),h=g*.620,[l,q]=w==='<'?[0,h]:[h,0];if(x2>x1+4)o+=`<path d="M${r1(x1)} ${r1(y-l)}L${r1(x2)} ${r1(y-q)}M${r1(x1)} ${r1(y+l)}L${r1(x2)} ${r1(y+q)}" stroke="${k}" stroke-width="${r1(g*.17)}" fill="none"/>`}
 all.forEach((z,i)=>{if(!z.p.length&&!z.text)return;const nx=all[i+1],dy=z.up?1:-1;
  if(z.tieTo&&nx)z.ys.forEach(y=>{const Y=bot+y*g+dy*g*.55;o+=bow(z.x+g*.75,Y,nx.x-g*.75,Y,dy*g*.9,g,k)});
  if(z.text)o+=txt(z.x-g*.7,Math.min(top,bot+z.top*g)-g*.8-(z.trip?g*2.300:0),z.text,`font-size="13" font-style="italic" fill="${k}" stroke="${C.bg}" stroke-width="3" paint-order="stroke"`);
  if(z.dyn)o+=gl(z.dyn,z.x-g*.6,base[i],g/250,k);
  for(let q=0;q<(z.s0||0);q++)slur.push(i);for(let q=0;q<(z.s1||0);q++){const a=slur.pop();if(a!==undefined&&a<i){const y=bot+Math.min(...all.slice(a,i+1).map(w=>w.top))*g-g*.5;o+=bow(all[a].x,y,z.x,y,-g*1.500,g,k)}}});
 return o+cap(Math.min(top,head)-g*(head<top?1:1.300))};
/* A loop: the written pattern in a box, then one line per group. Lines join when the groups are in sync and part as they drift. */
const loopArt=(e,p,C,b,L,k)=>{const{z,real,nom}=steady(e),st=Phase.stepSec(z),mid=b.y+b.h/2,cw=14,need=(L.clef?44:14)+e.steps*cw+8,box=b.w>=need+90;let o='',bx=0;
 const Y=(g,t)=>mid+(g-(e.groups-1)/2)*(4+Phase.offset(z,g,t)*(e.groups>2?26:58))+(g?0:(e.groups-1)*Phase.offset(z,1,t)*-6);
 if(box){bx=need;const g=6,bot=b.y+52,base=L.clef&&clefFor(L,e.notes),x0=b.x+(L.clef?44:16);o+=`<rect x="${r1(b.x)}" y="${b.y}" width="${need}" height="${b.h}" fill="${C.bg}" stroke="${k}" stroke-width="2"/>`;
  if(L.clef){for(let i=0;i<5;i++)o+=`<path d="M${r1(b.x+5)} ${bot-i*g}H${r1(b.x+need-5)}" stroke="${C.staff}"/>`;o+=gl(base,b.x+6,bot,g/250,k)}else for(const m of HIT[linesOf(L)])o+=`<path d="M${r1(b.x+5)} ${bot-12+((linesOf(L)-1)/2-hitLevel(m,linesOf(L)))*12}H${r1(b.x+need-5)}" stroke="${C.staff}"/>`;
  const on=[...e.on].sort((a,q)=>a-q),at=i=>arr(e.notes[i%e.notes.length]).map(stepOf),ny=(i,f=Math.max)=>L.clef?bot-(f(...at(i))-BOT[base])*g/2:hy(f(...arr(e.notes[i%e.notes.length]))),nl=L.clef?0:linesOf(L),hy=m=>bot-12+((nl-1)/2-hitLevel(m,nl))*12,top=Math.min(b.y+16,...on.map((_,i)=>ny(i)-15)),ty=Math.max(b.y+4,top);
  on.forEach((s,i)=>{const x=x0+s*cw,y=ny(i,Math.min);
   o+=(L.clef?stack(e.notes[i%e.notes.length],x,bot,g,base,C,k):[...new Set(arr(e.notes[i%e.notes.length]).map(hy))].map(y=>head(24,x,y,g,k)).join(''))+`<path d="M${r1(stemX(x,1,g))} ${r1(y-1)}V${r1(ty)}" stroke="${k}"/>`;
   if(on.includes(s+1))o+=`<path d="M${r1(stemX(x,1,g)-.4)} ${r1(ty+1.500)}h${cw+.8}" stroke="${k}" stroke-width="3"/>`;else if(!on.includes(s-1))o+=gl('flag8up',stemX(x,1,g)-.4,ty,g*.85/250,k)});
  for(let s=0;s<e.steps;s++)if(!on.includes(s))o+=glC('rest8',x0+s*cw,bot-2*g,g*.9,C.mute);}
 const from=nom(Math.max(0,p.t(b.x+bx)-e.t)),D=z.d,X=t=>p.x(e.t+real(t));for(let g=0;g<e.groups;g++){let d='';const N=clamp(Math.round((b.w-bx)/3),8,700);for(let i=0;i<=N;i++){const t=from+(D-from)*i/N;d+=(i?'L':'M')+r1(X(t))+' '+r1(Y(g,t))}o+=`<path d="${d}" fill="none" stroke="${k}" stroke-width="${g?1.300:2.200}"/>`}
 if(st*p.s(e.t)>=2.500){let d='';for(const n of Phase.notes(z))if(n.t>=from){const x=r1(X(n.t)),y=Y(n.g,n.t),q=n.first?3.200:2.100;d+=`M${r1(x-q)} ${r1(y)}a${q} ${q} 0 1 0 ${2*q} 0a${q} ${q} 0 1 0 ${-2*q} 0`}o+=`<path d="${d}" fill="${k}"/>`}
 for(const t of Phase.meetings(z))if(t>=from&&X(t)-b.x>=bx+5)o+=`<circle cx="${r1(X(t))}" cy="${mid}" r="6.500" fill="${C.bg}" stroke="${k}" stroke-width="2.500"/>`;
 return o};
const cueNos=()=>Object.fromEntries(S.ev.filter(e=>e.type==='cue').sort((a,b)=>a.t-b.t).map((e,i)=>[e.id,i+1]));
const art=(p,C,from=0,to=1e9)=>{const V=vis(),H=V.length*LH,cn=cueNos(),T=total();let o='';
 if(!staggered())for(const{s,t,e}of secs()){if(t>to||e<from)continue;const x=p.edge(t);o+=`<rect x="${r1(x)}" width="${r1((e>=T?p.W:p.edge(e))-x)}" height="${H}" fill="${COL[s.col]}" opacity="${C.tint}"/><path d="M${r1(x)} 0V${H}" stroke="${C.staff}"/>`}
 else{/* the line between sections steps from part to part */const L=V.map(l=>laneSecs(l.id)),X=t=>t>=T?p.W:p.edge(t);secs().forEach(({s,t,i})=>{const a=L.map(q=>q[i]);if(a.every(q=>q.t>to||q.e<from))return;let d='';const apart=a.some(q=>Math.abs(q.t-t)>.05);
   a.forEach((q,v)=>{const x=r1(X(q.t));o+=`<rect x="${x}" y="${v*LH}" width="${r1(X(q.e)-x)}" height="${LH}" fill="${COL[s.col]}" opacity="${C.tint}"/>`;d+=`${v?'H':'M'}${x}${v?'':' 0'}V${(v+1)*LH}`});o+=`<path d="${d}" fill="none" stroke="${apart?C.ink:C.staff}" stroke-width="${apart?2:1}"/>`})}
 if(!p.linear){let d='';for(const q of secs()){if(q.s.open)continue;const og=origin(q.t);for(let t=og+Math.ceil((Math.max(q.t,from)-og)/5)*5;t<Math.min(q.e,to);t+=5)d+=`M${r1(p.x(t))} 0V${H}`}o+=`<path d="${d}" stroke="${C.line}" stroke-dasharray="1 5"/>`}/* every five seconds, since the spacing isn't even */
 V.forEach((l,i)=>o+=`<path d="M0 ${(i+1)*LH-.5}H${r1(p.W)}" stroke="${C.line}"/>`);
 const rank={cue:3,cloud:1};for(const e of S.ev.filter(e=>e.t<to&&e.t+Math.max(e.d||0,e.type==='cue'?.1:.5)>from).sort((a,b)=>(rank[a.type]??2)-(rank[b.type]??2)))if(e.type==='cue'||vi(e.lane)>=0)o+=`<g>${glyph(e,p,C,cn[e.id])}</g>`;
 /* say so where a part starts a section away from the others */
 if(staggered()&&(p.base>2.200||C===PRN))V.forEach((l,v)=>laneSecs(l.id).forEach((q,i)=>{const at=secs()[i].t;if(!i||Math.abs(q.t-at)<.05||q.t>to||q.t<from-.01)return;const x=p.edge(q.t),w=q.s.name.length*7.200+14;o+=`<path d="M${r1(x)} ${v*LH+LH-20}h${r1(w)}l7 9.500-7 9.500h${r1(-w)}z" fill="${COL[q.s.col]}"/>`+txt(x+6,v*LH+LH-6,q.s.name,`font-size="13" font-weight="700" fill="${LIGHT[q.s.col]?'#141216':'#fff'}"`)}));
 return o};
/* The pulse everyone shares, under the timings: a tick for every beat where there's room, or nothing where there's no pulse */
const RH=C=>C===PRN?84:98;/* height of the bands above the parts */
const strip=(p,C,from,to)=>{const T=total(),y=62,h=RH(C)-y,base=y+(h>30?22:15);let o='',d='';
 const lab=(x,room,q)=>{if(!q.bpm)return room>66?txt(x+7,base,'No pulse',`font-size="13" fill="${C.mute}" pointer-events="none"`):'';const n=String(q.bpm);if(room>70)return`<g pointer-events="none">${head(24,x+12,base-3,5.500,C.ink)}<path d="M${r1(stemX(x+12,1,5.500))} ${base-4}v-13" stroke="${C.ink}"/>${txt(x+20,base,'= '+n,`font-size="14" font-weight="700" fill="${C.ink}"`)}</g>`;return room>n.length*8+6?txt(x+4,base,n,`font-size="13" font-weight="700" fill="${C.ink}" pointer-events="none"`):''};
 for(const q of spans()){if(q.t>to||q.e<from)continue;const x=p.edge(q.t),z=q.e>=T-.01?p.W:p.edge(q.e),w=z-x,on=C===SCR&&sel?.k==='pulse'&&sel.id===q.sec&&sel.i===q.i;
  o+=`<rect data-pulse="${esc(q.sec)}|${q.i}" x="${r1(x)}" y="${y}" width="${r1(w)}" height="${h}" fill="${q.bpm?C.ink:C.bg}" fill-opacity="${q.bpm?.1:0}"/><path d="M${r1(x)} ${y}v${h}" stroke="${C.staff}" pointer-events="none"/>`;
  if(on)o+=`<rect x="${r1(x+1.500)}" y="${y+1.500}" width="${r1(Math.max(1,w-3))}" height="${h-3}" fill="none" stroke="${C.hot}" stroke-width="2.500" pointer-events="none"/>`;
  if(C===PRN&&from>q.t+.05)o+=lab(p.edge(from),z-p.edge(from),q);else if(q.o===q.t||w>300)o+=lab(x,w,q);
  if(C===SCR)for(let v=x+700;v<z-90;v+=700)o+=lab(v,z-v,q);
  if(q.bpm){const b=60/q.bpm;if(w/((q.e-q.t)/b)>=5)for(let k=Math.ceil((Math.max(q.t,from)-q.o)/b-.01),t;(t=q.o+k*b)<Math.min(q.e,to)-.01;k++)d+=`M${r1(p.x(t))} ${y+h}v-${h>30?8:5}`}}
 return o+`<path d="${d}" stroke="${C.ink}" stroke-width="1.200" pointer-events="none"/><path d="M0 ${y+h-.5}H${r1(p.W)}M0 ${y+.5}H${r1(p.W)}" stroke="${C.line}" pointer-events="none"/>`};
const ruler=(p,C,from=0,to=1e9)=>{let o=strip(p,C,from,to);const T=total(),g=[5,10,15,30,60,120].find(g=>g*p.base>=52)||120;
 for(const{s,t,e}of secs()){if(t>to||e<from)continue;const x=p.edge(t),w=(e>=T?p.W:p.edge(e))-x,on=sel?.k==='sec'&&sel.id===s.id&&C===SCR,f=LIGHT[s.col]?'#141216':'#fff';
  o+=`<rect data-sec="${esc(s.id)}" x="${r1(x)}" y="0" width="${r1(w)}" height="38" fill="${COL[s.col]}"/>`;
  if(on)o+=`<rect x="${r1(x+2)}" y="2" width="${r1(Math.max(1,w-4))}" height="34" fill="none" stroke="${f}" stroke-width="2.500" pointer-events="none"/><path d="M${r1(x+w-13)} 12v14M${r1(x+w-8)} 12v14" stroke="${f}" stroke-width="2" pointer-events="none"/>`;
  const fit=Math.floor((w-12)/8.600),cx=from>t+.5&&C===PRN?p.edge(from):0;if(cx&&x+w-cx>60)o+=txt(cx+7,24,s.name+' (cont.)',`font-size="15" font-weight="700" fill="${f}"`);else if(fit>1)o+=txt(x+7,24,s.name.length>fit?s.name.slice(0,fit-1)+'…':s.name,`font-size="15" font-weight="700" fill="${f}" pointer-events="none"`);
  if(w>s.name.length*8.600+(s.open?120:70))o+=txt(x+w-(on?20:10),24,(s.open?'about ':'')+mm(s.d),`font-size="14" text-anchor="end" fill="${f}" pointer-events="none"`)}
 let last=-99,fine='';for(const q of secs()){if(q.t>to||q.e<from)continue;const x0=p.edge(q.t),z=q.e>=T?p.W:p.edge(q.e);
  if(q.s.open){const v=C===PRN&&from>q.t?p.edge(from):x0,w=z-v,t=['Open: play until the conductor moves on','Until the conductor moves on','Open'].find(t=>t.length*7+22<w);o+=`<path d="M${r1(x0)} 38v24" stroke="${C.mute}" pointer-events="none"/>`;if(t)o+=txt(v+6,55,t,`font-size="13" font-weight="700" fill="${C.ink}" pointer-events="none"`);if(w>44)o+=`<path d="M${r1(z-15)} 45l9 5.500-9 5.500z" fill="${C.ink}" pointer-events="none"/>`;last=z-46;continue}
  const og=origin(q.t),st=p.linear?g:1;for(let t=og+Math.ceil((Math.max(q.t,from-st)-og)/st-1e-6)*st;t<Math.min(q.e-1e-6,to);t+=st){const x=p.x(t),big=p.linear||Math.round(t-og)%5===0;if(!big&&p.s(t)<5)continue;fine+=`M${r1(x)} 38v${big?8:4}`;if((big||p.s(t)>70&&p.x(og+(Math.floor(Math.round(t-og)/5)+1)*5)-x>=46)&&x-last>=46){o+=txt(x+4,56,tm(t+1e-6),`font-size="13" fill="${C.mute}" pointer-events="none"`);last=x}}}
 return o+`<path d="${fine}" stroke="${C.mute}" pointer-events="none"/>`};
/* ---------- the screen ---------- */
const LAB=96,sc=$('scroll'),room=()=>Math.max(200,sc.clientWidth-LAB-4),small=()=>innerWidth<600;
const remap=()=>{const tall=clamp((sc.clientHeight-70)/(vis().length*LH),1,small()?1.700:2.600);Z=lv==='notes'?(focus?Math.max(1.400,tall):small()?1.150:1.400):focus?Math.min(tall,2):1;const s=secAt(viewT);P=lv==='notes'?makeMap(22,vis()):TimeMap.line(total(),room()/(lv==='section'?s.s.d:total())/Z);PZ=P.scaled(Z);madeFor=lv+focus};
let viewT=0,win=[0,0];/* the time at the anchor point, and the stretch of time that's been drawn */
const seen=()=>lv==='whole'?[0,1e9]:[PZ.t(sc.scrollLeft-room()*.8),PZ.t(sc.scrollLeft+room()*1.800)];
const paint=()=>{const V=vis(),W=Math.ceil(PZ.W),H=V.length*LH;win=seen();const[a,b]=win;$('art').innerHTML=art(P,SCR,a,b);if(drag&&drag.k!=='tap')return;const wide=30/Z;
 $('ruler').innerHTML=`<rect id="seek" y="38" width="${W}" height="24" fill="transparent"/>`+ruler(PZ,SCR,a,b)+secs().filter(o=>sel?.k==='sec'&&sel.id===o.s.id).map(o=>`<rect class="rs" data-rs="${esc(o.s.id)}" x="${r1((o.e>=total()?PZ.W:PZ.edge(o.e))-34)}" width="40" height="38" fill="transparent"/>`).join('');
 $('hits').innerHTML=S.ev.filter(e=>e.t<b&&e.t+(e.d||1)>a&&(e.type==='cue'||vi(e.lane)>=0)).sort((a,b)=>(b.type==='cue')-(a.type==='cue')||b.d-a.d).map(e=>{const q=box(e,P),on=sel?.k==='ev'&&sel.id===e.id;if(e.type==='cue')q.h=26;const w=Math.max(q.w,wide),h=Math.max(q.h,wide);return`<rect data-id="${esc(e.id)}" class="${on?'held':''}" x="${r1(q.x-(w-q.w)/2)}" y="${r1(q.y-(h-q.h)/2)}" width="${r1(w)}" height="${r1(h)}" fill="transparent"/>`+(on&&e.type!=='cue'?`<g class="rs held" data-id="${esc(e.id)}"><rect x="${r1(q.x+q.w-10/Z)}" y="${r1(q.y-4)}" width="${r1(48/Z)}" height="${r1(q.h+8)}" fill="transparent"/><circle cx="${r1(q.x+q.w+10/Z)}" cy="${r1(q.y+q.h/2)}" r="${r1(10/Z)}" fill="var(--hot)"/></g>`:'')}).join('')};
const draw=()=>{$('ttl').textContent=S.title||'Untitled';if(atHome)return;for(const e of S.ev)settle(e);if(focus&&!S.lanes.some(l=>grp(l)===focus))focus='';
 const V=vis(),same=PZ&&madeFor===lv+focus,keepX=lv==='notes'&&same?PZ.x(viewT)-sc.scrollLeft:null;
 if(!drag||!P||drag.k==='sec'||drag.k==='tap')remap();/* the layout holds still while something is being dragged */
 const W=Math.ceil(PZ.W),H=V.length*LH*Z;$('inner').style.width=W+LAB+'px';$('ruler').setAttribute('width',W);const v=$('score');v.setAttribute('width',W);v.setAttribute('height',H);v.setAttribute('viewBox',`0 0 ${W/Z} ${H/Z}`);
 if(keepX!==null&&!drag)sc.scrollLeft=PZ.x(viewT)-keepX;paint();
 if(!drag)$('labels').innerHTML=V.map(l=>`<button data-lane="${esc(l.id)}" class="${l.mute?'off':''}" style="height:${LH*Z}px">${esc(l.name)}<small>${l.mute?'Muted':l.who?esc(l.who):l.kind==='pitch'||l.kind==='keys'?noteName(l.lo)+' to '+noteName(l.hi):''}</small>${l.clef&&!l.mute?`<svg width="${26*Math.min(Z,1.400)}" height="${42*Math.min(Z,1.400)}" viewBox="0 0 26 42" aria-label="${esc(l.clef)} clef">${gl(l.clef,2,32,.022,'currentColor')}</svg>`:''}</button>`).join('')+(focus?'':'<button id="addlane">+ Staff</button>');
 $('corner').innerHTML=focus?'<button id="allparts">All parts</button>':esc(long_()+' long')+'<span>Pulse</span>';for(const b of $('views').children)b.setAttribute('aria-pressed',b.dataset.lv===lv);
 $('undo').disabled=!past.length;$('redo').disabled=!future.length;moveHead()};
const moveHead=()=>{if(PZ)$('head').style.left=LAB+PZ.x(pos)+'px';$('clock').innerHTML=`${tm(pos)} <small>/ ${long_()}</small>`};
/* Go to a level, keeping time t at x pixels from the left of the score */
const LV=['whole','section','notes'];
const setLevel=(n,t,x)=>{const mid=room()/2;if(t===undefined){const e=sel?.k==='ev'&&evs(sel.id),o=sel?.k==='sec'&&secs().find(q=>q.s.id===sel.id);if(e)t=e.t,x=room()*.25;else if(o&&lv==='whole')t=o.t,x=0;else if(lv==='whole'&&PZ)t=pos,x=room()*.1;else t=PZ?PZ.t(sc.scrollLeft+mid):0,x=mid}
 lv=n;t=clamp(t,0,total()-.01);viewT=t;draw();if(n==='section'){const o=secAt(t);sc.scrollLeft=PZ.x(o.t)}else sc.scrollLeft=n==='whole'?0:PZ.edge(t)-(x??mid);viewT=clamp(PZ.t(sc.scrollLeft+room()*.3),0,total()-.01);paint()};
const setFocus=g=>{const t=PZ?PZ.t(sc.scrollLeft+room()*.3):0;focus=g;setLevel(lv,t,room()*.3);sc.scrollTop=0;if(g)say('Working on one part. All parts brings the rest back')};
$('views').onclick=e=>{const b=e.target.closest('button');if(b)setLevel(b.dataset.lv)};
$('corner').onclick=e=>{if(e.target.closest('#allparts'))setFocus('')};
let sq=0;sc.addEventListener('scroll',()=>{if(atHome||!PZ||sq)return;sq=requestAnimationFrame(()=>{sq=0;if(!pinch)viewT=clamp(PZ.t(sc.scrollLeft+room()*.3),0,total()-.01);const a=PZ.t(sc.scrollLeft),b=PZ.t(sc.scrollLeft+room());if(a<win[0]||b>win[1])paint()})},{passive:true});
/* Two fingers anywhere on the score: spread to go in a level, pinch to come out, or move together to pan. The page itself never zooms. */
let pinch=null,pen=false,drift=null;
const step=(d,t,x)=>{const i=clamp(LV.indexOf(lv)+d,0,2);if(LV[i]!==lv)setLevel(LV[i],t,x)};
/* a second finger cancels whatever the first had started. Nothing is redrawn until the fingers lift, or the browser would lose track of them. */
const dropDrag=()=>{const D=drag;if(!D)return false;drag=null;$('ghost').setAttribute('d','');if(D.k==='tap'||D.k==='new')return false;if(D.ev&&D.o)Object.assign(D.ev,D.o);if(D.k==='sec')S=JSON.parse(D.snap);mark0=null;return true};
const two=e=>{const[a,b]=e.touches,q=sc.getBoundingClientRect();return{d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),x:(a.clientX+b.clientX)/2-q.left,y:(a.clientY+b.clientY)/2-q.top}};
sc.addEventListener('touchstart',e=>{if(e.touches.length===2){e.preventDefault();const redo=dropDrag();drift=null;const q=two(e);pinch={...q,redo,f:1,l:sc.scrollLeft,u:sc.scrollTop,t:PZ.t(sc.scrollLeft+q.x-LAB)}}else if(e.touches.length===1&&pen&&tool!=='select'&&e.touches[0].touchType!=='stylus')drift={x:e.touches[0].clientX,y:e.touches[0].clientY,l:sc.scrollLeft,u:sc.scrollTop};else if(e.touches.length===1&&e.cancelable&&(tool!=='select'&&sv.contains(e.target)||e.target.closest?.('.held,.rs')))e.preventDefault()/* drawing or moving something: don't let the score scroll as well */},{passive:false});
sc.addEventListener('touchmove',e=>{if(pinch&&e.touches.length>=2){e.preventDefault();const q=two(e);pinch.f=q.d/pinch.d;const still=pinch.f>.88&&pinch.f<1.140&&!pinch.on;if(still){sc.scrollLeft=pinch.l+pinch.x-q.x;sc.scrollTop=pinch.u+pinch.y-q.y;return}pinch.on=true;const f=clamp(pinch.f,lv==='whole'?.92:.45,lv==='notes'?1.080:2.500);$('inner').style.transformOrigin=`${sc.scrollLeft+pinch.x}px ${sc.scrollTop+pinch.y}px`;$('inner').style.transform=`scale(${f})`}
 else if(drift&&e.touches.length===1){e.preventDefault();sc.scrollLeft=drift.l+drift.x-e.touches[0].clientX;sc.scrollTop=drift.u+drift.y-e.touches[0].clientY}},{passive:false});
const endPinch=e=>{if(e.touches.length<1)drift=null;if(!pinch||e.touches.length>1)return;const q=pinch;pinch=null;$('inner').style.transform='';if(q.redo)draw();if(q.on){if(q.f>1.250)step(q.f>2.600?2:1,q.t,q.x-LAB);else if(q.f<.8)step(q.f<.38?-2:-1,q.t,q.x-LAB)}};
sc.addEventListener('touchend',endPinch);sc.addEventListener('touchcancel',endPinch);
/* Safari's own page zoom, and a trackpad pinch, which arrives as a wheel with ctrl held */
for(const k of['gesturestart','gesturechange'])document.addEventListener(k,e=>e.preventDefault(),{passive:false});
let wz=0,wt=0;document.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();if(atHome||!sc.contains(e.target)||performance.now()-wt<500)return;wz+=e.deltaY;if(Math.abs(wz)>40){const x=e.clientX-sc.getBoundingClientRect().left-LAB;step(wz<0?1:-1,PZ.t(sc.scrollLeft+x),x);wz=0;wt=performance.now()}},{passive:false});

/* ---------- tools ---------- */
const TOOLS=[['select','Select','<path d="M9 2v15l4-4 3 6 2.500-1.200-3-6H21z" fill="currentColor"/>'],['line','Line','<path d="M3 15C8 0 11 22 16 9s5-4 9-5"/>'],['hold','Held','<path d="M2 10 14 5l12 5-12 5z" fill="currentColor"/>'],['cloud','Cloud','<g fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="11" cy="5" r="2"/><circle cx="14" cy="14" r="2"/><circle cx="20" cy="8" r="2"/><circle cx="25" cy="15" r="2"/></g>'],['cell','Cell','<path d="M2 3h15v14H2zM17 10h9"/><circle cx="7" cy="12" r="1.500" fill="currentColor"/><circle cx="12" cy="8" r="1.500" fill="currentColor"/>'],['chord','Chord','<ellipse cx="8" cy="16" rx="3.500" ry="2.500"/><ellipse cx="8" cy="10" rx="3.500" ry="2.500"/><ellipse cx="8" cy="4" rx="3.500" ry="2.500"/><path d="M15 10h11"/>'],['loop','Loop','<path d="M2 10h4c5 0 5-7 9-7s5 7 11 7M6 10c5 0 5 7 9 7s5-7 9-7"/>'],['staff','Notes','<path d="M2 4h24M2 8h24M2 12h24M2 16h24" stroke-width="1"/><ellipse cx="11" cy="14" rx="3" ry="2.200" fill="currentColor"/><path d="M14 14V3"/>'],['poem','Poem','<path d="M4 3v14M9 5h15M9 10h11M9 15h14"/>'],['sample','Sample','<path d="M3 8v4M7 5v10M11 2v16M15 6v8M19 4v12M23 8v4"/>'],['cue','Cue','<path d="M8 3h12l-6 10z" fill="currentColor"/><path d="M14 13v6"/>'],['note','Note','<path d="M7 4h14M14 4v13"/>']];
$('tools').innerHTML=TOOLS.map(t=>`<button data-tool="${t[0]}"><svg viewBox="0 0 28 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${t[2]}</svg>${t[1]}</button>`).join('');
const setTool=t=>{tool=t;for(const b of $('tools').children)b.setAttribute('aria-pressed',b.dataset.tool===t);$('score').classList.toggle('drawing',t!=='select')};
$('tools').onclick=e=>{const b=e.target.closest('button');if(!b)return;setTool(b.dataset.tool);const h={line:'Draw a line across a part',hold:'Drag along a part',cloud:'Drag out a rectangle',cue:'Tap where the conductor cues'}[tool];if(h)say(h);else if(tool!=='select')say('Drag along a part, or tap')};
const make=(type,L,t,d,y,y1,pts)=>{const s=secAt(t).s,e={id:uid(),type,lane:type==='cue'?'':L.id,t:r1(t),d:type==='cue'?0:r1(Math.max(1,d))};
 if(type==='line')e.pts=pts;if(type==='hold')Object.assign(e,{y,shape:'swell'});if(type==='cloud')Object.assign(e,{y0:Math.min(y,y1),y1:Math.max(y,y1),dens:1.500,mark:L.kind==='perc'?'x':'dot'});
 if(type==='cell')Object.assign(e,{notes:field(s,L,5),speed:1,text:'Any order'});if(type==='chord')Object.assign(e,{notes:voicing(s,L),text:L.kind==='pitch'||L.kind==='voice'?'Pick one':'',shape:'swell'});if(type==='staff'){const q=S.ev.find(x=>x.type==='staff'&&x.t<=t+4&&x.t+x.d>t-4&&x.lane!==L.id);Object.assign(e,{abc:'',meter:q?.meter||'4/4'});if(q&&Math.abs(q.t-t)<4)e.t=q.t;e.bars=q&&e.t===q.t?q.fill||q.bars:Math.max(1,Math.round(Tempo.quarters(spans(),e.t,e.t+d)*24/mt(e).bar));fixStaff(e)}if(type==='loop')Object.assign(e,{steps:8,on:[0,3,6],notes:field(s,L,3),groups:2,mode:'shift',every:4,lens:[8,9,10,11],unfold:'none'});if(type==='poem')e.text='New line';if(type==='sample')Object.assign(e,{text:'Sample',gain:.7});if(type==='cue'||type==='note')e.text='';return e};
/* a chord to start from: every other pitch of the section's field, from low in the part */
const voicing=(s,L,n=L.kind==='keys'?4:3,at=.2)=>{const a=[];for(let m=L.lo;m<=L.hi;m++)if(s.pcs.includes(m%12))a.push(m);const k=a.length>n*2?2:1,i=Math.floor(Math.max(0,a.length-(n-1)*k)*at),o=Array.from({length:n},(_,q)=>a[i+q*k]).filter(m=>m!==undefined);return o.length?o:[Math.round((L.lo+L.hi)/2)]};
const field=(s,L,n,r=Math.random)=>{const a=[];for(let m=L.lo;m<=L.hi;m++)if(s.pcs.includes(m%12))a.push(m);if(!a.length)a.push(Math.round((L.lo+L.hi)/2));const st=Math.floor(r()*Math.max(1,a.length-n));return a.slice(st,st+n).sort(()=>r()-.5)};
const snap=(m,s)=>{if(!s.pcs.length)return m;let b=m,bd=99;for(let q=Math.floor(m)-6;q<=m+7;q++)if(s.pcs.includes(((q%12)+12)%12)&&Math.abs(q-m)<bd)bd=Math.abs(q-m),b=q;return b};
const simplify=(p,tol)=>{if(p.length<3)return p;let i=0,m=0;const[a,b]=[p[0],p.at(-1)];for(let k=1;k<p.length-1;k++){const u=(p[k][0]-a[0])/((b[0]-a[0])||1),d=Math.abs(p[k][1]-(a[1]+u*(b[1]-a[1])));if(d>m)m=d,i=k}return m>tol?[...simplify(p.slice(0,i+1),tol).slice(0,-1),...simplify(p.slice(i),tol)]:[a,b]};

/* ---------- pointer ---------- */
/* select something, and on a staff the note under the finger too */
const pick=(ev,e)=>{sel={k:'ev',id:ev.id};if(ev.type==='staff'&&lv==='notes'){const x=PZ.x(at(e).t),f=ticks(ev);let t=0,b=-1,bd=26;score(ev).n.forEach((n,i)=>{const d=Math.abs(PZ.x(ev.t+f(t))-x);if(d<bd)bd=d,b=i;t+=n.len});ed.id=ev.id;ed.i=b;ed.trip=0;ed.pi=0}draw();panel()};
const at=e=>{const r=$('score').getBoundingClientRect();return{t:clamp(PZ.t(e.clientX-r.left),0,total()),v:(e.clientY-r.top)/(LH*Z)}};
const sv=$('score');
sv.onpointerdown=e=>{if(e.button||drag||pinch)return;if(e.pointerType==='pen')pen=true;const V=vis(),p=at(e),i=clamp(Math.floor(p.v),0,V.length-1),L=V[i];
 if(tool!=='select'){if(pen&&e.pointerType==='touch')return;/* once there's a pencil, fingers pan */drag={k:'new',L,i,a:p,pts:[[p.t,clamp(p.v-i,.03,.97)]]};sv.setPointerCapture(e.pointerId);return}
 const h=e.target.closest('[data-id]');if(!h)return;const ev=evs(h.dataset.id);if(!ev)return;
 /* a finger has to select something before it can move it, so that scrolling never drags the music */
 if(e.pointerType==='touch'&&!(sel?.k==='ev'&&sel.id===ev.id)){drag={k:'tap',ev,x:e.clientX,y:e.clientY};return}
 begin();drag={k:h.classList.contains('rs')?'size':'move',ev,a:p,o:JSON.parse(JSON.stringify(ev)),x:e.clientX,y:e.clientY,i:vi(ev.lane)};sv.setPointerCapture(e.pointerId)};
sv.onpointermove=e=>{if(!drag||drag.k==='tap'||pinch)return;const p=at(e),D=drag,ev=D.ev;
 if(D.k==='new'){const v=clamp(p.v-D.i,.03,.97),l=D.pts.at(-1);if(tool==='line'){if(p.t>l[0])D.pts.push([p.t,v])}else D.pts[1]=[p.t,v];
  const Y=v=>(D.i+v)*LH,a=D.pts[0],b=D.pts.at(-1);$('ghost').setAttribute('d',tool==='line'?D.pts.map((q,i)=>(i?'L':'M')+P.x(q[0])+' '+Y(q[1])).join(''):tool==='cue'?'':tool==='cloud'?`M${P.x(a[0])} ${Y(a[1])}H${P.x(b[0])}V${Y(b[1])}H${P.x(a[0])}Z`:`M${P.x(a[0])} ${Y(a[1])}H${P.x(b[0])}`);return}
 if(D.k==='size'){ev.d=r1(clamp(p.t-ev.t,1,total()-ev.t));if(reaches(ev,.04))ev.go=true;else delete ev.go;if(ev.type==='staff'&&!isFree(ev)){ev.bars=Math.max(1,Math.round(Tempo.quarters(spans(),ev.t,ev.t+ev.d)*24/mt(ev).bar));fixStaff(ev)}draw();return}
 if(D.k!=='move')return;if(!D.moved&&Math.hypot(e.clientX-D.x,e.clientY-D.y)<6)return;D.moved=true;
 ev.t=r1(clamp(D.o.t+p.t-D.a.t,0,total()-(ev.d||0)));
 if(ev.type!=='cue'){let dv=p.v-D.a.v;const V=vis(),ni=clamp(Math.floor(p.v),0,V.length-1);ev.lane=V[ni].id;dv-=ni-D.i;
  if(ev.type==='hold')ev.y=clamp(D.o.y+dv,.08,.92);
  if(ev.type==='cloud'){dv=clamp(dv,-D.o.y0,1-D.o.y1);ev.y0=D.o.y0+dv;ev.y1=D.o.y1+dv}
  if(ev.type==='line'){const ys=D.o.pts.map(q=>q[1]);dv=clamp(dv,.03-Math.min(...ys),.97-Math.max(...ys));ev.pts=D.o.pts.map(q=>[q[0],Math.round((q[1]+dv)*1000)/1000])}}
 draw()};
const up=e=>{const D=drag;if(!D||pinch)return;drag=null;$('ghost').setAttribute('d','');
 if(D.k==='tap'){if(e.type!=='pointercancel'&&Math.hypot(e.clientX-D.x,e.clientY-D.y)<12){made=performance.now();pick(D.ev,e)}return}
 if(D.k==='new'){if(e.type==='pointercancel')return;const a=D.pts[0],b=D.pts.at(-1);let t=a[0],d=b[0]-a[0];const tiny=Math.abs(PZ.x(b[0])-PZ.x(a[0]))<10;
  if(tool==='line'&&tiny){say('Draw left to right to make a line');return}
  if(d<0){t=b[0];d=-d}if(tiny)d=Math.max(lv==='notes'?2:8,PZ.t(PZ.x(t)+110)-t);d=Math.min(d,total()-t);let y1=b[1];if(tool==='cloud'&&(tiny||Math.abs(y1-a[1])<.12)){a[1]=.15;y1=.85}
  const pts=tool==='line'?simplify(D.pts,.03).map(q=>[Math.round((q[0]-t)/d*1000)/1000,Math.round(q[1]*1000)/1000]):0;
  const ev=make(tool,D.L,t,d,a[1],y1,pts);if(reaches(ev))ev.go=true;act(()=>S.ev.push(ev));if(!pulseAt(ev.t))ev.type==='loop'?say('No pulse here to count against. Tap the Pulse strip above to set one'):ev.type==='staff'&&say('No pulse here, so these notes are in free time');made=performance.now();sel={k:'ev',id:ev.id};if(tool!=='line'&&tool!=='cue')setTool('select');draw();if(tool==='select')panel();return}
 if(D.k==='move'&&!D.moved&&e.type!=='pointercancel'){mark0=null;made=performance.now();pick(D.ev,e);return}
 if(D.k==='size'||D.k==='move')sel={k:'ev',id:D.ev.id};
 if(e.type==='pointercancel')Object.assign(D.ev,D.o);
 done();panel()};
sv.onpointerup=up;sv.onpointercancel=up;
let made=0;
sv.onclick=e=>{if(performance.now()-made<400)return;/* the click that ends a drawing gesture */if(tool==='select'&&!e.target.closest('[data-id]')&&sel){const r=sv.getBoundingClientRect();if(e.clientX>=r.left){sel=null;draw();panel()}}};
const ru=$('ruler');
ru.onpointerdown=e=>{const rs=e.target.closest('[data-rs]');if(!rs)return;begin();const o=secs().find(o=>o.s.id===rs.dataset.rs);drag={k:'sec',o,x:e.clientX,snap:JSON.stringify(S),m:PZ};ru.setPointerCapture(e.pointerId)};
ru.onpointermove=e=>{if(drag?.k!=='sec')return;const d=Math.round(clamp(drag.m.t(drag.m.x(drag.o.e)+e.clientX-drag.x)-drag.o.t,5,1200));if(d===drag.d)return;drag.d=d;S=JSON.parse(drag.snap);resizeSec(drag.o.s.id,d);draw();ru.innerHTML=ruler(PZ,SCR,...win)};
ru.onpointerup=ru.onpointercancel=()=>{if(drag?.k!=='sec')return;const id=drag.o.s.id;drag=null;done();sel={k:'sec',id};draw();panel()};
ru.onclick=e=>{const s=e.target.closest('[data-sec]');const u=e.target.closest('[data-pulse]');if(s){sel={k:'sec',id:s.dataset.sec};draw();panel()}else if(u){const[id,i]=u.dataset.pulse.split('|');sel={k:'pulse',id,i:+i};draw();panel()}else if(e.target.id==='seek')seek(PZ.t(e.clientX-ru.getBoundingClientRect().left))};
const resizeSec=(id,d)=>{const o=secs().find(o=>o.s.id===id),k=d/o.s.d,dl=d-o.s.d,at=new Map(S.ev.map(e=>[e,secOf(e).i]));for(const q of o.s.pulse)q.at=r1(q.at*k);for(const e of S.ev){const i=at.get(e);if(i>o.i)e.t=r1(e.t+dl);else if(i===o.i){e.t=r1(Math.max(0,o.t+(e.t-o.t)*k));if(e.d)e.d=r1(Math.max(1,e.d*k))}}if(o.s.starts)for(const q in o.s.starts)o.s.starts[q]=r1(o.s.starts[q]*k);o.s.d=d};
$('labels').onclick=e=>{if(e.target.closest('#addlane')){addLane(S.lanes.length);return}const b=e.target.closest('[data-lane]');if(b){sel={k:'lane',id:b.dataset.lane};draw();panel()}};
const addLane=i=>{const n={id:uid(),name:'New part',who:'',kind:'pitch',clef:'treble',lo:60,hi:79};act(()=>S.lanes.splice(i,0,n));sel={k:'lane',id:n.id};draw();panel()};
const fit=()=>setLevel('whole');
$('undo').onclick=()=>swap(past,future);$('redo').onclick=()=>swap(future,past);
$('piece').onclick=()=>{sel=sel?.k==='piece'?null:{k:'piece'};draw();panel()};

/* ---------- side panel ---------- */
const fld=(id,l,v,o='')=>`<label for="${id}">${l}</label><input id="${id}" value="${esc(v)}" ${o}>`;
const sl=(id,l,v,a,b,s)=>`<label for="${id}">${l}</label><input type="range" id="${id}" min="${a}" max="${b}" step="${s}" value="${v}">`;
const opt=(id,l,v,os)=>`<label for="${id}">${l}</label><select id="${id}">${os.map(o=>`<option value="${o[0]}" ${String(o[0])===String(v)?'selected':''}>${o[1]}</option>`).join('')}</select>`;
const hd=t=>`<div class="hd"><h2>${esc(t)}</h2><button id="x">Close</button></div>`;
const secParse=s=>{const m=String(s).trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);return m?(+m[1]||0)*60+ +m[2]:null};
const parseNote=w=>{const m=w.match(/^([A-Ga-g])(##|bb|[#♯b♭]?)(-?\d)$/);if(!m)return[];const n={c:0,d:2,e:4,f:5,g:7,a:9,b:11}[m[1].toLowerCase()]+({'#':1,'♯':1,'##':2,'b':-1,'♭':-1,'bb':-2}[m[2]]||0)+(+m[3]+1)*12;return n>=21&&n<=108?[n]:[]};
const parseNotes=s=>s.replace(/\s*\+\s*/g,'+').split(/[\s,]+/).map(w=>[...new Set(w.split('+').flatMap(parseNote))].sort((a,b)=>a-b)).filter(q=>q.length).map(q=>q.length>1?q:q[0]);
const bind=(id,f,ev='change')=>{const x=$(id);if(x)x.addEventListener(ev,()=>act(()=>f(x.value,x)))};
const live=(id,f)=>{const x=$(id);if(!x)return;x.addEventListener('focus',begin);x.addEventListener('pointerdown',begin);x.addEventListener('input',()=>{mark0??=JSON.stringify(S);f(x.value);draw()});x.addEventListener('change',done);x.addEventListener('blur',()=>{if(mark0)done()})};
const nm={line:'Line',hold:'Held tone',cloud:'Cloud',chord:'Chord',cell:'Boxed cell',loop:'Loop',staff:'Notes on a staff',poem:'Poem line',sample:'Sample',cue:'Conductor cue',note:'Note'};
const SAY='<div class="acts">'+[['Pick one','Pick one'],['Pick any two','Pick any two'],['','All the notes']].map(q=>`<button data-say="${q[0]}">${q[1]}</button>`).join('')+'</div>',PLUS='<p>Join notes with + to play them together, such as C4+E4+G4.</p>';
/* The shared pulse, for one stretch of the timeline */
const pulsePanel=a=>{const Q=()=>S.sections.find(q=>q.id===sel.id),q=spans().find(q=>q.sec===sel.id&&q.i===sel.i);if(!q){sel=null;a.hidden=true;return}const s=Q(),on=!!q.bpm;
 a.innerHTML=hd('Pulse')+`<p>${esc(s.name)}, from ${tm(q.t)} to ${tm(q.e,q.t)}. Everyone shares this pulse.</p>`+opt('b-on','What the conductor does',on?1:0,[[1,'Beats a pulse'],[0,'No pulse: uses the timings and a stopwatch']])+(on?fld('b-bpm','Quarter notes a minute',q.bpm,'inputmode="decimal"'):'')+(q.i?fld('b-at','Changes at',tm(q.t)):'')+
  `<div class="acts"><button id="b-new">Change it partway</button>${q.i?'<button id="b-del">Remove this change</button>':''}</div><p>Loops and staves start on a beat. Where there's no pulse, staves are in free time.</p>`;
 /* loops and staves keep their place in beats when the speed changes */
 const set=v=>{let over=0;act(()=>{const p=Q().pulse[q.i],was=p.bpm;p.bpm=v;if(!was||!v)return;const sp=spans(),now=sp.find(z=>z.sec===q.sec&&z.i===q.i);for(const e of S.ev)if((e.type==='loop'||e.type==='staff')&&e.t>=q.t-.001&&e.t<q.e-.001){const t=now.t+(e.t-q.t)*was/v;if(t>=q.e)over++;e.t=clamp(t,q.t,q.e-.01)}});if(over)say('Some entries no longer fit before '+tm(q.e,q.t)+'. Undo, or make the section longer');panel()};
 $('b-on').onchange=x=>set(+x.target.value?Tempo.lead(spans(),q.t):null);
 if(on)$('b-bpm').onchange=x=>{const v=+x.target.value;if(v>=20&&v<=240)set(v);else{say('Between 20 and 240');panel()}};
 $('b-new').onclick=()=>{const t=pos>q.t+1&&pos<q.e-1?pos:(q.t+q.e)/2,at=r1(t-q.from);if(q.e-q.t<2){say('This stretch is too short to split');return}act(()=>Q().pulse.splice(q.i+1,0,{at,bpm:on?null:Tempo.lead(spans(),q.t)}));sel={k:'pulse',id:q.sec,i:q.i+1};draw();panel()};
 if(q.i){$('b-at').onchange=x=>{const n=secParse(x.target.value),p=s.pulse,o=origin(q.t),lo=p[q.i-1].at+1,hi=(p[q.i+1]?.at??s.d)-1;if(n!=null&&hi>lo)act(()=>Q().pulse[q.i].at=r1(clamp(n+o-q.from,lo,hi)));panel()};
  $('b-del').onclick=()=>{act(()=>Q().pulse.splice(q.i,1));sel={k:'pulse',id:q.sec,i:q.i-1};draw();panel()}}
 $('x').onclick=()=>{sel=null;draw();panel()}};
const pulseText=s=>s.pulse.map(q=>(q.at?'from '+mm(q.at)+' in, ':'')+(q.bpm?q.bpm+' a minute':'no pulse')).join('; ');
const panel=()=>{const a=$('side');if(sel?.k!=='ev'||sel.id!==ed.id){ed.id=sel?.id||'';ed.i=-1;ed.trip=0;ed.chord=false;ed.pi=0}if(!sel){a.hidden=true;return}a.hidden=false;a.scrollTop=0;if(sel.k==='pulse'){pulsePanel(a);return}
 if(sel.k==='ev'){const e=evs(sel.id);if(!e){sel=null;a.hidden=true;return}
  let h=hd(nm[e.type]);
  if(e.type==='poem')h+=`<label for="i-text">Words</label><textarea id="i-text">${esc(e.text)}</textarea>`;
  if(e.type==='cell')h+=fld('i-notes','Notes',e.notes.map(nn).join(' '),'autocapitalize="off" autocorrect="off" spellcheck="false"')+PLUS+fld('i-text','Instruction',e.text)+opt('i-speed','Pace when heard',e.speed,[[.4,'Slow'],[1,'Moderate'],[2,'Fast']]);
  if(e.type==='chord')h+=fld('i-notes','Notes, together',e.notes.map(noteName).join(' '),'autocapitalize="off" autocorrect="off" spellcheck="false"')+fld('i-text','Instruction',e.text,'placeholder="Blank means play every note"')+SAY+opt('i-shape','Shape',e.shape,[['swell','Swell'],['cresc','Grow'],['dim','Fade'],['flat','Even']]);
  if(e.type==='staff'){const fr=isFree(e),L0=lane(e.lane),R=rough(e,L0),hp=Notation.hairpins(score(e).n).find(q=>q[0]===ed.i),N=score(e).n,c=N[ed.i],ds=[[96,'Whole note'],[48,'Half note'],[24,'Quarter note'],[12,'Eighth note'],[6,'Sixteenth note']];
   h+=`<p>Tap the staff to add notes. Tap a note to change it.</p><div class="strip"><svg id="ed" class="art"></svg></div><div class="keys">${ds.map(q=>`<button data-len="${q[0]}" aria-pressed="${ed.len===q[0]}" aria-label="${q[1]}">${noteIcon(q[0])}</button>`).join('')}<button data-e="dot" aria-pressed="${ed.dot}">Dot</button><button data-e="trip" aria-pressed="${ed.trip>0}">Triplet</button><button data-e="rest">Rest</button>${R!==1?`<button data-e="chord" ${c?'':'disabled'} aria-pressed="${ed.chord&&!!c}">Chord</button>`:''}<button data-e="tie" ${c?'':'disabled'} aria-pressed="${!!c?.tie}">Tie</button>${R?'':['flat ♭','nat ♮','sharp ♯'].map(q=>`<button data-e="${q.split(' ')[0]}" ${c?.p.length?'':'disabled'}>${q.split(' ')[1]}</button>`).join('')}${R===1?'':`<button data-e="up" ${c?.p.length?'':'disabled'}>Up</button><button data-e="down" ${c?.p.length?'':'disabled'}>Down</button>`}<button data-e="stac" ${c?.p.length?'':'disabled'} aria-pressed="${!!c?.stac}">Stacc.</button><button data-e="acc" ${c?.p.length?'':'disabled'} aria-pressed="${!!c?.acc}">Accent</button><button data-e="ten" ${c?.p.length?'':'disabled'} aria-pressed="${!!c?.ten}">Tenuto</button><button data-e="fer" ${c?'':'disabled'} aria-pressed="${!!c?.fer}">Fermata</button><button data-e="del" ${N.length?'':'disabled'}>Delete</button></div>`+
   (ed.chord&&c?`<p>Tap the staff to add a note to this chord, or tap one of its notes to take it out.</p>`:'')+(c?.p.length>1?`<label>${R?'Up and Down change':'Sharps, flats, Up and Down change'}</label><div class="pcs">${c.p.map((q,i)=>`<button data-pi="${i}" aria-pressed="${i===ed.pi}">${R?LINE[R][Notation.level(q.st,R)]:noteName(Notation.midi(q))}</button>`).join('')}</div>`:'')+(c?fld('i-words','Words above this note',c.text||'',c.p.length>1?'placeholder="Such as Pick one"':'')+(c.p.length>1?SAY:''):'')+
   (c?`<div class="two"><div>${opt('i-dyn','Dynamic',c.dyn||'',[['','None'],...['ppp','pp','p','mp','mf','f','ff','fff'].map(q=>[q,q])])}</div><div>${opt('i-hair','Hairpin from here',hp?.[2]||'',[['','None'],['<','Crescendo'],['>','Decrescendo']])}</div></div>`+(hp?`<div class="acts"><button id="h-less" ${hp[1]>hp[0]?'':'disabled'}>Shorter</button><button id="h-more" ${hp[1]<N.length-1?'':'disabled'}>Longer</button></div>`:''):'')+
   opt('i-lines','Staff',R||5,L0.clef?[LINES5,...LINESR]:LINESR)+opt('i-heads','Noteheads',e.heads||'',[['','Ordinary'],['x',R?'Crosses: noises or taps':'Crosses: follow the shape, on any pitches']])+
   (fr?`<p>There's no pulse here, so these notes are in free time, spread across the seconds you give them.</p>`:`<div class="two"><div>${fld('i-meter','Time signature',e.meter)}</div><div>${fld('i-bars','Measures',e.fill||e.bars,'inputmode="numeric"')}</div></div>`)+`<label for="i-abc">As ABC text</label><textarea id="i-abc" autocapitalize="off" autocorrect="off" spellcheck="false">${esc(e.abc)}</textarea><p>A is an eighth note, A2 a quarter, z a rest. ^F sharp, _B flat, [CEG] a chord, (3ABc a triplet, !pp! a dynamic, !>! an accent, !fermata!, !&lt;(! to !&lt;)! a crescendo, "Pick one" words above.</p><div class="acts"><button id="i-match">Add staves to match in empty parts</button></div>`}
  if(e.type==='loop'){const m=meets(e,3600).filter(t=>t>.01),now=pulseAt(e.t);
   h+=(now?'':'<p>There\'s no pulse here to count against. Set one in the Pulse strip above the parts.</p>')+`<label>Pattern, in eighth notes</label><div class="pcs steps">${Array.from({length:e.steps},(_,i)=>`<button data-st="${i}" aria-pressed="${e.on.includes(i)}">${i+1}</button>`).join('')}</div>`+opt('i-steps','Loop length',e.steps,Array.from({length:14},(_,i)=>[i+3,i+3+' eighth notes']))+
   (lane(e.lane)?.kind==='perc'?linesOf(lane(e.lane))>1?fld('i-lev','Lines, in turn',e.notes.map(q=>arr(q).map(m=>LINE[linesOf(lane(e.lane))][hitLevel(m,linesOf(lane(e.lane)))]).join('+')).join(' '))+`<p>Write ${LINE[linesOf(lane(e.lane))].join(', ')}, or just the first letters.</p>`:'':fld('i-notes','Notes, in turn',e.notes.map(nn).join(' '),'autocapitalize="off" autocorrect="off" spellcheck="false"')+PLUS)+
   opt('i-groups','Groups',e.groups,[[1,'Everyone together'],[2,'2 groups'],[3,'3 groups'],[4,'4 groups']])+
   (e.groups<2?'':opt('i-mode','How they drift',e.mode,[['shift','Slip: wait an extra eighth note now and then'],['length','Unequal loops']])+
    (e.mode==='shift'?opt('i-every','Slip after',e.every,[1,2,3,4,6,8,12,16].map(n=>[n,n+(n>1?' times through':' time through')])):fld('i-lens','Loop length of each group',Array.from({length:e.groups},(_,g)=>Phase.loopLen(e,g)).join(' '),'inputmode="text"')))+
   opt('i-unfold','Unfolding',e.unfold,[['none','Whole pattern throughout'],['build','Build up, note by note'],['thin','Thin out, note by note'],['arch','Build, then thin']])+
   (e.groups<2?'':`<p>${m.length?`Back in sync after ${mm(m[0])}${m[1]?', then '+mm(m[1]):''}.`:'These loops take over an hour to meet.'}</p>${m.length&&m[0]<=total()-e.t&&Math.abs(m[0]-e.d)>.2?'<div class="acts"><button id="i-meet">End where they meet</button></div>':''}`)+`<h3>What players are told</h3><p>${Phase.words(e).map(esc).join('<br>')}</p>`}
  if(['sample','cue','note'].includes(e.type))h+=fld('i-text',e.type==='sample'?'What it is':'Text',e.text);
  if(e.type==='sample')h+=`<label for="i-file">Audio file</label><input type="file" id="i-file" accept="audio/*"><p>${e.file?'Loaded: '+esc(e.file)+'. ':''}Audio stays on this device only.</p>`+sl('i-gain','Level',e.gain,0,1,.05);
  if(e.type==='hold')h+=opt('i-shape','Shape',e.shape,[['swell','Swell'],['cresc','Grow'],['dim','Fade'],['flat','Even']]);
  if(e.type==='line')h+=opt('i-glide','Between pitches',e.steps?1:0,[[0,'Slide freely'],[1,"Step through the section's pitches"]]);
  if(e.type==='cloud')h+=sl('i-dens','Density: '+e.dens+' a second',e.dens,.1,12,.1)+opt('i-mark','Mark',e.mark,[['dot','Dots: short notes'],['dash','Dashes: brushed'],['x','Crosses: noise, key clicks']]);
  h+=`<div class="two"><div>${fld('i-t','Starts',tm(e.t),'inputmode="text"')}</div>${e.type==='cue'||e.type==='staff'&&!isFree(e)?'':`<div>${fld('i-d','Seconds',e.d,'inputmode="decimal"')}</div>`}</div>`;
  if(GOES.includes(e.type)&&secOf(e).s.open)h+=`<label class="tick"><input type="checkbox" id="i-go" ${e.go?'checked':''}> Keep going until the conductor moves on</label>`;
  if(e.type!=='cue')h+=opt('i-lane','Part',e.lane,S.lanes.map(l=>[l.id,esc(l.name)]));
  a.innerHTML=h+`<div class="acts">${e.type==='cue'?'':'<button id="hear">Hear it</button>'}<button id="dup">Duplicate</button><button id="del">Delete</button></div>`;
  live('i-text',v=>e.text=v);live('i-gain',v=>e.gain=+v);live('i-dens',v=>{e.dens=+v;document.querySelector('label[for=i-dens]').textContent=`Density: ${v} a second`});
  const E=()=>evs(sel?.id)||e;
  bind('i-notes',(v,x)=>{const n=parseNotes(v);if(n.length)E().notes=E().type==='chord'?[...new Set(n.flat())].sort((a,b)=>a-b):n;else say('Write notes like C4 E♭4 F#5');x.value=E().notes.map(nn).join(' ')});
  if(e.type==='chord')a.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>{act(()=>E().text=b.dataset.say);panel()});
  if(e.type==='staff')staffPanel(E);
  if(e.type==='loop'){const re=()=>setTimeout(()=>{const y=$('side').scrollTop;panel();$('side').scrollTop=y}),num=(id,k)=>bind(id,v=>{E()[k]=+v;re()});
   a.querySelector('.steps').onclick=x=>{const q=x.target.closest('button');if(!q)return;const i=+q.dataset.st,O=E();if(O.on.includes(i)&&O.on.length<2){say('Keep at least one note');return}act(()=>{const n=E();n.on=n.on.includes(i)?n.on.filter(z=>z!==i):[...n.on,i].sort((c,d)=>c-d)});re()};
   bind('i-steps',v=>{const n=E();n.steps=+v;n.on=n.on.filter(z=>z<n.steps);if(!n.on.length)n.on=[0];n.lens=[0,1,2,3].map(g=>n.steps+g);re()});
   num('i-groups','groups');num('i-every','every');bind('i-mode',v=>{E().mode=v;re()});bind('i-unfold',v=>{E().unfold=v;re()});
   bind('i-lev',v=>{const n=linesOf(lane(E().lane)),q=v.split(/[\s,]+/).map(w=>w.split('+').map(z=>LINE[n].findIndex(l=>l[0].toLowerCase()===z[0]?.toLowerCase())).filter(z=>z>=0).map(z=>HIT[n][z])).filter(w=>w.length).map(w=>w.length>1?w:w[0]);if(q.length)E().notes=q;else say('Write '+LINE[n].join(', '));re()});
   bind('i-lens',v=>{const q=v.split(/[^\d]+/).filter(Boolean).map(Number).filter(n=>n>1&&n<33);if(q.length)E().lens=[0,1,2,3].map(g=>q[g]??q.at(-1)+g-q.length+1);re()});
   if($('i-meet'))$('i-meet').onclick=()=>{act(()=>{const n=E();n.d=Math.round(meets(n,3600).filter(t=>t>.01)[0]*100)/100});re()}}
  bind('i-speed',v=>E().speed=+v);bind('i-shape',v=>E().shape=v);bind('i-glide',v=>E().steps=v==='1');bind('i-mark',v=>E().mark=v);bind('i-lane',v=>E().lane=v);
  bind('i-t',(v,x)=>{const n=secParse(v);if(n!=null)E().t=clamp(n+origin(E().t),0,total()-(E().d||0));x.value=tm(E().t)});bind('i-d',(v,x)=>{const n=secParse(v);if(n)delete E().go;if(n)E().d=clamp(n,1,total()-E().t);x.value=E().d});
  if($('i-go'))$('i-go').onchange=x=>{act(()=>{const n=E();if(x.target.checked)n.go=true;else{delete n.go;n.d=r1(Math.max(1,n.d*.8))}});repanel()};
  if($('i-file'))$('i-file').onchange=async x=>{const f=x.target.files[0];if(!f)return;const b=await f.arrayBuffer();try{const c=ctx(),q=await c.decodeAudioData(b.slice(0));bufs[e.id]=q;await idb('readwrite',s=>s.put(b,e.id)).catch(()=>say('Loaded for now, but this browser would not keep it'));act(()=>{const n=E();n.file=f.name;if(n.text==='Sample')n.text=f.name.replace(/\.\w+$/,'')});panel()}catch{say("That file wouldn't decode as audio")}};
  if($('hear'))$('hear').onclick=()=>{start(E().t,E())};
  $('dup').onclick=()=>{const n=JSON.parse(JSON.stringify(E()));n.id=uid();n.t=clamp(r1(n.t+(n.d||10)+1),0,Math.max(0,total()-n.d));if(bufs[e.id]){bufs[n.id]=bufs[e.id];idb('readonly',s=>s.get(e.id)).then(b=>b&&idb('readwrite',s=>s.put(b,n.id))).catch(()=>{})}act(()=>S.ev.push(n));sel={k:'ev',id:n.id};draw();panel()};$('del').onclick=del}
 if(sel.k==='sec'){const s=S.sections.find(s=>s.id===sel.id);if(!s){sel=null;a.hidden=true;return}const i=S.sections.indexOf(s),Q=()=>S.sections.find(q=>q.id===s.id);
  a.innerHTML=hd('Section')+`<div class="two"><div>${fld('s-name','Name',s.name)}</div><div>${fld('s-d',s.open?'Rough length':'Length',mm(s.d))}</div></div><label class="tick"><input type="checkbox" id="s-open" ${s.open?'checked':''}> Open: lasts until the conductor moves on</label>`+(s.open?'<p>Whatever reaches the end keeps going until the cue. The times after it start again from 0:00.</p>':'')+fld('s-note','Instruction to players',s.note)+`<label>Pulse</label><div class="acts tight"><button id="s-pulse">${esc(pulseText(s).replace(/^./,q=>q.toUpperCase()))}</button></div><label>Pitch field</label><div class="pcs">${PC.map((n,k)=>`<button data-pc="${k}" aria-pressed="${s.pcs.includes(k)}">${n}</button>`).join('')}</div>`+opt('s-col','Colour',s.col,['Vermilion','Yellow','Cobalt','Teal','Plum','Coral','Periwinkle','Lime'].map((n,k)=>[k,n]))+
  (i?`<details id="s-parts" ${s.starts?'open':''}><summary>Start parts at different times</summary><p>Seconds after the others, or a minus for early. This moves the section line for that part, not its music.</p><div class="names">${S.lanes.map(l=>`<label for="st-${esc(l.id)}">${esc(l.name)}</label><input id="st-${esc(l.id)}" value="${s.starts?.[l.id]||0}">`).join('')}</div><div class="acts"><button id="s-stag">One at a time</button><button id="s-tog">All together</button></div></details>`:'')+
  `<h3>Generate material</h3><p>Fills empty parts using this section's pitch field. Try another replaces only what was generated, never what you drew or changed.</p>`+opt('g-tex','Texture',gen.tex,[['still','Still: held tones'],['drift','Drifting: lines'],['cells','Cellular: boxed notes'],['swarm','Swarming: clouds'],['phase','Phasing: rhythms that slip in and out of sync'],['mix','Mixed']])+sl('g-den','Fullness',gen.den,.1,1,.05)+
  `<div class="acts"><button id="g-go" class="go">Generate</button><button id="g-again">Try another</button><button id="s-clear">Clear section</button></div><h3>Order</h3><div class="acts"><button id="s-l" ${i?'':'disabled'}>Earlier</button><button id="s-r" ${i<S.sections.length-1?'':'disabled'}>Later</button><button id="s-add">Add after</button><button id="s-dup">Duplicate</button><button id="s-zoom">Zoom to it</button><button id="s-play">Play from here</button><button id="s-del" ${S.sections.length>1?'':'disabled'}>Delete</button></div>`;
  live('s-name',v=>Q().name=v);live('s-note',v=>Q().note=v);
  bind('s-d',(v,x)=>{const n=secParse(v);if(n)resizeSec(s.id,clamp(Math.round(n),5,1200));x.value=mm(Q().d)});bind('s-col',v=>Q().col=+v);
  a.querySelector('.pcs').onclick=x=>{const b=x.target.closest('button');if(!b)return;const k=+b.dataset.pc,on=!Q().pcs.includes(k);act(()=>{const q=Q();q.pcs=on?[...q.pcs,k]:q.pcs.filter(z=>z!==k)});b.setAttribute('aria-pressed',on)};
  $('s-open').onchange=x=>{const on=x.target.checked;act(()=>{const q=Q();if(!on){delete q.open;return}q.open=true;for(const e of S.ev)if(inSec(e,secs()[i])&&reaches(e,.08))e.go=true;const z=secs()[i];if(i<S.sections.length-1&&!S.ev.some(e=>e.type==='cue'&&Math.abs(e.t-z.e)<1))S.ev.push({id:uid(),type:'cue',lane:'',t:z.e,d:0,text:''})});repanel()};
  const starts=f=>{act(()=>{const q=Q(),o={};for(const l of S.lanes){const v=f(l);if(v)o[l.id]=v}if(Object.keys(o).length)q.starts=o;else delete q.starts});repanel()};
  for(const l of S.lanes)if($('st-'+l.id))$('st-'+l.id).onchange=x=>{const v=parseFloat(x.target.value.replace('−','-'));if(!Number.isFinite(v)){say('Write a number of seconds, such as 8 or -5');repanel();return}const o=secs(),c=r1(clamp(v,-(o[i-1].s.d-1),s.d-1));starts(z=>z.id===l.id?c:Q().starts?.[z.id])};
  if(i){$('s-tog').onclick=()=>starts(()=>0);$('s-stag').onclick=()=>{const a=S.lanes.filter(l=>l.kind==='pitch').map(l=>l.id),gap=s.d*.5/Math.max(1,a.length-1);starts(l=>{const k=a.indexOf(l.id);return k>0?r1(k*gap):0})}}
  $('s-pulse').onclick=()=>{sel={k:'pulse',id:s.id,i:0};draw();panel()};
  $('g-tex').onchange=x=>gen.tex=x.target.value;$('g-den').oninput=x=>gen.den=+x.target.value;$('g-go').onclick=()=>generate(s.id);$('g-again').onclick=()=>generate(s.id,true);
  $('s-clear').onclick=()=>act(()=>{const o=secs()[i];S.ev=S.ev.filter(e=>!inSec(e,o))});
  const move=j=>act(()=>{const o=secs(),A=o[Math.min(i,j)],B=o[Math.max(i,j)];const at=S.ev.map(e=>secOf(e).i);S.ev.forEach((e,n)=>{if(at[n]===A.i)e.t=r1(e.t+B.s.d);else if(at[n]===B.i)e.t=r1(Math.max(0,e.t-A.s.d))});[S.sections[i],S.sections[j]]=[S.sections[j],S.sections[i]]});
  $('s-l').onclick=()=>{move(i-1);panel()};$('s-r').onclick=()=>{move(i+1);panel()};
  const ins=(n,copy)=>{act(()=>{const o=secs()[i],inS=S.ev.filter(e=>inSec(e,o)),later=S.ev.filter(e=>secOf(e).i>i);for(const e of later)e.t=r1(e.t+n.d);S.sections.splice(i+1,0,n);if(copy)for(const e of inS)S.ev.push({...JSON.parse(JSON.stringify(e)),id:uid(),t:r1(e.t+o.s.d)})});sel={k:'sec',id:n.id};draw();panel()};
  $('s-add').onclick=()=>ins({id:uid(),name:'New section',d:60,pulse:[{at:0,bpm:Q().pulse.at(-1).bpm}],pcs:[...Q().pcs],col:(Q().col+1)%8,note:''});$('s-dup').onclick=()=>ins({...JSON.parse(JSON.stringify(Q())),id:uid(),name:Q().name+' again'},true);
  $('s-zoom').onclick=()=>setLevel('section',secs()[i].t);$('s-play').onclick=()=>start(secs()[i].t);
  $('s-del').onclick=()=>{act(()=>{const o=secs()[i];const later=S.ev.filter(e=>secOf(e).i>i);S.ev=S.ev.filter(e=>!inSec(e,o));for(const e of later)e.t=r1(Math.max(0,e.t-o.s.d));S.sections.splice(i,1)});sel=null;draw();panel()}}
 if(sel.k==='lane'){const l=lane(sel.id);if(!l){sel=null;a.hidden=true;return}const Q=()=>lane(l.id),pit=l.kind==='pitch'||l.kind==='keys';
  a.innerHTML=hd('Part')+fld('l-name','Name',l.name)+fld('l-who','Who plays it',l.who)+fld('l-n','Players',l.players??'','inputmode="numeric"')+opt('l-kind','Kind',l.kind,[['pitch','Pitched'],['keys','Keyboard, mallets or plucked'],['perc','Unpitched percussion'],['voice','Voice'],['tape','Electronics']])+(pit?opt('l-clef','Clef',l.clef,[['treble','Treble'],['alto','Alto'],['bass','Bass']])+`<div class="two"><div>${fld('l-lo','Lowest note',noteName(l.lo))}</div><div>${fld('l-hi','Highest note',noteName(l.hi))}</div></div><p>Players may read at any octave. Keep the range to a tenth or so if beginners will play.</p>`:'')+(pit||l.kind==='perc'?opt('l-lines','Staves',linesOf(l),pit&&l.clef?[LINES5,...LINESR]:LINESR)+(pit?'<p>You can also change a single passage, in its own settings.</p>':''):'')+`<div class="acts"><button id="l-solo" class="go">${focus?'Show all parts':'Work on this part alone'}</button><button id="l-mute">${l.mute?'Unmute':'Mute'}</button><button id="l-split">Split into two</button><button id="l-add">Add staff below</button><button id="l-up" ${li(l.id)?'':'disabled'}>Move up</button><button id="l-dn" ${li(l.id)<S.lanes.length-1?'':'disabled'}>Move down</button><button id="l-del" ${S.lanes.length>1?'':'disabled'}>Delete</button></div>`;
  live('l-name',v=>Q().name=v);live('l-who',v=>Q().who=v);bind('l-n',(v,x)=>{const n=parseInt(v,10);Q().players=n>=0?n:undefined;x.value=Q().players??''});bind('l-kind',v=>{Q().kind=v;if((v==='pitch'||v==='keys')&&!Q().clef)Q().clef='treble';setTimeout(panel)});bind('l-clef',v=>Q().clef=v);bind('l-lines',v=>{const q=Q(),to=+v;for(const e of S.ev)if(e.type==='staff'&&e.lane===q.id&&!e.lines)reline(e,q,to);if(to===(q.clef?5:1))delete q.lines;else q.lines=to;for(const e of S.ev)if(e.lane===q.id&&e.lines===to)delete e.lines});
  const nb=(id,k)=>bind(id,(v,x)=>{const n=parseNotes(v).flat()[0],q=Q();if(n&&(k==='lo'?n<q.hi:n>q.lo))q[k]=n;else say('Write a note like C4, with the lowest below the highest');x.value=noteName(q[k])});nb('l-lo','lo');nb('l-hi','hi');
  $('l-solo').onclick=()=>{setFocus(focus?'':grp(Q()));panel()};$('l-mute').onclick=()=>{act(()=>Q().mute=!Q().mute);panel()};$('l-add').onclick=()=>addLane(li(l.id)+1);
  $('l-split').onclick=()=>{act(()=>{const q=Q(),keys=q.kind==='keys',g=grp(q),n=JSON.parse(JSON.stringify(q)),used=S.lanes.filter(x=>grp(x)===g).length;q.grp=n.grp=g;n.id=uid();
    if(keys&&used===1){const b=q.name;q.name=b+' RH';n.name=b+' LH';n.clef='bass';n.lo=36;n.hi=60}else{const m=q.name.match(/^(.*?)([a-y])$/),b=used>1&&m?m[1]:q.name;if(used===1)q.name=b+'a';n.name=b+String.fromCharCode(97+used)}
    if(q.players>1){n.players=Math.floor(q.players/2);q.players-=n.players}S.lanes.splice(Math.max(...S.lanes.map((x,i)=>grp(x)===g?i:-1))+1,0,n)});panel()};
  const mv=d=>{act(()=>{const i=li(l.id);[S.lanes[i],S.lanes[i+d]]=[S.lanes[i+d],S.lanes[i]]});panel()};$('l-up').onclick=()=>mv(-1);$('l-dn').onclick=()=>mv(1);
  $('l-del').onclick=()=>{act(()=>{S.ev=S.ev.filter(e=>e.lane!==l.id);S.lanes=S.lanes.filter(q=>q.id!==l.id)});sel=null;draw();panel()}}
 if(sel.k==='piece'){const c=check();
  a.innerHTML=hd('Piece')+fld('p-title','Title',S.title)+fld('p-by','Composer',S.by)+`<p>${heads()?heads()+' players across the parts. Tap a part name to change its count.':''}</p>`+
  `<div class="acts"><button id="p-roll">New realisation</button></div><p>A new realisation scatters the clouds and cells differently. The score's instructions stay the same.</p>
  <h3>Parts and instruments</h3><p>List instruments with commas, such as Clarinet, Alto sax, Viola. Exported parts then come out in the right key and clef.</p><div class="names">${S.lanes.map(l=>`<input id="n-${esc(l.id)}" aria-label="Name of ${esc(l.name)}" value="${esc(l.name)}"><input id="w-${esc(l.id)}" aria-label="Instruments for ${esc(l.name)}" placeholder="Instruments" value="${esc(l.who)}">`).join('')}</div>
  <h3>Saved versions</h3><p>Your piece saves as you go. Save a version before you try something drastic.</p><div class="two"><input id="v-name" aria-label="Version name" placeholder="Name, if you like"><div class="acts tight"><button id="v-save">Save a version</button></div></div>${vers().length?`<ul class="rows">${vers().map(q=>`<li><span>${esc(q.title)}<small>${when(q.updated)}</small></span><button data-back="${esc(q.id)}">Go back to this</button><button data-vdel="${esc(q.id)}">Delete</button></li>`).join('')}</ul>`:''}
  ${repoBox()}
  <h3>Check for players</h3>${c.length?`<ul class="chk">${c.map((q,i)=>`<li><button data-c="${i}">${esc(q.m)}</button></li>`).join('')}</ul>`:'<p>Nothing to flag.</p>'}
  <h3>Take it away</h3>${dl?opt('p-which','PDF of',prt.which,[['','Full score, in concert pitch'],['*','Every part, in one file'],...groups().map(q=>[q.id,esc(q.name)])])+`<div id="p-rd" ${prt.which?'':'hidden'}>${opt('p-read','Written for',prt.read,[['auto','The instruments listed for each part'],...Notation.READ.map(q=>[q.id,q.label])])}${opt('p-oct','Octave',prt.oct,[['auto','Choose one that fits the clef'],[0,'Exact transposition'],[1,'One octave higher'],[-1,'One octave lower']])}</div><label class="tick"><input type="checkbox" id="p-hide" ${prt.hide?'checked':''}> Leave out staves that rest for a whole line</label>`:''}<div class="acts">${dl?'<button id="p-pdf" class="go">Make PDF</button><button id="p-svg">Drawing as SVG</button><button id="p-json">Save to a file</button>':''}<button id="p-md">Copy timing sheet</button></div><textarea id="p-out" readonly hidden aria-label="Timing sheet"></textarea>
`;
  live('p-title',v=>S.title=v);live('p-by',v=>S.by=v);
  bindRepo();
  for(const l of S.lanes){live('n-'+l.id,v=>lane(l.id).name=v);live('w-'+l.id,v=>lane(l.id).who=v)}
  $('v-save').onclick=()=>{const n=$('v-name').value.trim()||'Version '+(vers().length+1);Lib.put({id:uid()+uid(),kind:'version',of:cur,title:n,updated:Date.now(),len:total(),json:JSON.stringify(S)});say('Saved as '+n);repanel()};
  a.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>{const q=Lib.get(b.dataset.back);act(()=>S=Upgrade.run(JSON.parse(q.json)));repanel();say('Back to '+q.title+'. Undo returns to where you were')});
  a.querySelectorAll('[data-vdel]').forEach(b=>b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Delete it?';return}Lib.del(b.dataset.vdel);repanel()});
  $('p-roll').onclick=()=>{act(()=>S.seed=1+Math.floor(Math.random()*9999));say('Realisation '+S.seed)};
  a.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const q=c[b.dataset.c];pos=q.t;if(q.id)sel={k:'ev',id:q.id};setLevel(q.id?'notes':'section',q.t,60);if(q.id)panel()});
  $('p-md').onclick=async()=>{const m=sheet();try{await navigator.clipboard.writeText(m);say('Timing sheet copied as Markdown')}catch{$('p-out').hidden=false;$('p-out').value=m;$('p-out').select()}};
  if(dl){$('p-which').onchange=x=>{prt.which=x.target.value;$('p-rd').hidden=!prt.which};$('p-read').onchange=x=>prt.read=x.target.value;$('p-oct').onchange=x=>prt.oct=x.target.value;$('p-hide').onchange=x=>prt.hide=x.target.checked;$('p-json').onclick=()=>out('json',Format.text(S));$('p-svg').onclick=async()=>{await Engrave.load();out('svg',longSvg())};$('p-pdf').onclick=pdf}}
 $('x').onclick=()=>{if(mark0)done();sel=null;draw();panel()}};
/* ---------- note entry ---------- */
const ed={id:'',i:-1,chord:false,pi:0,len:24,dot:false,trip:0};
const noteIcon=n=>`<svg viewBox="0 0 16 24" width="14" height="22" aria-hidden="true"><ellipse cx="6" cy="19" rx="4.500" ry="3" fill="${n>=48?'none':'currentColor'}" stroke="currentColor" stroke-width="1.800"/>${n<96?'<path d="M10.500 18V3" stroke="currentColor" stroke-width="1.600"/>':''}${n<24?'<path d="M10.500 3c0 4 4 4 3.500 9" fill="none" stroke="currentColor" stroke-width="1.600"/>':''}${n<12?'<path d="M10.500 8c0 4 4 4 3.500 9" fill="none" stroke="currentColor" stroke-width="1.600"/>':''}</svg>`;
const staffPanel=E=>{const v=$('ed'),e=E(),L=lane(e.lane),g=11,H=176,bot=112,R=rough(e,L),clef=R?'treble':L.clef,{n:N}=score(e),tp=60/72/24,x0=58,used=N.reduce((a,n)=>a+n.len,0),M=mt(e).bar,fill=Math.max(e.fill,Math.floor(used/M)+1),me={...e,t:0,fix:tp,free:isFree(e),fill,bars:fill,d:fill*M*tp},p=Engrave.on?makeMap(14,[L],[me],me.d,g):TimeMap.line(me.d,34/(24*tp)),X=q=>x0+p.x(q*tp),W=X(fill*M)+24;
 v.setAttribute('width',W);v.setAttribute('height',H);v.innerHTML=`<rect width="${W}" height="${H}" fill="transparent"/>`+(R?'':gl(clef,6,bot,g/250,'var(--ink)'))+staffArt(me,p,SCR,x0,bot,L,'var(--ink)',{g,clef,bare:1,sel:ed.i,fill});
 const box=v.parentElement;box.scrollLeft=Math.max(0,(ed.i>=0&&N[ed.i]?X(N.slice(0,ed.i).reduce((a,n)=>a+n.len,0)):X(used))-box.clientWidth*.6);
 const redo=()=>{const a=$('side'),y=a.scrollTop;panel();a.scrollTop=y};
 const edit=f=>{act(()=>{const q=E(),n=Notation.parse(q.abc,mt(q).bar);f(n);Notation.setHairpins(n,Notation.hairpins(n));q.abc=Notation.write(n,mt(q).bar);fixStaff(q)});redo()};
 const size=()=>ed.trip?ed.len*2/3:ed.dot?ed.len*1.500:ed.len;
 const push=(n,p)=>{const q={p,len:size()};if(ed.trip){q.trip=ed.trip===3?1:2;ed.trip--}n.push(q);ed.i=n.length-1};
 v.onclick=x=>{const b=v.getBoundingClientRect(),X=x.clientX-b.left,Y=x.clientY-b.top,at=q=>x0+p.x(q*tp);let t=0,hit=-1;N.forEach((n,i)=>{const nx=at(t),w=Math.max(12,Math.min(20,(at(t+n.len)-nx)/2));if(Math.abs(X-nx)<w)hit=i;t+=n.len});
  const sy=BOT[clef]+Math.round((bot-Y)/(g/2)),st=R?Notation.LINES[R][Notation.level(sy,R)]:sy;if(hit>=0&&ed.chord&&R!==1){ed.i=hit;edit(n=>{const q=n[hit],z=clamp(st,14,56),k=q.p.findIndex(w=>w.st===z);if(k>=0){if(q.p.length>1)q.p.splice(k,1);ed.pi=0}else if(q.p.length<8){q.p.push({st:z,ac:0});q.p.sort((a,b)=>a.st-b.st);ed.pi=q.p.findIndex(w=>w.st===z);if(q.p.length===2&&!q.text&&L.kind!=='keys'&&L.kind!=='perc'&&!n.some(w=>/pick/i.test(w.text||'')))q.text='Pick one'}});return}
  if(hit>=0){ed.pi=Math.max(0,N[hit].p.reduce((a,w,k)=>Math.abs(w.st-st)<Math.abs((N[hit].p[a]?.st??99)-st)?k:a,0));ed.i=hit;const q=N[hit],nom=q.trip?q.len*1.500:q.len;ed.dot=[72,36,18].includes(nom);ed.len=ed.dot?nom/1.500:[96,48,24,12,6].includes(nom)?nom:ed.len;ed.trip=0;redo();return}
  const M=mt(E()).bar;edit(n=>{let ac=0,t=0;const bar=Math.floor(used/M);for(const q of n){if(Math.floor(t/M)===bar)for(const z of q.p)if(z.st===st)ac=z.ac;t+=q.len}ed.pi=0;push(n,[{st:clamp(st,14,56),ac:R?0:ac}])})};
 document.querySelector('.keys').onclick=x=>{const b=x.target.closest('button');if(!b)return;const i=ed.i;
  if(b.dataset.len){if(ed.trip===3&&N[i]?.trip)ed.trip=0;ed.len=+b.dataset.len;ed.dot=false;if(N[i]&&!N[i].trip)edit(n=>n[i].len=ed.len);else redo();return}
  const k=b.dataset.e;if(k==='dot'){ed.dot=!ed.dot;ed.trip=0;if(N[i]&&!N[i].trip&&ed.len<96)edit(n=>n[i].len=ed.dot?ed.len*1.500:ed.len);else redo();return}
  if(k==='chord'){ed.chord=!ed.chord;redo();return}
  if(k==='trip'){ed.trip=ed.trip?0:3;ed.dot=false;redo();return}
  if(k==='rest'){edit(n=>push(n,[]));return}
  if(k==='del'){edit(n=>{const j=n[i]?i:n.length-1,q=n[j];if(q.trip){let a=j;while(a>0&&n[a].trip!==1)a--;let z=a+1;while(n[z]?.trip===2)z++;n.splice(a,z-a);ed.i=a-1}else{n.splice(j,1);ed.i=j-1}ed.trip=0});return}
  if(!N[i])return;edit(n=>{const q=n[i];if(k==='tie')q.tie=!q.tie;if(k==='stac')q.stac=!q.stac;if(k==='acc')q.acc=!q.acc;if(k==='ten')q.ten=!q.ten;if(k==='fer')q.fer=!q.fer;const w=q.p[ed.pi]||q.p[0];for(const z of w?[w]:[]){if(k==='flat')z.ac=-1;if(k==='nat')z.ac=0;if(k==='sharp')z.ac=1;if(k==='up'||k==='down'){z.st=R?Notation.LINES[R][clamp(Notation.level(z.st,R)+(k==='up'?1:-1),0,R-1)]:clamp(z.st+(k==='up'?1:-1),14,56);z.ac=0}}if(q.p.length>1){q.p=q.p.sort((a,b)=>a.st-b.st).filter((z,j)=>!j||z.st!==q.p[j-1].st);ed.pi=Math.max(0,q.p.indexOf(w))}})};
 const words=v=>{edit(n=>{if(n[ed.i])n[ed.i].text=v.replace(/"/g,'').trim()})};if($('i-words'))$('i-words').onchange=x=>words(x.target.value);document.querySelectorAll('#side [data-say]').forEach(b=>b.onclick=()=>words(b.dataset.say));document.querySelectorAll('#side [data-pi]').forEach(b=>b.onclick=()=>{ed.pi=+b.dataset.pi;redo()});
 bind('i-dyn',q=>{const y=E(),n=Notation.parse(y.abc,mt(y).bar);if(n[ed.i]){n[ed.i].dyn=q;y.abc=Notation.write(n,mt(y).bar)}setTimeout(redo)});
 /* a new hairpin runs to the next dynamic, or to the end of the measure */
 const hair=f=>edit(n=>{const l=Notation.hairpins(n),i=ed.i,q=f(l.find(q=>q[0]===i),n);Notation.setHairpins(n,[...l.filter(w=>w[0]!==i).map(w=>q&&w[0]<i&&w[1]>=i?[w[0],i-1,w[2]]:w).filter(w=>!q||w[1]<q[0]||w[0]>q[1]),...(q?[q]:[])].sort((a,b)=>a[0]-b[0]))});
 if($('i-hair'))$('i-hair').onchange=x=>{const w=x.target.value;hair((q,n)=>{if(!w)return null;if(q)return[q[0],q[1],w];let t=0;const at=n.map(z=>{const a=t;t+=z.len;return a}),i=ed.i,d=n.findIndex((z,j)=>j>i&&z.dyn);if(d>0)return[i,d,w];let b=i;while(b<n.length-1&&Math.floor(at[b+1]/M)===Math.floor(at[i]/M))b++;return[i,b===i&&i<n.length-1?i+1:b,w]})};
 if($('h-less'))$('h-less').onclick=()=>hair(q=>[q[0],Math.max(q[0],q[1]-1),q[2]]);if($('h-more'))$('h-more').onclick=()=>hair((q,n)=>[q[0],Math.min(n.length-1,q[1]+1),q[2]]);
 bind('i-lines',v=>{const y=E(),to=+v;reline(y,L,to);if(to===linesOf(L))delete y.lines;else y.lines=to;setTimeout(redo)});bind('i-heads',v=>{if(v)E().heads=v;else delete E().heads;setTimeout(redo)});
 bind('i-abc',q=>{const y=E(),n=Notation.parse(q,mt(y).bar);y.abc=q.trim();ed.i=-1;fixStaff(y);if(n.bad.length)say('Skipped what I don\'t read: '+n.bad.join(' '));setTimeout(redo)});
 bind('i-meter',q=>{if(Notation.meter(q)){const y=E(),n=Notation.parse(y.abc,mt(y).bar);y.meter=q;y.abc=Notation.write(n,mt(y).bar);fixStaff(y)}else say('Write a time signature like 4/4 or 7/8');setTimeout(redo)});
 bind('i-bars',q=>{const n=Math.round(+q);if(n>0&&n<200){const y=E();y.bars=n;fixStaff(y);if(y.fill>n)say('There are notes beyond that measure')}setTimeout(redo)});
 $('i-match').onclick=()=>{const y=E(),em=S.lanes.filter(l=>l.id!==y.lane&&(l.kind==='pitch')&&!S.ev.some(q=>q.lane===l.id&&q.t<y.t+y.d&&q.t+q.d>y.t));if(!em.length){say('No pitched part is empty here');return}act(()=>{for(const l of em)S.ev.push(fixStaff({id:uid(),type:'staff',lane:l.id,t:y.t,d:y.d,abc:'',meter:y.meter,bars:y.fill}))});say(em.length+(em.length>1?' staves':' staff')+' added')}};
const del=()=>{if(sel?.k!=='ev')return;act(()=>S.ev=S.ev.filter(e=>e.id!==sel.id));sel=null;draw();panel()};

const prt={which:'',read:'auto',oct:'auto',hide:true};

/* ---------- generate ---------- */
const gen={tex:'mix',den:.5};
/* Draft material for one section. Skips parts that already have something, and any not in ids. */
const material=(o0,tex,den,ids,beat)=>{const o=o0;const r=Math.random,add=[];
 /* loops need the shared pulse. Asking for loops, or starting a draft, sets one if the section has none. */
 if((beat||tex==='phase')&&!o.s.pulse.some(q=>q.bpm)&&(tex==='phase'||tex==='mix'))o.s.pulse=[{at:0,bpm:beat||[60,72,80,88,96,108][Math.floor(r()*6)]}];const gs=[6,7,8,8,9,10,12][Math.floor(r()*7)];for(const L of S.lanes){if(L.kind==='voice'||ids&&!ids.includes(L.id))continue;const o=laneSecs(L.id)[o0.i];if(S.ev.some(e=>e.lane===L.id&&e.t<o.e&&e.t+e.d>o.t))continue;
  let t=o.t+r()*o.s.d*.3*(1.200-den);while(t<o.e-4){const sp=o.s.d*(.15+r()*.4)*(.5+den*.7),d=Math.min(sp,o.e-t);if(d<Math.max(4,o.s.d*.09))break;
   const tx=tex==='mix'?['still','drift','cells','swarm','phase'][Math.floor(r()*5)]:tex;let ty={still:'hold',drift:r()<.7?'line':'hold',cells:'cell',swarm:'cloud',phase:'loop'}[tx];
   if(ty==='loop'&&!pulseAt(t))ty='cell';if(ty==='hold'&&L.kind==='pitch'&&r()<.25)ty='chord';if(L.kind==='perc'&&ty!=='loop')ty='cloud';if(L.kind==='tape'&&(ty==='cell'||ty==='loop'))ty='hold';if(L.kind==='keys'&&(ty==='line'||ty==='hold'))ty=['cloud','cell','chord','chord'][Math.floor(r()*4)];
   const e={id:uid(),type:ty,lane:L.id,t:r1(t),d:r1(d)};
   if(ty==='chord')Object.assign(e,{notes:voicing(o.s,L,3+Math.floor(r()*2),r()*.8),text:L.kind==='keys'?'':'Pick one',shape:['swell','dim','flat'][Math.floor(r()*3)]});
   if(ty==='hold')Object.assign(e,{y:.15+r()*.7,shape:['swell','swell','cresc','dim'][Math.floor(r()*4)]});
   if(ty==='line'){const k=3+Math.floor(r()*5);let v=.2+r()*.6;e.pts=Array.from({length:k+1},(_,i)=>{v=clamp(v+(r()-.5)*.55,.08,.92);return[Math.round(i/k*1000)/1000,Math.round(v*1000)/1000]})}
   if(ty==='cloud'){const c=.25+r()*.5,w=.15+r()*.3;Object.assign(e,{y0:clamp(c-w,.05,.8),y1:clamp(c+w,.2,.95),dens:Math.round((.3+den*(tx==='swarm'?5:1.500)*r())*10)/10,mark:L.kind==='perc'?'x':r()<.7?'dot':'dash'})}
   if(ty==='cell')Object.assign(e,{notes:field(o.s,L,3+Math.floor(r()*4),r),speed:[.4,1,1,2][Math.floor(r()*4)],text:['Any order','In order, own time','With long silences'][Math.floor(r()*3)]});
   if(ty==='loop'){e.t=Tempo.snap(spans(),e.t,true);if(o.e-e.t<4)break;e.d=Math.min(e.d,r1(o.e-e.t-.05));const k=2+Math.floor(r()*3+den),ln=[0,1,2,3].map(g=>gs+g);Object.assign(e,{steps:gs,on:Phase.euclid(Math.min(k,gs-1),gs),notes:field(o.s,L,2+Math.floor(r()*4),r),groups:clamp(Math.floor((L.players||6)/2),1,2+Math.floor(r()*2)),mode:r()<.5?'shift':'length',every:[1,2,2,4][Math.floor(r()*4)],lens:ln,unfold:['none','build','thin','arch'][Math.floor(r()*4)]});
    const M=meets(e,o.e-e.t-.05).filter(x=>x>8);if(M.length)e.d=(q=>Math.round(q*100)/100)(M.reduce((a,x)=>Math.abs(x-d)<Math.abs(a-d)?x:a))}
   add.push(e);t=Math.max(t,e.t)+e.d+o.s.d*(1-den)*(.1+r()*.35)}}
 for(const e of add){e.gen=1;if(reaches(e))e.go=true}return add};
const inSec=(e,o)=>secOf(e).s.id===o.s.id;
const generate=(id,again)=>{const o=secs().find(o=>o.s.id===id);let n=0;act(()=>{if(again)S.ev=S.ev.filter(e=>!(e.gen&&inSec(e,o)));const a=material(o,gen.tex,gen.den);n=a.length;S.ev.push(...a)});say(n?n+' ideas added':'Every part already has something of yours here')};

/* ---------- check, timing sheet ---------- */
const vers=()=>Lib.all('version').filter(q=>q.of===cur);
const when=t=>{const d=new Date(t),n=new Date;return(d.toDateString()===n.toDateString()?'Today':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:d.getFullYear()===n.getFullYear()?undefined:'numeric'}))+', '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})};
const repanel=()=>{const a=$('side'),y=a.scrollTop;panel();a.scrollTop=y};
const heads=()=>S.lanes.reduce((a,l)=>a+(l.players||0),0);
const check=()=>{const o=[],pu=S.ev.filter(e=>(e.type==='loop'||e.type==='staff')&&lane(e.lane)).sort((a,b)=>a.t-b.t),cn=S.ev.filter(e=>e.type==='cue');
 for(const q of secs()){if(!cn.some(c=>Math.abs(c.t-q.t)<4))o.push({t:q.t,m:`${q.s.name} starts at ${tm(q.t)} with no conductor cue.`});if(!q.s.pcs.length)o.push({t:q.t,m:`${q.s.name} has no pitches in its field.`})}
 for(const e of pu){const L=lane(e.lane);if(e.type==='loop'&&L.players&&e.groups>1&&L.players/e.groups<2)o.push({t:e.t,id:e.id,m:`The ${L.name} loop at ${tm(e.t)} splits ${L.players} player${L.players>1?'s':''} into ${e.groups} groups, so someone counts alone.`});
  const what=`The ${L.name} ${e.type==='loop'?'loop':'staff'} at ${tm(e.t)}`,on=pulseAt(e.t),cut=spans().find(q=>q.t>e.t+.01&&q.t<e.t+e.d-.3&&q.bpm!==on);if(e.type==='loop'&&!on)o.push({t:e.t,id:e.id,m:what+' has no pulse to count against.'});else if(cut&&!cut.bpm)o.push({t:cut.t,id:e.id,m:what+` is still going when the pulse stops at ${tm(cut.t)}.`});else if(cut&&!on)o.push({t:cut.t,id:e.id,m:what+` is in free time, but a pulse starts under it at ${tm(cut.t)}.`})}
 for(const e of S.ev){const q=e.type==='cue'||!lane(e.lane)?null:secOf(e);if(q?.s.open&&!e.go&&e.t+e.d>q.e+.5)o.push({t:e.t,id:e.id,m:`Something in ${lane(e.lane).name} runs past the end of ${q.s.name}, which has no fixed length.`})}
 for(const e of S.ev.filter(e=>e.type==='staff'&&lane(e.lane)&&pulseAt(e.t))){const f=ticks(e);let t=0;for(const n of score(e).n){const at=e.t+f(t);t+=n.len;if(!n.fer)continue;const ls=S.ev.filter(x=>x!==e&&['staff','loop'].includes(x.type)&&lane(x.lane)&&x.t<at+.05&&x.t+x.d>at+.05).filter(x=>{if(x.type==='loop')return true;const g=ticks(x);let u=0;return!score(x).n.some(m=>{const a=x.t+g(u);u+=m.len;return m.fer&&a<e.t+f(t)&&x.t+g(u)>at})});if(ls.length)o.push({t:at,id:e.id,m:`The fermata in ${lane(e.lane).name} at ${tm(at)} stops the pulse, but ${lane(ls[0].lane).name} is still counting.`})}}
 for(const e of S.ev){if(e.type==='poem'){const w=e.text.split(/\s+/).filter(Boolean).length/e.d;if(w>2.500)o.push({t:e.t,id:e.id,m:`Poem line at ${tm(e.t)} needs ${r1(w)} words a second. Relaxed speech is nearer 2.`});
   const b=S.ev.filter(x=>x.id!==e.id&&!['cue','note','poem'].includes(x.type)&&x.t<e.t+e.d&&x.t+x.d>e.t&&!lane(x.lane)?.mute),n=new Set(b.map(x=>x.lane)).size;if(n>=4)o.push({t:e.t,id:e.id,m:`${n} parts are playing under the poem line at ${tm(e.t)}. The words may not carry.`})}
  const L=lane(e.lane),ms=e.type==='cell'||e.type==='chord'?e.notes.flat():e.type==='staff'&&L?.clef&&!rough(e,L)?score(e).n.flatMap(n=>n.p.map(Notation.midi)):[];if(L&&ms.some(m=>m<L.lo||m>L.hi))o.push({t:e.t,id:e.id,m:`The ${L.name} ${e.type==='staff'?'staff':e.type} at ${tm(e.t)} goes outside the part's range.`})}
 for(const L of S.lanes){if(!['pitch','perc'].includes(L.kind))continue;let t=0,g=0,at=0;for(const e of[...S.ev.filter(e=>e.lane===L.id).sort((a,b)=>a.t-b.t),{t:total(),d:0}]){if(e.t-t>g)g=e.t-t,at=t;t=Math.max(t,e.t+e.d)}if(g>120)o.push({t:at,m:`${L.name} rests for ${mm(g)} from ${tm(at)}. That's long for a group to sit out.`})}
 return o.sort((a,b)=>a.t-b.t)};
const partStarts=q=>{const a=S.lanes.map(l=>[l,laneSecs(l.id)[q.i].t-q.t]).filter(z=>Math.abs(z[1])>.05);return q.i&&a.length?'Starts apart: '+a.map(([l,d])=>`${l.name} ${r1(Math.abs(d))} s ${d<0?'early':'late'}`).join(', ')+'\n\n':''};
const cell=s=>String(s||'').replace(/\n/g,' / ').replace(/\|/g,'\\|');
const sheet=()=>{let m=`# ${S.title}\n\n${S.by?S.by+'. ':''}Duration ${long_()}\n\n## Parts\n\n`+S.lanes.map(l=>`- **${l.name}**: ${l.who||'open'}${l.players?', '+l.players+(l.players>1?' players':' player'):''}${l.kind==='pitch'||l.kind==='keys'?`, ${l.clef} clef, ${noteName(l.lo)} to ${noteName(l.hi)}`:''}`).join('\n')+'\n';
 for(const q of secs()){m+=`\n## ${q.s.name} (${q.s.open?`from ${tm(q.t)}, about ${mm(q.s.d)}, until the conductor moves on`:`${tm(q.t)} to ${tm(q.e,q.t)}`})\n\n${partStarts(q)}${q.s.note?q.s.note+'\n\n':''}Pulse: ${pulseText(q.s)}${q.s.pulse.some(p=>p.bpm)?' (quarter notes)':''}. Pitch field: ${q.s.pcs.slice().sort((a,b)=>a-b).map(k=>PC[k]).join(' ')||'none'}\n\n| Time | Length | Part | Event |\n|---|---|---|---|\n`;
  for(const e of S.ev.filter(e=>e.t>=q.t&&e.t<q.e).sort((a,b)=>a.t-b.t))m+=`| ${tm(e.t)} | ${e.go?'until the cue':e.d?Math.round(e.d)+' s':''} | ${cell(lane(e.lane)?.name||'Conductor')} | ${nm[e.type]}${e.type==='cell'||e.type==='chord'?': '+e.notes.map(nn).join(' ')+(e.text?', '+cell(e.text):''):e.type==='loop'?`: ${e.steps} eighth notes, playing on ${e.on.map(i=>i+1).join(' ')}, ${e.notes.map(nn).join(' ')}. ${Phase.words(e).join('. ').replace(/\.\./g,'.')}`:e.type==='staff'?`: ${rough(e)>1?rough(e)+' lines, ':''}${isFree(e)?'free time':`${e.meter}, ${e.fill||e.bars} measures`}. ABC (L:1/8): ${cell(e.abc)||'rests'}`:e.text?': '+cell(e.text):''} |\n`}
 return m};

/* ---------- export ---------- */
const fn=(x,sfx='')=>(S.title.replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'sketch')+sfx+'.'+x;
const out=async(x,d,sfx)=>{try{await dl.save({filename:fn(x,sfx),data:d});return true}catch(e){if(e?.code!=='declined')say("This view couldn't save the file");return false}};
const FF='font-family="Helvetica Neue,Arial,sans-serif"';
const longSvg=()=>plainly(()=>{const p=makeMap(10,S.lanes),W=Math.ceil(p.W),H=S.lanes.length*LH;return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W+120} ${H+84}" width="${W+120}" height="${H+84}" ${FF}><rect width="100%" height="100%" fill="#fff"/>${S.lanes.map((l,i)=>txt(4,84+i*LH+20,l.name,'font-size="14" font-weight="700"')).join('')}<g transform="translate(110 0)">${ruler(p,PRN)}<g transform="translate(0 84)">${art(p,PRN)}</g></g></svg>`});
/* Draw with only some staves, then put the piece back */
const only=(ids,f)=>{const full=S;S={...full,lanes:full.lanes.filter(l=>ids.includes(l.id)),ev:full.ev.filter(e=>e.type==='cue'||ids.includes(e.lane))};try{return f()}finally{S=full}};
const wrap=(t,n)=>{const a=[''];for(const w of String(t).split(' '))(a.at(-1)+w).length>n?a.push(w):a[a.length-1]+=(a.at(-1)?' ':'')+w;return a};
const PW=1800,PH=1273,M=60,LW=130;
const pages=(...a)=>plainly(()=>pages0(...a));
const pages0=(which='',read='',oct='auto',hide=true)=>which&&which!=='*'&&read==='auto'?forWho(which).flatMap(q=>pages1(which,q.id,oct,hide,q.names)):pages1(which,read,oct,hide);
const forWho=g=>{const q=Notation.instruments(groups().find(q=>q.id===g).ls.map(l=>l.who).join(','));return q.length?q:[{id:'',names:[]}]};
const pages1=(which,read,oct,hide,names)=>which==='*'?groups().filter(q=>q.ls.some(l=>S.ev.some(e=>e.lane===l.id))).flatMap(q=>pages0(q.id,read,oct,hide)):which?only(groups().find(q=>q.id===which).ls.map(l=>l.id),()=>sheets(true,read,oct,hide,names)):sheets(false,'','auto',hide);
/* Where each line of the score ends: as much as fits, at a barline, and never through a box */
const breaks=(W,m)=>{const T=total(),out=[],st=S.ev.filter(e=>e.type==='staff').map(e=>{const f=ticks(e),B=lm(e).bar;return{e,ts:Array.from({length:barsIn(e)+1},(_,i)=>e.t+f(i*B))}});let a=0;
 while(a<T-.01&&out.length<600){const xa=m.edge(a);let z=T;if(m.W-xa>W)for(let i=0;i<12;i++){if(!i)z=m.t(xa+W);const was=z,q=st.find(q=>q.e.t<z-.01&&q.e.t+q.e.d>z+.01);
   if(q){let n=q.ts.findLastIndex(t=>t<=z+.01);while(n>0&&m.edge(q.ts[n])>xa+W+.5)n--;const t=q.ts[Math.max(0,n)];z=t>a+.05?t:Math.min(T,q.ts.find(t=>t>a+.05)??T)}
   const c=S.ev.filter(e=>{const w=boxNeed(e,lane(e.lane));return w&&e.t>a+(z-a)*.35&&e.t<z-.01&&m.x(e.t)+Math.min(w-20,m.w(e.t,e.d))>m.edge(z)+1}).map(e=>e.t);if(c.length)z=Math.min(...c);if(z===was)break}
  if(z<=a+.01)z=Math.min(T,m.t(xa+W));out.push([a,z]);a=z}return out};
const sheets=(one,read,oct,hide,ins=[])=>{const pg=[],n=S.lanes.length,k=one?(n>3?1.150:1.500):((two,full)=>two>=.62?Math.min(1.100,two):Math.min(1,full))((PH-110)/(2*(n*LH+84)+44),(PH-110)/(n*LH+84)),W=(PW-2*M)/k-LW,SY=one?45:Math.round(clamp(75/(k/.8),45,90)),name=S.lanes.map(l=>l.name).join(', '),rd=Notation.READ.find(q=>q.id===read);
 const V=l=>one&&read&&l.clef?Notation.reading(read,l,oct):null;
 // a lane at a time, since each may be read differently
 let f=`<rect width="${PW}" height="${PH}" fill="#fff"/>`+txt(M,150,S.title,'font-size="64" font-weight="700"')+txt(M,200,(S.by?S.by+'   ':'')+(one?name+', ':'for open ensemble, ')+long_(),'font-size="26"')+txt(M,234,one&&ins.length?'For '+ins.join(', ')+(read&&rd.dm?`, written in ${rd.label.split(':')[0]}`:''):one&&read?'Written for '+rd.label.replace(': ',' (')+(rd.label.includes(': ')?')':''):'In concert pitch','font-size="22"');let y=300;
 f+=txt(M,y,one?'Your part':'Parts','font-size="28" font-weight="700"');S.lanes.forEach(l=>{y+=38;const v=V(l),t=(v?.clef||l.clef);f+=txt(M,y,l.name,'font-size="22" font-weight="700"')+txt(M+190,y,(l.who||'Open')+(l.players?` (${l.players})`:'')+(l.kind==='pitch'||l.kind==='keys'?`. ${t[0].toUpperCase()+t.slice(1)} clef, ${noteName(l.lo+(v?.dm||0))} to ${noteName(l.hi+(v?.dm||0))}`:''),'font-size="22"')});
 if(one&&read)for(const q of wrap('Play in any octave that suits your instrument.',74)){y+=32;f+=txt(M,y,q,'font-size="20"')}
 if(one){let v=y+70;const L=S.ev.filter(e=>e.type==='loop').sort((a,b)=>a.t-b.t);if(L.length)f+=txt(M,v,'Counting','font-size="28" font-weight="700"');for(const e of L){if(v>PH-500)break;v+=40;f+=txt(M,v,`${tm(e.t)}: loop of ${e.steps} eighth notes${pulseAt(e.t)?', '+pulseAt(e.t)+' quarter notes a minute':''}`,'font-size="22" font-weight="700"');for(const w of Phase.words(e))for(const q of wrap(w,74)){v+=27;f+=txt(M,v,q,'font-size="20"')}}}
 y=300;const X=960;f+=txt(X,y,'Sections','font-size="28" font-weight="700"');for(const q of secs()){y+=38;if(y>PH-440)break;f+=`<rect x="${X}" y="${y-18}" width="22" height="22" fill="${COL[q.s.col]}"/>`+txt(X+34,y,tm(q.t)+'  '+q.s.name,'font-size="22" font-weight="700"')+txt(X+34+(tm(q.t).length+q.s.name.length)*13+34,y,(q.s.open?'open, about '+mm(q.s.d)+'; ':'')+q.s.pulse.map(p=>p.bpm||'no pulse').join(', then '),'font-size="20" fill="#645e66"');if(q.s.note){y+=28;f+=txt(X+34,y,q.s.note.slice(0,70),'font-size="20"')}}
 f+=txt(M,PH-388,'Signs','font-size="28" font-weight="700"');[['Line','follow the shape; height is pitch within the part'],['Wedge','one held tone; thickness is loudness'],['Dots, dashes, crosses','short notes, brushed notes, noises; scatter them freely'],['Lines that part and join','groups drifting apart; a ring marks where they meet'],['Stacked notes','play them together, or choose as the words say; hold to the end of the wedge'],['Strip above the parts','the pulse, in quarter notes a minute. No pulse: watch the time and the conductor'],['Box with arrow','repeat the notes as instructed until the arrow ends'],['Black triangle','conductor cue'],['Open section','no fixed length: arrows mean keep going until the cue. The times then start again from 0:00'],['High, Middle, Low','choose your own notes for each line, and keep to them'],['Crosses on a staff','follow the shape, on any pitches']].forEach((q,i)=>f+=txt(M,PH-354+i*30,q[0],'font-size="20" font-weight="700"')+txt(M+250,PH-354+i*30,q[1],'font-size="20"'));
 pg.push(f);
 let o='',oy=0;const room=(PH-110)/k,flush=()=>{if(o)pg.push(`<rect width="${PW}" height="${PH}" fill="#fff"/>`+txt(PW-M,PH-30,S.title+(one?', '+name+(ins.length?' ('+ins.join(', ')+')':''):'')+'   '+(pg.length+1),'font-size="16" text-anchor="end"')+`<g transform="translate(${M} 50) scale(${k})">${o}</g>`);o='';oy=0};
 const clefAt=(l,q)=>{const v=V(l),c=v?.clef||l.clef;return c?gl(c,LW-34,84+q*LH+66,.026,PRN.ink):''};
 const m=makeMap(W/SY,S.lanes,S.ev,total(),GS,one&&read?V:null);
 for(const[a,z]of breaks(W,m)){const busy=S.lanes.filter(l=>S.ev.some(e=>e.lane===l.id&&e.t<z-.05&&e.t+e.d>a+.05)),keep=hide?(busy.length?busy:S.lanes.slice(0,1)):S.lanes,sH=keep.length*LH+84;if(oy&&oy+sH>room)flush();
  const end=z>=total()-.01,w0=(end?m.W:m.edge(z))-m.edge(a),p=m.scaled(Math.min(W/w0,end?1.150:1.450)),x0=p.edge(a),w=(end?p.W:p.edge(z))-x0,ids=keep.map(l=>l.id);
  const body=one&&read?keep.map((l,q)=>{view=V(l);try{return`<g transform="translate(0 ${84+q*LH})">${only([l.id],()=>art(p,PRN,a,z))}</g>`}finally{view=null}}).join(''):`<g transform="translate(0 84)">${only(ids,()=>art(p,PRN,a,z))}</g>`;
  o+=`<g transform="translate(0 ${oy})">${keep.map((l,q)=>wrap(l.name,13).map((t,i)=>txt(0,84+q*LH+22+i*18,t,'font-size="16" font-weight="700"')).join('')+(l.who&&!one?wrap(l.who,15).slice(0,2).map((t,i)=>txt(0,84+q*LH+40+wrap(l.name,13).length*14-14+i*15,t,'font-size="12" fill="#645e66"')).join(''):'')+clefAt(l,q)).join('')}<svg x="${LW}" y="0" width="${r1(w)}" height="${sH}" viewBox="${r1(x0)} 0 ${r1(w)} ${sH}">${ruler(p,PRN,a,z)}${body}</svg></g>`;oy+=sH+44}
 flush();
 return pg.map(q=>`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}" ${FF} fill="#141216">${q}</svg>`)};
const lib=()=>window.jspdf?Promise.resolve():new Promise((a,b)=>{const s=document.createElement('script');s.src='vendor/jspdf.umd.min.js';s.onload=a;s.onerror=b;document.head.append(s)});
const makePdf=async(note,...a)=>{await lib();await Engrave.load();const A4=!!a[0],[w,h]=A4?[297,210]:[420,297],d=new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:A4?'a4':'a3',compress:true}),P=pages(...a);for(let i=0;i<P.length;i++){note?.(i+1,P.length);const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(P[i]);await im.decode();const c=document.createElement('canvas');c.width=2700;c.height=1910;c.getContext('2d').drawImage(im,0,0,2700,1910);if(i)d.addPage();d.addImage(c.toDataURL('image/jpeg',.88),'JPEG',0,0,w,h)}return d.output('blob')};
const pdf=async()=>{const b=$('p-pdf'),w=prt.which,g=groups().find(q=>q.id===w),rd=w&&prt.read&&prt.read!=='auto'?' '+{ct:'C treble',cb:'C bass',ca:'C alto clef',bb:'Bb',eb:'Eb',f:'F',g:'G'}[prt.read]:'';b.disabled=true;try{const d=await makePdf((i,n)=>b.textContent=`Page ${i} of ${n}`,w,prt.read,prt.oct,prt.hide);await out('pdf',d,(w==='*'?' all parts':g?' '+g.name.replace(/[^\p{L}\p{N} _-]/gu,''):'')+rd)}catch(e){console.error(e);say("The PDF wouldn't build here. Try the SVG")}b.disabled=false;b.textContent='Make PDF'};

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
const note=(w,m,d,v,L)=>{if(L.kind!=='pitch'&&L.kind!=='voice'){pluck(w,m,Math.max(.3,d*1.300),v*1.300,L,0);return}for(let k=0;k<2;k++){const n=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();n.type='sawtooth';n.frequency.value=hz(m);n.detune.value=k?7:-7;f.frequency.value=Math.min(4500,hz(m)*3);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v*.55,w+Math.min(.06,d/3));g.gain.setValueAtTime(v*.5,w+d*.85);g.gain.linearRampToValueAtTime(0,w+d+.04);n.connect(f);f.connect(g);outTo(g,k?.3:-.3);n.start(w);n.stop(w+d+.06);keep(n,g)}};
const long=(e,L,w,off,pitch,lev=1)=>{const d=e.d-off,N=28,s=u=>secAt(e.t+u*e.d,e.lane).s,at=u=>{if(pitch!==undefined)return pitch;let y=e.y;if(e.type==='line')y=lineAt(e.pts,u);const m=L.lo+(1-y)*(L.hi-L.lo);return e.type==='hold'||e.steps?snap(m,s(u)):m};
 const vol=u=>env(e.type==='line'?'swell':e.shape,u)*Math.min(1,u*e.d/.8+.01,(1-u)*e.d/.8+.001);
 for(let k=0;k<3;k++){const n=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter(),peak=(L.kind==='tape'?.045:.07)*lev;n.type=L.kind==='tape'?'sine':'sawtooth';n.detune.value=(k-1)*9;f.frequency.value=Math.min(4200,hz(at(off/e.d))*(L.kind==='tape'?8:2.600));n.connect(f);f.connect(g);outTo(g,(k-1)*.5);
  const lag=k*.12;for(let i=0;i<=N;i++){const u=(off+d*i/N)/e.d,x=w+lag+d*i/N;const q=hz(at(u)),v=vol(clamp(u,0,1))*peak;if(!i){n.frequency.setValueAtTime(q,x);g.gain.setValueAtTime(0,x);g.gain.linearRampToValueAtTime(v,x+.05)}else{e.steps?n.frequency.setValueAtTime(q,x):n.frequency.linearRampToValueAtTime(q,x);g.gain.linearRampToValueAtTime(i===N?0:v,x)}}
  n.start(w+lag);n.stop(w+lag+d+.05);keep(n,g)}};
const tape=(e,w,off)=>{const b=bufs[e.id],n=ac.createBufferSource(),g=ac.createGain(),d=e.d-off,v=e.gain*(b?.9:.12);n.buffer=b||nz;n.loop=!b;g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+Math.min(d/3,b?.05:4));g.gain.setValueAtTime(v,w+d*.8);g.gain.linearRampToValueAtTime(0,w+d);if(b)n.connect(g);else{const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;n.connect(f);f.connect(g)}outTo(g,0);if(b&&off>=b.duration)return;n.start(w,b?off:0);n.stop(w+d+.05);keep(n,g)};
const plan=(from,only)=>{const q=[];for(const e of only?[only]:S.ev){const L=lane(e.lane);if(!L||L.mute&&!only||e.t+e.d<=from)continue;const p=(t,f)=>{if(t>=from)q.push({t,f})};
  if(e.type==='line'||e.type==='hold'||e.type==='sample'){const o=Math.max(0,from-e.t);q.push({t:Math.max(from,e.t),f:w=>e.type==='sample'?tape(e,w,o):long(e,L,w,o)})}
  if(e.type==='chord'){const o=Math.max(0,from-e.t);for(const m of e.notes)if(L.kind==='keys'||L.kind==='perc'){if(!o)q.push({t:e.t,f:w=>pluck(w,m,Math.min(e.d*1.200,7),.2/Math.sqrt(e.notes.length),L,0)})}else q.push({t:Math.max(from,e.t),f:w=>long(e,L,w,o,m,1/Math.sqrt(e.notes.length))})}
  if(e.type==='cloud')for(const[u,v,z]of dots(e)){const t=e.t+u*e.d,m=snap(L.lo+(1-v)*(L.hi-L.lo),secAt(t,e.lane).s);p(t,w=>pluck(w,m,e.mark==='dash'?.9:.18+z*.6,.05+z*.09,L,z*1.400-.7,e.mark))}
  if(e.type==='loop'){const{z,real}=steady(e);for(const n of Phase.notes(z))for(const m of arr(e.notes[n.n]))p(e.t+real(n.t),w=>pluck(w,L.kind==='perc'?linesOf(L)>1?HIT[linesOf(L)][hitLevel(m,linesOf(L))]:52+n.g*9+n.n*4:m,L.kind==='perc'?.2:.34,n.first?.13:.09,L,e.groups>1?(n.g/(e.groups-1)-.5)*1.500:0))}
  if(e.type==='staff'){const f=ticks(e),R=rough(e,L),sq=secOf(e).s,pit=q=>!R?Notation.midi(q):L.kind==='perc'?HIT[R][Notation.level(q.st,R)]:snap(L.lo+(L.hi-L.lo)*(R>1?.17+.66*Notation.level(q.st,R)/(R-1):.5),sq);let t=0,hold=[];const N=score(e).n,V=Notation.loudness(N);N.forEach((n,i)=>{const next=[],v=V[i]*.24;for(const q of n.p){const m=pit(q);if(hold.includes(m)){if(n.tie)next.push(m);continue}let d=n.len;for(let j=i;N[j].tie&&N[j+1]?.p.some(z=>pit(z)===m);j++)d+=N[j+1].len;const vol=v/Math.sqrt(n.p.length),len=(f(t+d)-f(t))*(n.stac?.45:1);p(e.t+f(t),w=>note(w,m,len,vol,L));if(n.tie)next.push(m)}hold=next;t+=n.len})}
  if(e.type==='cell'){for(let k=0;k<3;k++){const r=rng(S.seed+e.id+k);let t=e.t+r()*2,i=0;while(t<e.t+e.d){const ms=e.notes[/^in order/i.test(e.text)?i++%e.notes.length:Math.floor(r()*e.notes.length)],d=(.5+r()*1.200)/e.speed;for(const m of arr(ms))p(t,w=>pluck(w,m,d*1.200,.09,L,(k-1)*.6));t+=d*(r()<.2||/silence/i.test(e.text)&&r()<.5?3:1)}}}}
 return q.sort((a,b)=>a.t-b.t)};
const tick=()=>{const now=p0+ac.currentTime-t0;while(queue.length&&queue[0].t<now+.5){const q=queue.shift(),w=t0+q.t-p0;if(w>ac.currentTime-.4)q.f(Math.max(w,ac.currentTime+.01))}if(now>=endAt)stop()};
const start=async(from,only)=>{stop();const c=ctx();await c.resume();for(const e of S.ev)if(e.file&&!bufs[e.id])try{const b=await idb('readonly',s=>s.get(e.id));if(b)bufs[e.id]=await c.decodeAudioData(b.slice(0))}catch{}
 if(from>=total()-.5)from=0;pos=from;queue=plan(from,only);p0=from;t0=c.currentTime+.12;endAt=only?only.t+only.d+.4:total();playing=true;$('play').textContent='Stop';tick();if(playing){timer=setInterval(tick,120);requestAnimationFrame(frame)}};
const stop=()=>{clearInterval(timer);playing=false;queue=[];for(const n of nodes.slice())try{n.stop()}catch{}nodes=[];$('play').textContent='Play'};
const seek=t=>{t=clamp(t,0,total());if(playing)start(t);else{pos=t;moveHead()}};
const frame=()=>{if(!playing)return;pos=clamp(p0+ac.currentTime-t0,0,total());moveHead();const s=$('scroll'),x=PZ.x(pos)-s.scrollLeft,w=room();if(!drag&&!pinch&&(x>w*.9||x<0)&&PZ.W>w+4)s.scrollLeft=PZ.x(pos)-w*.1;requestAnimationFrame(frame)};
$('play').onclick=()=>playing?stop():start(pos);
document.addEventListener('keydown',e=>{if(atHome||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const m=e.metaKey||e.ctrlKey;
 if('123'.includes(e.key)&&!m){setLevel(LV[e.key-1])}else if((e.key==='+'||e.key==='=')&&!m)step(1);else if(e.key==='-'&&!m)step(-1);else if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}else if(m&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?swap(future,past):swap(past,future)}else if((e.key==='Delete'||e.key==='Backspace')&&sel?.k==='ev'){e.preventDefault();del()}else if(e.key==='Escape'){setTool('select');sel=null;draw();panel()}else if(m&&e.key.toLowerCase()==='d'&&$('dup')){e.preventDefault();$('dup').click()}});
/* ---------- drafts ---------- */
const withS=(D,f)=>{const full=S;S=D;try{return plainly(f)}finally{S=full}};
const SCALES={dorian:[0,2,3,5,7,9,10],aeolian:[0,2,3,5,7,8,10],lydian:[0,2,4,6,7,9,11],mixolydian:[0,2,4,5,7,9,10],pentatonic:[0,2,4,7,9],'in':[0,1,5,7,8],whole:[0,2,4,6,8,10],octatonic:[0,1,3,4,6,7,9,10],chromatic:[0,1,2,3,4,5,6,7,8,9,10,11]};
const SHAPES={
 river:{n:'River',p:'A splash, rivulets, channels breaking off, one wide current, then a lake. Whole tone turning Dorian.',f:1,fields:'Whole tone, then Dorian'},
 blank:{n:'Blank',p:'One empty section'},
 arch:{n:'Arch',p:'Sparse, dense, sparse',s:[['still',.25,1],['drift',.45,1.100],['mix',.85,1.200],['drift',.45,1.100],['still',.2,1.300]]},
 sync:{n:'In and out of sync',p:'Loops part and meet',s:[['still',.3,.7],['phase',.4,1.200],['phase',.85,1.500],['cells',.3,.8],['phase',.6,1.300]]},
 layers:{n:'Layers',p:'One part joins at a time',s:0},
 contrast:{n:'Contrasts',p:'Hard cuts between textures',s:[['swarm',.8,.8],['still',.2,1.200],['cells',.7,1],['still',.3,.7],['phase',.8,1.100],['swarm',.9,.7]]},
 wild:{n:'Surprise me',p:'Anything might happen',s:1}};
const ri=n=>Math.floor(Math.random()*n);
/* River. Whole tone and Dorian on one centre share only its root, second and flat seventh, so the channels narrow to those three and the mode changes underneath. */
const river=(D,h,T,root)=>{const R=Math.random,rnd=(a,b)=>a+R()*(b-a),on=a=>a.map(x=>(x+root)%12),full=.5+h.den,
 plan=[['Splash',.03,[0,2,4,6,8,10],2,'Everyone at once, loud, then let it scatter.'],['Rivulets',.22,[0,2,4,6,8,10],6,'Organised chaos. Chase the falling line, then find your own way down.'],['Channels',.225,[0,2,10],3,'Break off one at a time. Keep your own loop, calmer than before.'],['Wide river',.275,[0,2,3,5,7,9,10],7,'Slow, broad, side by side. Move as one current.'],['Lake',.25,[0,2,7,9],4,'One still surface. Small disturbances pass and it closes over them.']];
 let left=T;plan.forEach(([name,f,pcs,col,note],i)=>{const d=i===4?Math.max(5,left):Math.max(5,Math.round(T*f));left-=d;D.sections.push({id:uid(),name,d,pulse:[{at:0,bpm:[null,104,72,54,54][i]}],pcs:on(pcs),col,note})});
 const[sp,rv,ch,wd,lk]=secs(),free={},P=S.lanes.filter(l=>l.kind==='pitch'),pe=S.lanes.find(l=>l.kind==='perc'),ke=S.lanes.find(l=>l.kind==='keys'),el=S.lanes.find(l=>l.kind==='tape');
 const put=(type,l,o,t,d,x)=>{if(l&&(type==='loop'||type==='staff'))t=Tempo.snap(spans(),t,true);if(!l||t<(free[l.id]||0)-.01||t>=o.e)return 0;d=Math.min(d,o.e-t);if(d<1.500)return 0;const e={id:uid(),type,lane:l.id,t:type==='loop'||type==='staff'?t:r1(t),d:Math.floor(d*10)/10,gen:1,...x};D.ev.push(e);free[l.id]=e.t+e.d;return e};
 const cloud=(dens,y0,y1,mark='dot')=>({dens:Math.round(clamp(dens,.1,12)*10)/10,y0,y1,mark}),fall=n=>{const a=[[0,rnd(.05,.2)]];for(let i=1;i<=n;i++)a.push([i/n,clamp(.12+.8*i/n+(i<n?rnd(-.16,.1):0),.05,.95)]);return{pts:a.map(q=>q.map(v=>Math.round(v*1000)/1000))}};
 const loop=(o,l,steps,k,x)=>({steps,on:Phase.euclid(Math.min(k,steps-1),steps),notes:field(o.s,l,Math.min(k,4)),groups:2,mode:'length',every:1,lens:[0,1,2,3].map(g=>steps+g),unfold:'none',...x});
 const yOf=(l,m)=>clamp(1-(m-l.lo)/(l.hi-l.lo),.06,.94),near=(l,pc,at)=>{let b=0,bd=99;for(let m=l.lo;m<=l.hi;m++)if(m%12===pc%12&&Math.abs(m-(l.lo+(l.hi-l.lo)*at))<bd)bd=Math.abs(m-(l.lo+(l.hi-l.lo)*at)),b=m;return b||l.lo};
 for(const[o,text]of[[sp,'Splash'],[rv,''],[ch,'Let go, one part at a time'],[wd,'Together'],[lk,'Still']])D.ev.push({id:uid(),type:'cue',lane:'',t:o.t,d:0,text});
 // splash: everyone falls at once, then droplets thin out
 {const d=sp.s.d;P.forEach(l=>{put('line',l,sp,sp.t,Math.max(1.500,d*rnd(.14,.24)),fall(2+ri(2)));put('cloud',l,sp,free[l.id]||sp.t,d*.35,cloud(7*full,.05,.95));put('cloud',l,sp,free[l.id]||sp.t,d*.4,cloud(2.500*full,.2,.95))});put('cloud',pe,sp,sp.t,d*.3,cloud(10*full,.05,.95,'x'));put('cloud',pe,sp,free[pe?.id]||0,d*.6,cloud(2*full,.2,.9,'x'));put('cloud',ke,sp,sp.t,d*.4,cloud(11*full,.02,.98));put('sample',el,sp,sp.t,d,{text:'Splash',gain:.8})}
 // rivulets: falling lines pass down through the parts, with quick loops, cells and spray between
 {let t=rv.t+rnd(0,2);const L=rv.s.d,falls=[];while(t<rv.e-6){falls.push(t);t+=rnd(13,21)*(1+.5*(t-rv.t)/L)/Math.sqrt(full)}
  P.forEach((l,i)=>{const mine=falls.map(f=>f+i*rnd(1.300,2.600));mine.forEach((f,j)=>{if(!put('line',l,rv,f,rnd(4,7.500),fall(3+ri(4))))return;const a=free[l.id]+rnd(.3,2),z=(mine[j+1]??rv.e)-.5,u=(a-rv.t)/L;if(z-a<4||R()>(1.250-.55*u)*full+.15)return;const q=R();
    if(q<.4)put('loop',l,rv,a,z-a,loop(rv,l,5+ri(5),3+ri(2),{mode:'shift',groups:2}));else if(q<.72)put('cloud',l,rv,a,z-a,cloud(rnd(2,5)*full*(1-.4*u),rnd(.05,.3),rnd(.65,.95),R()<.6?'dot':'dash'));else put('cell',l,rv,a,z-a,{notes:field(rv.s,l,5+ri(2)).sort((a,b)=>b-a),speed:2,text:'In order, tumbling'})})});
  for(const[l,m]of[[ke,'dot'],[pe,'x']])if(l){let a=rv.t+rnd(1,5);while(a<rv.e-4){const u=(a-rv.t)/L,e=put('cloud',l,rv,a,rnd(7,16),cloud(rnd(2,6)*full*(1-.55*u),rnd(.05,.3),rnd(.6,.95),m));if(!e)break;a=free[l.id]+rnd(2,8)*(1+u)}}
  put('sample',el,rv,rv.t+rnd(2,8),L*.8,{text:'Running water, close',gain:.5})}
 // channels: each part leaves the torrent in turn for a loop of its own length
 {const L=ch.s.d,ord=[...P].sort(()=>R()-.5),len=[7,9,10,11,8,12].sort(()=>R()-.5);ord.forEach((l,i)=>{const go=ch.t+L*(.04+.5*i/Math.max(1,ord.length));if(go-ch.t>3){(ch.s.starts??={})[l.id]=r1(go-ch.t);put('cell',l,ch,ch.t,go-ch.t-.5,{notes:field(rv.s,l,4).sort((a,b)=>b-a),speed:i>1?1:2,text:'In order, slowing'})}
   const sp=len[i%6],x=loop(ch,l,sp,2+ri(2),{unfold:R()<.5?'none':'build'});let d=(ch.e-go)*rnd(.8,1);const M=meets({...x,t:go,d:1},ch.e-go-1).filter(m=>m>8);if(M.length)d=M.reduce((a,m)=>Math.abs(m-d)<Math.abs(a-d)?m:a);put('loop',l,ch,go,d,x);if(ch.e-free[l.id]>12)put('hold',l,ch,free[l.id]+2,rnd(7,14),{y:yOf(l,near(l,root,.5)),shape:'dim'})});
  put('cloud',ke,ch,ch.t+L*rnd(.1,.2),L*.25,cloud(.8*full,.2,.8));put('cloud',ke,ch,ch.t+L*rnd(.6,.7),L*.22,cloud(.5*full,.1,.6));put('cloud',pe,ch,ch.t+L*rnd(.25,.4),L*.3,cloud(.5*full,.3,.8,'x'));put('hold',el,ch,ch.t+L*.35,L*.6,{y:.6,shape:'swell'})}
 // wide river: one contour for every part, first drawn, then written out in parallel
 {const L=wd.s.d,bar=240/54,bars=clamp(Math.round(L*.3/bar),1,12),gap=Math.max(1.300,L*.02),ln=(L-2*bars*bar-4*gap)/2,sc=[];for(let m=30;m<96;m++)if(wd.s.pcs.includes(m%12))sc.push(m);
  const off=[0,-4,-9,-14,-18,-21],ok=sc.map((_,i)=>i).filter(i=>P.every((l,q)=>{const m=sc[i+(off[q]??-21)];return m>=l.lo&&m<=l.hi})),any=ok.length>3;let at=any?ok[ok.length>>1]:0;
  const lines=t=>{if(ln<4)return;const n=4+ri(3);let v=rnd(.4,.6);const pts=Array.from({length:n+1},(_,i)=>{v=clamp(v+rnd(-.22,.22),.15,.85);return[Math.round(i/n*1000)/1000,Math.round(v*1000)/1000]});P.forEach(l=>put('line',l,wd,t,ln,{pts}))};
  const written=(t,dyn)=>{const rh=[],tune=[];for(let b=0;b<bars;b++)rh.push(...(b===bars-1?[8]:[[8],[4,4],[4,4],[6,2],[4,2,2]][ri(5)]));for(const[j,q]of rh.entries()){if(any&&j===rh.length-1){const c=ok.filter(x=>[root%12,(root+7)%12].includes(sc[x]%12)&&Math.abs(x-at)<4);if(c.length)at=c.reduce((a,x)=>Math.abs(x-at)<Math.abs(a-at)?x:a)}/* phrases come to rest on the root or fifth */tune.push([at,q]);if(any){const c=[-2,-1,-1,1,1,2].map(x=>at+x).filter(x=>ok.includes(x));if(c.length)at=c[ri(c.length)]}}
   P.forEach((l,q)=>{const o=off[q]??-21,n=tune.map(([i,u],j)=>({p:[Notation.plain(any?sc[i+o]:near(l,root,.5))],len:u*12,...(j?{}:{dyn})}));const e=put('staff',l,wd,t,bars*bar,{abc:Notation.write(n,96),meter:'4/4',bars});if(e)fixStaff(e)})};
  let t=wd.t;lines(t);t+=Math.max(0,ln)+gap;written(t,'mp');t+=bars*bar+gap;lines(t);t+=Math.max(0,ln)+gap;written(t,'mf');
  put('cloud',ke,wd,wd.t+L*.12,L*.3,cloud(.7*full,.3,.9));put('cloud',ke,wd,wd.t+L*.55,L*.35,cloud(.9*full,.2,.9));put('cloud',pe,wd,wd.t+L*.3,L*.5,cloud(.25*full,.5,.9,'x'));put('hold',el,wd,wd.t+L*.05,L*.9,{y:.85,shape:'swell'})}
 // lake: shared breaths on open fifths; in the middle ones a part ripples, then the surface closes again
 {const L=lk.s.d,n=clamp(Math.round(L/30),2,7),b=L/n,deg=[7,2,7,0],tick=[...P].sort(()=>R()-.5);for(let i=0;i<n;i++){const t=lk.t+i*b,mid=i>0&&i<n-1,w=mid?tick[i%tick.length]:null;P.forEach((l,q)=>{if(l===w){const x=loop(lk,l,5+ri(4),2,{unfold:'thin'});put('hold',l,lk,t,b*.25,{y:yOf(l,near(l,root+(deg[q]??0),.55)),shape:'dim'});put('loop',l,lk,t+b*.3,b*.62,x)}else put('hold',l,lk,t,b*.92,{y:yOf(l,near(l,root+(deg[q]??0),.55)),shape:'swell'})})
   if(mid&&ke&&R()<.85)put('cloud',ke,lk,t+b*rnd(.15,.4),b*rnd(.2,.45),cloud(rnd(.5,1.400)*full,.05,.45));if(mid&&pe&&R()<.5)put('cloud',pe,lk,t+b*rnd(.2,.5),b*.3,cloud(.5*full,.2,.6,'x'))}
  put('sample',el,lk,lk.t+L*.1,L*.8,{text:'Lake, almost still',gain:.35});if(ke)put('cell',ke,lk,Math.max(free[ke.id]||0,lk.e-Math.max(4,b*.2)),5,{notes:[near(ke,root,.8)],speed:.4,text:'One drop'})}};
const draft=h=>{const lanes=h.parts.filter(l=>l.on!==false).map(({on,...l})=>({...l})),T=Math.round(clamp(h.min,.5,60)*60),D={v:Format.VERSION,title:h.title||'Untitled',by:h.by||'',seed:1+ri(9999),updated:0,lanes,sections:[],ev:[]};
 const pool=SCALES[h.scale]||SCALES[['dorian','aeolian','lydian','mixolydian','pentatonic','in','octatonic'][ri(7)]],root=h.root==='any'?ri(12):+h.root,sc=pool.map(x=>(x+root)%12);
 const pl=lanes.filter(l=>l.kind!=='voice'&&l.kind!=='tape');let sh=SHAPES[h.shape].s;
 if(h.shape==='layers')sh=Array.from({length:Math.min(6,Math.max(3,pl.length))},(_,i)=>['mix',.35+i*.09,1]);
 if(h.shape==='wild')sh=Array.from({length:3+ri(4)},()=>[['still','drift','cells','swarm','phase','mix'][ri(6)],.2+Math.random()*.7,.5+Math.random()]);
 if(!sh)sh=[['',0,1]];const W=sh.reduce((a,q)=>a+q[2],0);let left=T,pcs=sc.length>6?sc.filter(()=>Math.random()<.75):[...sc];if(pcs.length<3)pcs=[...sc];if(h.shape==='blank')pcs=[...sc];
 if(SHAPES[h.shape].f){withS(D,()=>river(D,h,T,root));return D}
 withS(D,()=>{const bpm=[60,66,72,80,88,96][ri(6)],tx={};sh.forEach((q,i)=>{const last=i===sh.length-1,d=last?left:Math.max(5,Math.round(T*q[2]/W/5)*5);left-=d;
   if(i&&sc.length>4){const outs=sc.filter(x=>!pcs.includes(x));if(outs.length){pcs=[...pcs];pcs[ri(pcs.length)]=outs[ri(outs.length)]}}
   D.sections.push({id:uid(),name:String.fromCharCode(65+i),d:Math.max(5,d),pulse:[{at:0,bpm:null}],pcs:[...pcs],col:i%8,note:''});const o=secs().at(-1);
   if(h.shape!=='blank'){D.ev.push({id:uid(),type:'cue',lane:'',t:o.t,d:0,text:''});const den=clamp(q[1]*(.5+h.den),.1,1);
    if(h.shape==='layers')pl.slice(0,i+1).forEach(l=>{tx[l.id]??=['still','drift','cells','phase','swarm'][ri(5)];D.ev.push(...material(o,tx[l.id],den,[l.id],bpm))});
    else{const quiet=q[1]<.35&&pl.length>2?pl.filter(()=>Math.random()<.65).map(l=>l.id):null;D.ev.push(...material(o,q[0],den,quiet?.length?[...quiet,'el']:null,bpm))}}});});
 return D};

/* ---------- home ---------- */
const H={title:'',min:10,shape:'river',scale:'any',root:'any',den:.5,parts:lanesDef()};
try{const q=JSON.parse(Lib.pref('new'));if(q?.parts?.length===H.parts.length)Object.assign(H,q)}catch{}
let D=null;const keepH=()=>Lib.pref('new',JSON.stringify(H));
const preview=()=>{const v=$('h-pre');withS(D,()=>{const HH=S.lanes.length*LH,W=HH*(innerWidth<700?1.500:2.400),p=TimeMap.line(total(),W/total());v.setAttribute('viewBox',`0 0 ${W} ${HH+38}`);v.innerHTML=secs().map(({s,t})=>`<rect x="${r1(p.x(t))}" width="${r1(p.w(t,s.d))}" height="38" fill="${COL[s.col]}"/>`).join('')+`<g transform="translate(0 38)">${art(p,{...SCR,hot:SCR.ink})}</g>`});
 $('h-say').textContent=H.shape==='blank'?'An empty page. You can generate material in any section later.':withS(D,()=>`${S.sections.length} sections, ${S.ev.filter(e=>e.type!=='cue').length} ideas, ${mm(total())}`)};
const redraft=()=>{const fx=SHAPES[H.shape].fields;$('h-scale').disabled=!!fx;$('h-scale').options[0].textContent=fx||'Surprise me';$('h-scale').value=fx?'any':H.scale;for(let i=0;i<8;i++){D=draft(H);if(H.shape==='blank'||D.ev.filter(e=>e.type!=='cue').length>2)break}keepH();preview()};
const list=()=>{const q=Lib.all('piece');$('h-list').innerHTML=q.length?q.map(x=>`<li><button data-open="${esc(x.id)}"><b>${esc(x.title||'Untitled')}</b><small>${mm(x.len)} long. ${when(x.updated)}</small></button><button data-dup="${esc(x.id)}" aria-label="Duplicate ${esc(x.title)}">Copy</button><button data-rm="${esc(x.id)}" aria-label="Delete ${esc(x.title)}">Delete</button></li>`).join(''):'<li><p>Nothing here yet. Pieces you start will be listed here.</p></li>'};
const home=()=>{stop();if(mark0)done();atHome=true;Lib.pref('cur',null);cur=null;sel=null;if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}panel();$('home').hidden=false;$('home').scrollTop=0;list();redraft()};
const open=id=>{const q=Lib.get(id);if(!q)return home();let n,o;try{n=Upgrade.run(JSON.parse(q.json));o=Format.problems(n)}catch{o=['The file is damaged.']}if(o.length){console.warn(o);say("That piece won't open. "+o[0]);if(!atHome||$('home').hidden)home();return}stop();S=n;cur=id;atHome=false;Lib.pref('cur',id);[past,future]=Lib.history(id).map(a=>a.map(j=>/"v":1,/.test(j.slice(0,12))?JSON.stringify(Upgrade.run(JSON.parse(j))):j));sel=null;pos=0;focus='';$('home').hidden=true;setTool('select');fit();panel();tag(link().repo)};
const create=n=>{const id=uid()+uid();n.updated=Date.now();Lib.put({id,kind:'piece',title:n.title,updated:n.updated,len:n.sections.reduce((a,s)=>a+s.d,0),json:JSON.stringify(n)});open(id)};
/* Pieces kept in the repo. The list comes from GitHub, or from pieces/index.json where the page can't reach it. Opening one makes your own copy. */
const REPO=Repo.which(location,'bfk/open-music-sketchpad'),reach=!window.claude;/* inside Claude the page can't call GitHub */
const hubToken=()=>Lib.pref('token')||'',Hub=Repo.make(REPO,(u,o)=>fetch(u,o),hubToken);
let shelf=[];
const near_=async f=>{for(const b of['../','./'])try{const q=await fetch(b+f,{cache:'no-cache'});if(q.ok)return await q.text()}catch{}return null};
/* what's on GitHub now; the copy served with the page can lag a minute behind a save */
const fetchPiece=async q=>{if(reach)try{const g=await Hub.read(q.file);if(g)return g.text}catch(e){console.warn(e)}return near_(q.file)};
const shelve=async()=>{let a=null;if(reach)try{a=await Hub.list()}catch(e){console.warn(e)}if(!a&&location.protocol!=='file:')try{a=JSON.parse(await near_('pieces/index.json'))}catch{}
 shelf=(a||[]).sort((a,b)=>!!a.example-!!b.example||(a.name<b.name?-1:1));$('h-shelf').hidden=!shelf.length;$('h-ex').hidden=shelf.some(q=>q.example);
 $('h-repo').innerHTML=shelf.map(q=>`<li><button data-repo="${esc(q.name)}"><b>${esc(q.title||q.name)}</b><small>${q.example?'Example':'pieces/'+esc(q.name)}</small></button></li>`).join('')};
/* the address names the repo piece that's open, if any */
const tag=n=>{try{history.replaceState(null,'',location.pathname+location.search+(n?'#'+n:''))}catch{}};
const fromRepo=async name=>{const q=shelf.find(q=>q.name===name);if(!q)return false;try{const t=await fetchPiece(q);if(!t)throw Error('It could not be reached.');const n=Upgrade.run(JSON.parse(t)),o=Format.problems(n);if(o.length)throw Error(o[0]);
  const h=Repo.hash(t),mine=Lib.all('piece').find(x=>x.repo===name&&x.seen?.includes(h));if(mine){open(mine.id);tag(name);return true}
  const id='repo-'+name+'-'+h;n.updated=Date.now();Lib.put({id,kind:'piece',title:n.title,updated:n.updated,len:n.sections.reduce((a,s)=>a+s.d,0),json:JSON.stringify(n),...(q.example?{}:{repo:name,seen:[h]})});open(id);tag(name);return true}catch(e){console.warn(e);say("That piece wouldn't load. "+(e.message||''));return false}};
/* ---------- save to the repo ---------- */
const repoBox=()=>{const k=link(),has=!!hubToken(),name=k.repo||Repo.slug(S.title);
 return`<h3>Save to the repo</h3><p>${k.repo?`This copy belongs to <b>pieces/${esc(k.repo)}</b>.`:'Puts this piece in the repo, where anyone can see it.'}</p>`+fld('r-name','Folder name',name,'autocapitalize="off" autocorrect="off" spellcheck="false"')+
 (reach&&has?fld('r-msg','What changed','','placeholder="Optional"')+`<div class="acts"><button id="r-save" class="go">Save to repo</button><button id="r-forget">Forget token</button></div>`
 :`<div class="acts"><a id="r-hand" class="btn" target="_blank" rel="noopener" href="#">Copy and open GitHub</a></div><p>${k.repo?'On GitHub, select everything, paste, then commit.':'On GitHub, paste, then commit.'}</p>`+(reach?`<details><summary>Set up one-tap saving</summary><p>On GitHub, make a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">fine-grained token</a>. Choose only ${esc(REPO)}, give it Contents: read and write, nothing else, and a short expiry.</p><p>It stays in this browser. Any page on ${esc(location.hostname||'this site')} could read it, so don't use a token that reaches further.</p><label for="r-token">Token</label><input id="r-token" type="password" autocomplete="off"><div class="acts"><button id="r-keep">Keep it on this device</button></div></details>`:''))+
 `<div id="r-clash" hidden></div>`+(k.repo&&reach?`<div class="acts"><button id="r-link">Copy a link to this piece</button></div>`:'')};
const bindRepo=()=>{if($('r-link'))$('r-link').onclick=()=>{const[o,n]=REPO.split('/'),u=/github\.io$/.test(location.hostname)?`https://${location.hostname}/${n}/`:`https://${o}.github.io/${n}/`;navigator.clipboard.writeText(u+'#'+link().repo).then(()=>say('Link copied. It opens the last version saved to the repo'),()=>say(u+'#'+link().repo))};const nm=()=>Repo.slug($('r-name').value),hand=$('r-hand');
 if(hand){const aim=()=>hand.href=Hub.page(nm(),link().repo===nm()||shelf.some(q=>!q.example&&q.name===nm()));aim();$('r-name').oninput=aim;hand.onclick=()=>{const t=Format.text(S),n=nm();navigator.clipboard.writeText(t).then(()=>{setLink(n,Repo.hash(t));tag(n);say('Copied. Paste it on GitHub')},()=>say("Copying was refused. Use Save to a file instead"))}}
 if($('r-keep'))$('r-keep').onclick=()=>{const v=$('r-token').value.trim();if(!/^github_pat_/.test(v)){say('Use a fine-grained token. It starts with github_pat_');return}Lib.pref('token',v);$('r-token').value='';repanel();say('Kept on this device')};
 if($('r-forget'))$('r-forget').onclick=()=>{Lib.pref('token',null);repanel();say('Forgotten here. Delete it on GitHub too if you no longer need it')};
 const go=async(name,seen)=>{const b=$('r-save'),id=cur,t=Format.text(S),o=Format.problems(JSON.parse(t)),msg=$('r-msg').value.trim()||`${shelf.some(q=>q.name===name)?'Update':'Add'} ${S.title}`;if(o.length){say("This piece can't be saved yet. "+o[0]);return}
  b.disabled=true;b.textContent='Saving';try{const q=await Hub.save(name,t,msg,seen);if(cur!==id)return;if(q.conflict){clash(name,q.text);return}setLink(name,Repo.hash(t));tag(name);say(q.same?'Already up to date in the repo':'Saved to pieces/'+name);if(!shelf.some(x=>x.name===name))shelve();repanel()}catch(e){say(e.message||'GitHub could not be reached')}finally{if($('r-save')){$('r-save').disabled=false;$('r-save').textContent='Save to repo'}}};
 const clash=(name,text)=>{const c=$('r-clash'),k=link().repo===name;c.hidden=false;c.innerHTML=`<p><b>${k?'Someone has saved a newer version':'There is already a piece in this folder'}.</b> Nothing was overwritten.</p><div class="acts"><button id="c-see">Open the repo version</button><button id="c-new">Save mine beside it</button><button id="c-over">Replace it with mine</button></div>`;
  $('c-see').onclick=()=>{if(!shelf.some(q=>q.name===name))shelf.push({name,file:Repo.file(name)});fromRepo(name)};$('c-new').onclick=()=>{let i=2;while(shelf.some(q=>q.name===`${name}-${i}`))i++;$('r-name').value=`${name}-${i}`;go(`${name}-${i}`,[])};
  $('c-over').onclick=()=>{if(!c.dataset.sure){c.dataset.sure=1;$('c-over').textContent='Replace it?';return}go(name,[Repo.hash(text)])}};
 if($('r-save'))$('r-save').onclick=()=>go(nm(),link().repo===nm()?link().seen:[])};
const buildHome=()=>{$('h-repo').onclick=e=>{const b=e.target.closest('button');if(b)fromRepo(b.dataset.repo)};$('h-shapes').innerHTML=Object.entries(SHAPES).map(([k,q])=>`<button data-shape="${k}" aria-pressed="${H.shape===k}"><b>${q.n}</b><small>${q.p}</small></button>`).join('');
 $('h-title').value=H.title;$('h-min').value=H.min;$('h-den').value=H.den;$('h-scale').innerHTML=[['any','Surprise me'],['dorian','Dorian'],['aeolian','Aeolian (minor)'],['mixolydian','Mixolydian'],['lydian','Lydian'],['pentatonic','Pentatonic'],['in','In scale (Japanese)'],['whole','Whole tone'],['octatonic','Octatonic'],['chromatic','Chromatic']].map(q=>`<option value="${q[0]}" ${q[0]===H.scale?'selected':''}>${q[1]}</option>`).join('');
 $('h-root').innerHTML=[['any','Any'],...PC.map((n,i)=>[i,n])].map(q=>`<option value="${q[0]}" ${String(q[0])===String(H.root)?'selected':''}>${q[1]}</option>`).join('');
 $('h-parts').innerHTML=H.parts.map((l,i)=>(i<4?`<span>${i+1}</span>`:`<input type="checkbox" id="h-on${i}" aria-label="Include ${esc(l.name)}" ${l.on===false?'':'checked'}>`)+`<input id="h-n${i}" aria-label="Name of part ${i+1}" value="${esc(l.name)}"><input id="h-w${i}" aria-label="Instruments for part ${i+1}" placeholder="${['Flute, Violin','Clarinet, Alto sax','Viola, Horn','Cello, Bassoon','Any percussion','Piano','Speaker','Samples'][i]}" value="${esc(l.who)}">`).join('');
 $('h-shapes').onclick=e=>{const b=e.target.closest('button');if(!b)return;H.shape=b.dataset.shape;for(const q of $('h-shapes').children)q.setAttribute('aria-pressed',q===b);redraft()};
 $('h-again').onclick=redraft;$('h-title').oninput=e=>{H.title=e.target.value;D.title=H.title||'Untitled';keepH()};$('h-min').onchange=e=>{H.min=clamp(parseFloat(e.target.value)||10,.5,60);e.target.value=H.min;redraft()};$('h-den').onchange=e=>{H.den=+e.target.value;redraft()};$('h-scale').onchange=e=>{H.scale=e.target.value;redraft()};$('h-root').onchange=e=>{H.root=e.target.value;redraft()};
 H.parts.forEach((l,i)=>{const same=()=>D.lanes.find(q=>q.id===l.id);$('h-n'+i).oninput=e=>{l.name=e.target.value;if(same())same().name=l.name;keepH()};$('h-w'+i).oninput=e=>{l.who=e.target.value;if(same())same().who=l.who;keepH()};if(i>3)$('h-on'+i).onchange=e=>{l.on=e.target.checked;redraft()}});
 $('h-go').onclick=()=>{const n=D;H.title='';$('h-title').value='';create(n)};
 $('h-ex').onclick=()=>create(example());
 $('h-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let n;try{n=JSON.parse(await f.text())}catch{say("That isn't a piece saved from here");return}const o=Format.problems(n);if(o.length){console.warn(o);say("That piece won't open. "+o[0]);return}create(n)};
 $('h-list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.open)open(d.open);if(d.dup){const q=Lib.get(d.dup),n=JSON.parse(q.json);n.title+=' (copy)';n.updated=Date.now();Lib.put({...q,id:uid()+uid(),title:n.title,updated:n.updated,json:JSON.stringify(n)});list()}if(d.rm){if(!d.sure){d.sure=1;b.textContent='Delete it?';return}Lib.del(d.rm);list()}}};
$('back').onclick=home;
Engrave.load().then(ok=>{if(ok&&!atHome){draw();if(sel)repanel()}});
buildHome();{const id=Lib.pref('cur'),want=()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return''}},first=want();id&&Lib.get(id)?open(id):home();
 /* a link ending in #name opens that piece from the repo */
 shelve().then(()=>{const q=shelf.find(q=>q.name===first);if(!q)return;if(cur&&link().repo===first)fetchPiece(q).then(t=>{if(t&&!link().seen?.includes(Repo.hash(t)))say('The repo has a newer version. Open it from Pieces')});else fromRepo(first)});addEventListener('hashchange',()=>want()&&fromRepo(want()))}
let lw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==lw){lw=innerWidth;atHome?preview():setLevel(lv,viewT,room()*.3)}});
if(location.hostname==='localhost'||location.protocol==='file:')window.__t={secAt,laneSecs,origin,tm,rough,spans,isFree,ticks,meets,Tempo,Engrave,TimeMap,makeMap,setLevel,setFocus,get lv(){return lv},get P(){return P},get PZ(){return PZ},get Z(){return Z},get focus(){return focus},ed,Format,Repo,fromRepo,link,get S(){return S},get D(){return D},H,Lib,draft,SHAPES,SCALES,withS,secs,total,home,open,create,plan,pages,makePdf,sheet,check,act,gen,generate,example,Notation,get sel(){return sel},get cur(){return cur},load(j){S=j;fit()}};
}
