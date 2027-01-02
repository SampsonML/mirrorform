const $=id=>document.getElementById(id)
const still=matchMedia('(prefers-reduced-motion: reduce)')
const C={},SHADE={},T={}
function theme(){ // chart colours come from CSS variables in demo.css
 const v=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim()
 for(const k of['base','plan','alt','risk'])C[k]=v('c-'+k)
 for(const k of['cool','risk','info'])SHADE[k]=v('s-'+k)
 Object.assign(T,{grid:v('c-grid'),axis:v('c-axis'),label:v('c-label'),limit:v('c-limit'),tested:v('c-tested'),dot:v('c-dot'),font:v('c-font'),glow:+v('c-glow')||0,band:v('c-band')||'2e'})
}
theme()
const SITES=[
 {id:'cold-store',name:'Cold store',place:'Dallas–Fort Worth, TX',icon:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"/>'},
 {id:'mine',name:'Mine site microgrid',place:'Pilbara, WA',icon:'<path d="M2 20l6-9 4 5 3-4 7 8z"/><circle cx="17" cy="5" r="2.2"/><path d="M17 .8v1M21.2 5h-1M12.8 5h1"/>'},
 {id:'datacenter',name:'AI data center',place:'Dallas–Fort Worth, TX',icon:'<rect x="4" y="2.5" width="16" height="5.5" rx="1"/><rect x="4" y="9.25" width="16" height="5.5" rx="1"/><rect x="4" y="16" width="16" height="5.5" rx="1"/><path d="M7 5.25h4M7 12h4M7 18.75h4"/><circle cx="16.5" cy="5.25" r=".6"/><circle cx="16.5" cy="12" r=".6"/><circle cx="16.5" cy="18.75" r=".6"/>'}
]
const WORDS={
 'peak-shutdown':['switch','3','7','spike','afternoon','turn off'],
 'cheapest-safe':['cheapest','cheap','best plan','save','saving','money'],
 'third-compressor':['compressor','booster','third'],
 'ride-through':['power fail','power cut','how long','ride','last','blackout','without power'],
 'how-sure':['sure','confident','certain','uncertain','trust','probe'],
 'track-record':['track record','accurate','accuracy','tested','validated','how good','evidence','proof','never saw'],
 'planned-outage':['utility','planned','known','8 hour','8-hour','warned','scheduled'],
 'generator':['generator','backup','diesel','24'],
 'cloud-bank':['cloud','overcast','sun','solar drop','midday','shade'],
 'engines-off':['engines off','generators off','switch off','reserve','tonight','overnight','calm','wind dies','night'],
 'battery-or-solar':['bigger battery','more solar','invest','payback','buy','expand','pay for','worth'],
 'generator-trip':['trip','fails','generator fail','breakdown','critical','week'],
 'battery-maintenance':['maintenance','battery out','battery down','service','48'],
 'mine-how-sure':['sure','confident','certain','uncertain','trust'],
 'mine-track-record':['track record','accurate','accuracy','tested','validated','how good','evidence','proof','never saw'],
 'add-racks':['rack','racks','gpu','headroom','capacity','expand','add','n+1','how many'],
 'chiller-trip':['chiller','trip','fail','heat wave','throttle','coolant','inlet','standby'],
 'shift-training':['training','jobs','pause','shift','price','spike','schedule','defer','delay'],
 'water-energy':['water','tower','towers','dry','wue','pue','evaporative','drought','switch-over'],
 'dc-track-record':['track record','accurate','accuracy','tested','validated','how good','evidence','proof','never saw']
}
const data={}
let site,cur,busy=false,anim=0
const m=s=>String(s).replace(/-(?=\d)/g,'−')
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
const wait=ms=>new Promise(r=>setTimeout(r,still.matches?0:ms))
const botHead=()=>{const w=el('div','who');const i=el('img');i.src='../assets/symbol.svg';i.alt='';w.append(i,'Mirrorform twin');return w}

// sites rail
$('sites').replaceChildren(...SITES.map(s=>{
 const b=el('button');b.type='button';b.dataset.id=s.id
 b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${s.icon}</svg><b></b><span></span>`
 b.querySelector('b').textContent=s.name;b.querySelector('span').textContent=s.place
 b.onclick=()=>open(s.id);return b}))

async function get(id){
 if(!data[id])data[id]=await fetch('data/'+id+'.json').then(r=>{if(!r.ok)throw r;return r.json()})
 return data[id]
}
async function open(id,sid){
 if(busy)return
 let D
 try{D=await get(id)}catch(e){$('log').replaceChildren(el('p',null,'The demo data could not be loaded.'));return}
 site=id
 document.querySelectorAll('#sites button').forEach(b=>b.setAttribute('aria-current',b.dataset.id===id))
 $('sitename').textContent=D.site.name;$('place').textContent=D.site.place
 $('simnote').textContent=D.site.sim+' '+D.site.about
 $('q').placeholder=D.site.placeholder
 $('chips').replaceChildren(...D.scenarios.map(s=>{const b=el('button',null,s.short);b.type='button';b.dataset.id=s.id;b.setAttribute('aria-pressed','false');b.onclick=()=>ask(s.id);return b}))
 $('log').replaceChildren()
 const s=D.scenarios.find(x=>x.id===sid)||D.scenarios[0]
 const w=el('div','msg bot');w.append(botHead(),el('p',null,'I’m the twin of the '+D.site.name.replace(/^[A-Z](?=[a-z])/,c=>c.toLowerCase())+' in '+D.site.place+'. Pick a question below or type your own. This is a recorded session: every number was computed by the twin on simulated data.'))
 $('log').append(w)
 replay(s)
}
function toolEl(c,running){
 const t=el('details','tool'+(running?' run':'')),sm=el('summary')
 sm.append(el('span',null,running?'Running':'Ran'),el('code',null,c.tool))
 if(!running)sm.append(el('span','more','details'))
 t.append(sm);if(!running)t.append(el('pre',null,JSON.stringify({input:c.input,output:c.output},null,1)))
 return t
}
function user(text){const d=el('div','msg user',text);$('log').append(d)}
function bottom(){const l=$('log');l.scrollTop=l.scrollHeight}
function warnEl(w){const p=el('p','warn');p.append(el('b',null,'What the twin hasn’t seen: '),document.createTextNode(m(w)));return p}
function press(id){document.querySelectorAll('#chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id))}
function hash(id){history.replaceState(null,'','#'+site+'/'+id)}

function replay(s){ // show an answer at once (first load, site switch)
 user(s.question)
 const d=el('div','msg bot');d.append(botHead())
 s.calls.forEach(c=>d.append(toolEl(c)))
 s.answer.forEach(p=>d.append(el('p',null,p)))
 s.warnings.forEach(w=>d.append(warnEl(w)))
 $('log').append(d);bottom();press(s.id);show(s,false)
}
async function ask(id,text){
 if(busy)return
 const s=data[site].scenarios.find(x=>x.id===id)
 busy=true;press(id);hash(id)
 user(text||s.question);bottom()
 const d=el('div','msg bot');d.append(botHead());$('log').append(d)
 for(const c of s.calls){
  const r=toolEl(c,true);d.append(r);bottom()
  await wait(700)
  r.replaceWith(toolEl(c))
 }
 show(s,true)
 for(const p of s.answer){await wait(280);d.append(el('p',null,p));bottom()}
 for(const w of s.warnings)d.append(warnEl(w))
 bottom();busy=false
}
function fallback(text){
 user(text)
 const d=el('div','msg bot');d.append(botHead(),el('p',null,'This recorded demo can answer the suggested questions below. The live version will let you ask the twin anything about the site.'))
 $('log').append(d);bottom()
}
function match(q){
 q=q.toLowerCase()
 const ids=data[site].scenarios.map(s=>s.id)
 let best=null,score=0
 for(const id of ids){const n=(WORDS[id]||[]).filter(x=>q.includes(x)).length;if(n>score){score=n;best=id}}
 return best
}

// dashboard
function count(node,text){
 const mt=/([\d,]+(?:\.\d+)?)/.exec(text)
 if(!mt||still.matches){node.textContent=text;return}
 const target=parseFloat(mt[1].replace(/,/g,'')),dec=(mt[1].split('.')[1]||'').length,t0=performance.now()
 const fmt=v=>text.replace(mt[1],v.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec}))
 const step=t=>{const p=Math.min((t-t0)/650,1),e=1-Math.pow(1-p,3);node.textContent=fmt(target*e);if(p<1)requestAnimationFrame(step)}
 requestAnimationFrame(step)
 setTimeout(()=>{node.textContent=text},900) // final value even where animation frames don't run
}
function show(s,animate,keep){
 cur=s;hash(s.id)
 if(!keep)explore(s)
 $('qtitle').textContent=s.question
 $('kpis').replaceChildren(...s.kpis.map(k=>{
  const money=k.k!=='verdict'&&/\$/.test(k.value)
  const t=el('div','kpi '+k.k+(k.value==='—'?' none':k.tone?' '+k.tone:money?' money':''))
  const v=el('span','v')
  t.append(el('span','l',k.label),v,el('span','s',k.sub&&k.sub!=='—'?k.sub:''))
  animate?count(v,k.value):(v.textContent=k.value);return t}))
 const ch=s.chart
 $('ctitle').textContent=m(ch.title)
 const tests=!!s.tests
 $('tests').hidden=!tests;document.querySelector('.plot').hidden=tests;document.querySelector('.chartpanel .note').hidden=tests
 if(tests){$('tip').hidden=true;$('key').replaceChildren(...testKey());$('tests').replaceChildren(...s.tests.map(testRow))}
 else $('key').replaceChildren(...legend(ch.series,true))
 $('cards').replaceChildren(...s.verdicts.map(v=>{
  const c=el('div','card'+(v.safe===true?' ok':v.safe===false?' bad':''))
  c.append(el('div','lab',v.label))
  if(v.safe!=null)c.append(el('div','st',v.safe?'✓ Safe':'! Not safe'))
  c.append(el('div','d',m(v.detail)));return c}),...s.warnings.map(w=>{const c=el('div','card seen');c.append(el('div','lab','What the twin hasn’t seen'),el('div','d',m(w)));return c}))
 const mi=!tests&&ch.mini
 $('minibox').hidden=!mi
 if(mi){$('minititle').textContent=mi.title;$('minikey').replaceChildren(...(mi.series.length>1?legend(mi.series):[]))}
 cancelAnimationFrame(anim)
 if(animate&&!still.matches){const t0=performance.now();const f=t=>{const p=Math.min((t-t0)/800,1);draw(1-Math.pow(1-p,3));if(p<1)anim=requestAnimationFrame(f)};anim=requestAnimationFrame(f);setTimeout(()=>{if(cur===s){cancelAnimationFrame(anim);draw(1)}},1000)}else draw(1)
}
// track record: one row per held-out test, the twin's range against what the simulated site did
function testKey(){
 return[['rng','Twin’s range'],['mid','Twin’s estimate'],['act','Simulated site']].map(([c,t])=>{const k=el('span','tk'),i=el('i',c);k.append(i,document.createTextNode(t));return k})
}
function testRow(r){
 const li=el('li','test '+(r.ok===true?'ok':r.ok===false?'miss':'info'))
 const a=el('div','tl');a.append(el('b',null,m(r.label)),el('span',null,m(r.detail)))
 li.append(a)
 const nums=[r.lo,r.mid,r.hi,r.actual].filter(v=>v!=null)
 const bar=el('div','tbar')
 if(nums.length>1){
  const lo=Math.min(...nums),hi=Math.max(...nums),pad=(hi-lo||Math.abs(hi)*.05||1)*.45,a0=lo-pad,a1=hi+pad,P=v=>((v-a0)/(a1-a0)*100).toFixed(2)+'%'
  if(r.lo!=null&&r.hi!=null&&r.hi>r.lo){const g=el('i','rng');g.style.left=P(r.lo);g.style.width='calc('+P(r.hi)+' - '+P(r.lo)+')';bar.append(g)}
  if(r.mid!=null){const g=el('i','mid');g.style.left=P(r.mid);bar.append(g)}
  if(r.actual!=null){const g=el('i','act');g.style.left=P(r.actual);bar.append(g)}
  bar.setAttribute('role','img');bar.setAttribute('aria-label',m('Twin '+r.twin+'; simulated site '+r.site))
 }else bar.classList.add('empty')
 li.append(bar)
 const v=el('div','tv')
 v.append(el('span',null,m('Twin '+r.twin)),el('span',null,m('Site '+r.site)),el('em',null,(r.ok===true?'✓ ':r.ok===false?'✗ ':'· ')+m(r.result)))
 li.append(v);return li
}

// explorer: sliders over answers the twin computed in advance (data/<site>-explore.json)
const grids={}
let exSrc=null
async function explore(s){
 const box=$('explore');exSrc=s.explore?s:null
 if(!s.explore){box.hidden=true;box.replaceChildren();return}
 const id=site
 try{if(!grids[id])grids[id]=await fetch('data/'+id+'-explore.json').then(r=>{if(!r.ok)throw r;return r.json()})}catch(e){box.hidden=true;return}
 if(exSrc!==s)return
 const G=grids[id][s.explore.grid],pos=s.explore.at.slice()
 const head=el('div','exhead');head.append(el('b',null,'Try other settings'),el('span',null,m(G.note)))
 const back=el('button','exback','Back to the answer');back.type='button';back.hidden=true
 const rows=G.controls.map((c,i)=>{
  const w=el('label','exrow'),inp=el('input'),o=el('output',null,m(c.text[pos[i]]))
  inp.type='range';inp.min=0;inp.max=c.text.length-1;inp.step=1;inp.value=pos[i];inp.setAttribute('aria-valuetext',c.text[pos[i]])
  inp.oninput=()=>{pos[i]=+inp.value;o.textContent=m(c.text[pos[i]]);inp.setAttribute('aria-valuetext',c.text[pos[i]]);pick()}
  w.append(el('span',null,c.label),inp,o);return w})
 back.onclick=()=>{s.explore.at.forEach((v,i)=>{pos[i]=v;const inp=rows[i].querySelector('input');inp.value=v;rows[i].querySelector('output').textContent=m(G.controls[i].text[v])});pick()}
 const foot=el('div','exfoot');foot.append(back)
 box.replaceChildren(head,el('div','exrows'),foot);box.querySelector('.exrows').append(...rows);box.hidden=false
 function pick(){
  const same=pos.every((v,i)=>v===s.explore.at[i]);back.hidden=same
  if(same){show(s,false,true);return}
  let k=0;G.controls.forEach((c,i)=>{k=k*c.text.length+pos[i]})
  const p=G.plans[k],old=s.chart.series.at(-1)
  const ser={...p.series,t:p.series.t||G.t}
  const vs=s.verdicts.slice(),vi=Math.max(0,vs.findIndex(v=>v.label===old.label));vs[vi]=p.verdict
  show({...s,kpis:p.kpis,verdicts:vs,chart:{...s.chart,series:[...s.chart.series.slice(0,-1),ser],shade:p.shade,limit:p.limit||s.chart.limit}},false,true)
 }
}
$('record').onclick=()=>{const s=site&&data[site].scenarios.find(x=>x.tests);if(s)ask(s.id)}

function legend(series,band){
 return series.map(x=>{const k=el('span'),i=el('i');i.style.borderTopColor=C[x.role];i.style.background=band?C[x.role]+'40':'transparent';if(x.role==='alt')i.style.borderTopStyle='dashed';k.append(i,document.createTextNode(x.label));return k})
}
function canvas(c){
 const r=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight
 c.width=w*r;c.height=h*r
 const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h)
 return[g,w,h]
}
function yfmt(v,u){v=Math.round(v*100)/100;return u==='°F'||u==='°C'?m(v)+'°':u==='Mgal'?v+'M':u==='%'?v+'%':u==='$M'?'$'+v.toFixed(1)+'M':u==='MW'?v+' MW':m(v)}
function vfmt(v,u){return u==='°F'||u==='°C'?m(v.toFixed(1))+' '+u:u==='Mgal'?v.toFixed(2)+'M gal':u==='%'?v.toFixed(0)+'%':u==='$M'?'$'+v.toFixed(2)+'M':u==='MW'?v.toFixed(1)+' MW':u==='$/MWh'?'$'+Math.round(v).toLocaleString()+'/MWh':u==='units'?v.toFixed(v%1?1:0)+' running':m(v)}
function clock(h){h=((h%24)+24)%24;const H=Math.floor(h),M=Math.round((h-H)*60);const hh=H%12||12;return hh+(M?':'+String(M).padStart(2,'0'):'')+(H<12?' am':' pm')}
function tlabel(t){
 const ch=cur.chart
 if(ch.x==='after')return t.toFixed(1)+' h after the power fails'
 if(ch.x==='month')return new Date(2025,Math.round(t),1).toLocaleString('en-US',{month:'long'})
 const d=new Date(ch.t0);d.setMinutes(d.getMinutes()+Math.round(t*4)*15)
 return(ch.hours[1]>30?d.toLocaleString('en-US',{weekday:'short'})+' ':'')+clock(d.getHours()+d.getMinutes()/60)
}
let geo
function draw(p=1){
 if(!cur||cur.tests)return
 const ch=cur.chart,u=ch.unit,[g,w,h]=canvas($('plot'))
 theme()
 const[x0,x1]=ch.hours,L=u==='MW'||u==='$M'||u==='Mgal'?52:44,R=12,T_=14,B=26
 let y0,y1
 if(ch.y){[y0,y1]=ch.y}else{
  const all=ch.series.flatMap(s=>s.t.flatMap((t,i)=>t>=x0&&t<=x1?[s.lo[i],s.hi[i]]:[]))
  if(ch.limit)all.push(ch.limit.v)
  const lo=Math.min(...all),hi=Math.max(...all),pad=(hi-lo)*.08||1
  const deg=u==='°F'||u==='°C'
  y0=deg?Math.floor(lo-.5):ch.signed?lo-pad:Math.max(0,lo-pad);y1=deg?Math.ceil(hi+.5):hi+pad
  if(!ch.signed&&(u==='$M'||u==='MW'||u==='units'||u==='Mgal'))y0=0
 }
 const X=t=>L+(t-x0)/(x1-x0)*(w-L-R),Y=v=>T_+(y1-v)/(y1-y0)*(h-T_-B)
 geo={X,Y,x0,x1,L,R,w,h,T:T_,B}
 g.font=T.font
 for(const[a,b,lab,kind]of ch.shade||[]){
  const A=X(Math.max(a,x0)),Bx=X(Math.min(b,x1))
  g.fillStyle=SHADE[kind]||SHADE.info;g.fillRect(A,T_,Bx-A,h-T_-B)
  g.fillStyle=T.label;g.textAlign='left';g.fillText(lab,A+5,T_+12)
 }
 if(ch.validated){g.fillStyle=T.tested;g.fillRect(X(0),T_,X(ch.validated)-X(0),h-T_-B);g.fillStyle=T.label;g.textAlign='left';g.fillText('tested',X(0)+5,T_+12)}
 const span=y1-y0,raw=span/5,mag=Math.pow(10,Math.floor(Math.log10(raw))),step=Math.max([1,2,2.5,5,10].map(k=>k*mag).find(k=>k>=raw),u==='units'?1:0)
 g.strokeStyle=T.grid;g.lineWidth=1;g.fillStyle=T.axis;g.textAlign='right'
 for(let v=Math.ceil(y0/step)*step;v<=y1+1e-9;v+=step){g.beginPath();g.moveTo(L,Math.round(Y(v))+.5);g.lineTo(w-R,Math.round(Y(v))+.5);g.stroke();g.fillText(yfmt(v,u),L-8,Y(v)+4)}
 g.textAlign='center'
 for(const[t,lab]of ch.ticks||[])if(t>=x0&&t<=x1)g.fillText(lab,Math.min(Math.max(X(t),L+14),w-R-18),h-7)
 if(ch.limit){
  g.strokeStyle=T.limit;g.setLineDash([5,4]);g.beginPath();g.moveTo(L,Y(ch.limit.v));g.lineTo(w-R,Y(ch.limit.v));g.stroke();g.setLineDash([])
  g.fillStyle=T.limit;g.textAlign='left';g.fillText(m(ch.limit.label),L+6+(ch.validated?X(ch.validated)-L:0),Y(ch.limit.v)-6)
 }
 const xe=x0+(x1-x0)*p
 g.save();g.beginPath();g.rect(0,0,X(xe)+1,h);g.clip()
 const pts=s=>s.t.map((t,i)=>i).filter(i=>s.t[i]>=x0&&s.t[i]<=x1)
 for(const s of ch.series){
  const k=pts(s);if(s.lo.every((v,i)=>v===s.hi[i]))continue
  g.fillStyle=C[s.role]+T.band;g.beginPath()
  k.forEach((i,j)=>j?g.lineTo(X(s.t[i]),Y(s.hi[i])):g.moveTo(X(s.t[i]),Y(s.hi[i])))
  k.slice().reverse().forEach(i=>g.lineTo(X(s.t[i]),Y(s.lo[i])));g.fill()
 }
 for(const s of ch.series){
  const k=pts(s)
  g.strokeStyle=C[s.role];g.lineWidth=2;g.shadowColor=C[s.role];g.shadowBlur=s.role==='base'?0:T.glow
  g.setLineDash(s.role==='alt'?[6,4]:[]);g.beginPath()
  k.forEach((i,j)=>j?g.lineTo(X(s.t[i]),Y(s.mid[i])):g.moveTo(X(s.t[i]),Y(s.mid[i])));g.stroke();g.setLineDash([]);g.shadowBlur=0
  if(ch.x==='month')k.forEach(i=>{g.fillStyle=C[s.role];g.beginPath();g.arc(X(s.t[i]),Y(s.mid[i]),4,0,7);g.fill();g.strokeStyle=T.dot;g.lineWidth=2;g.stroke()})
 }
 g.restore()
 $('plot').setAttribute('aria-label',m(ch.title+'. '+cur.kpis.filter(k=>k.value!=='—').map(k=>k.label+': '+k.value+(k.sub?' ('+k.sub+')':'')).join('. ')))
 mini(p)
}
function mini(p){
 const mi=cur.chart.mini;if(!mi)return
 const[g,w,h]=canvas($('mini')),{X,x0,x1}=geo
 const all=mi.series.flatMap(s=>s.v.filter((v,i)=>s.t[i]>=x0&&s.t[i]<=x1)),mx=Math.max(...all,1)*1.08
 const Y=v=>h-3-Math.max(v,0)/mx*(h-16)
 g.save();g.beginPath();g.rect(0,0,X(x0+(x1-x0)*p)+1,h);g.clip()
 for(const s of mi.series){
  const k=s.t.map((t,i)=>i).filter(i=>s.t[i]>=x0&&s.t[i]<=x1)
  if(mi.peak||s.role==='plan'){g.fillStyle=C[s.role]+'33';g.beginPath();g.moveTo(X(s.t[k[0]]),h-3);k.forEach(i=>g.lineTo(X(s.t[i]),Y(s.v[i])));g.lineTo(X(s.t[k.at(-1)]),h-3);g.closePath();g.fill()}
  g.strokeStyle=C[s.role];g.lineWidth=1.6;g.beginPath();k.forEach((i,j)=>j?g.lineTo(X(s.t[i]),Y(s.v[i])):g.moveTo(X(s.t[i]),Y(s.v[i])));g.stroke()
 }
 g.restore()
 g.font=T.font;g.fillStyle=T.label
 if(mi.peak){
  const s=mi.series[0],k=s.t.map((t,i)=>i).filter(i=>s.t[i]>=x0&&s.t[i]<=x1),top=k.reduce((a,i)=>s.v[i]>s.v[a]?i:a,k[0])
  g.textAlign=X(s.t[top])>w-130?'right':'left'
  g.fillText('peak $'+Math.round(s.v[top]).toLocaleString()+'/MWh at '+tlabel(Math.floor(s.t[top])),X(s.t[top])+(g.textAlign==='left'?7:-7),11)
  $('mini').setAttribute('aria-label','Electricity price peaks at $'+Math.round(s.v[top])+' per MWh around '+tlabel(Math.floor(s.t[top])))
 }else{
  g.textAlign='left';g.fillStyle=T.axis;g.fillText(Math.round(mx/1.08)+' '+(mi.unit||'MW'),geo.L-40,11)
  $('mini').setAttribute('aria-label',mi.title+': '+mi.series.map(s=>s.label).join(' and '))
 }
}
function hover(e){
 if(!cur||!geo)return
 const b=$('plot').getBoundingClientRect(),x=e.clientX-b.left,{L,R,w,x0,x1}=geo,ch=cur.chart
 if(x<L||x>w-R){$('tip').hidden=true;return}
 const t=x0+(x-L)/(w-L-R)*(x1-x0)
 const near=(arr,v)=>arr.reduce((a,q,j)=>Math.abs(q-v)<Math.abs(arr[a]-v)?j:a,0)
 const rows=ch.series.map(s=>{const i=near(s.t,t),r=el('div'),c=el('i');c.style.background=C[s.role];r.append(c,s.label+': '+vfmt(s.mid[i],ch.unit)+(s.lo[i]!==s.hi[i]?' ('+vfmt(s.lo[i],ch.unit)+' to '+vfmt(s.hi[i],ch.unit)+')':''));return r})
 if(ch.mini)ch.mini.series.forEach(s=>{const i=near(s.t,t),r=el('div'),c=el('i');c.style.background=C[s.role];c.style.opacity=.6;r.append(c,s.label+': '+vfmt(s.v[i],ch.mini.unit));rows.push(r)})
 const tip=$('tip');tip.hidden=false
 tip.replaceChildren(el('b',null,tlabel(ch.x==='month'?Math.round(t):t)),...rows)
 tip.style.left=Math.min(Math.max(x-tip.offsetWidth/2,0),b.width-tip.offsetWidth)+'px'
}
$('plot').addEventListener('pointermove',hover)
$('plot').addEventListener('pointerleave',()=>{$('tip').hidden=true})
new ResizeObserver(()=>{cancelAnimationFrame(anim);draw(1)}).observe($('plot'))

$('form').onsubmit=e=>{
 e.preventDefault()
 const q=$('q').value.trim();if(!q||busy||!site)return
 $('q').value=''
 const id=match(q);id?ask(id,q):fallback(q)
}
{
 const[a,b]=decodeURIComponent(location.hash.slice(1)).split('/')
 const known=SITES.some(s=>s.id===a)
 open(known?a:'cold-store',known?b:a) // old links like #generator open the cold store
}
