const $=id=>document.getElementById(id)
const still=matchMedia('(prefers-reduced-motion: reduce)')
function menu(open){
 $('menu').setAttribute('aria-expanded',open)
 $('menu').textContent=open?'Close':'Menu'
 $('links').classList.toggle('open',open)
}
$('menu').onclick=()=>menu(!$('links').classList.contains('open'))
$('links').onclick=()=>menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('links').classList.contains('open')){menu(false);$('menu').focus()}})

const C={base:'#8d9aa7',plan:'#a8dcf0',alt:'#5aa6c4',risk:'#f2937a'}
const words={
 'peak-shutdown':['switch','off','3','7','spike','afternoon','turn off'],
 'cheapest-safe':['cheapest','cheap','best','save','saving','safe plan','money'],
 'third-compressor':['compressor','booster','third','add','extra','equipment'],
 'ride-through':['power fail','power cut','how long','ride','last','blackout','without power'],
 'how-sure':['sure','confident','certain','uncertain','trust','accurate','probe'],
 'planned-outage':['utility','planned','known','8 hour','8-hour','warned','scheduled','tomorrow'],
 'generator':['generator','backup','diesel','24']
}
let D,cur,busy=false
const m=s=>String(s).replace(/-(?=\d)/g,'−')
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
const wait=ms=>new Promise(r=>setTimeout(r,still.matches?0:ms))

function bottom(){const l=$('log');l.scrollTop=l.scrollHeight}
function user(text){
 const d=el('div','msg user');d.append(el('div','who','You'),el('div','q',text));$('log').append(d);bottom()
}
async function ask(id,text){
 if(busy)return
 const s=D.scenarios.find(x=>x.id===id)
 busy=true
 document.querySelectorAll('#chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id))
 user(text||s.question)
 const d=el('div','msg bot');d.append(el('div','who','Mirrorform twin'));$('log').append(d)
 for(const c of s.calls){
  const r=el('p','running','Running '+c.tool+'…');d.append(r);bottom()
  await wait(650)
  const t=el('details','tool'),sm=el('summary')
  sm.append(el('span',null,'Ran '),el('code',null,c.tool))
  t.append(sm,el('pre',null,JSON.stringify({input:c.input,output:c.output},null,1)))
  r.replaceWith(t)
 }
 show(s)
 for(const p of s.answer){await wait(260);d.append(el('p',null,p));bottom()}
 for(const w of s.warnings){const p=el('p','warn');p.append(el('b',null,'What the twin hasn’t seen: '),document.createTextNode(m(w)));d.append(p)}
 bottom();busy=false
}
function fallback(text){
 user(text)
 const d=el('div','msg bot');d.append(el('div','who','Mirrorform twin'))
 d.append(el('p',null,'This recorded demo can answer the questions below. The live version will let you ask anything about the site.'))
 $('log').append(d);bottom()
}
function match(q){
 q=q.toLowerCase()
 let best=null,score=0
 for(const[id,w]of Object.entries(words)){const n=w.filter(x=>q.includes(x)).length;if(n>score){score=n;best=id}}
 return best
}

function show(s){
 cur=s
 $('ctitle').textContent=m(s.chart.title)
 $('key').replaceChildren(...s.chart.series.map(x=>{const k=el('span');const i=el('i');i.style.background=C[x.role]+'55';i.style.borderColor=C[x.role];if(x.role==='alt')i.style.borderTopStyle='dashed';k.append(i,document.createTextNode(x.label));return k}))
 $('cards').replaceChildren(...s.verdicts.map(v=>{
  const c=el('div','card'+(v.safe===true?' ok':v.safe===false?' bad':''))
  c.append(el('div','lab',v.label))
  if(v.safe!=null)c.append(el('div','v',(v.safe?'✓ Safe':'! Not safe')))
  c.append(el('div','d',m(v.detail)));return c}))
 $('pricebox').hidden=!s.chart.prices
 draw()
}

function clock(h){h=((h%24)+24)%24;return h===0?'12 am':h===12?'noon':h<12?h+' am':(h-12)+' pm'}
function xfmt(h){return cur.chart.xlabel?h+' h':clock(h)}
function canvas(c){
 const r=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight
 c.width=w*r;c.height=h*r
 const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h)
 return[g,w,h]
}
let geo
function draw(){
 if(!cur)return
 const ch=cur.chart,[g,w,h]=canvas($('plot'))
 const[x0,x1]=ch.hours,L=42,R=10,T=14,B=26
 const all=ch.series.flatMap(s=>s.t.map((t,i)=>t>=x0&&t<=x1?[s.lo[i],s.hi[i]]:[]).flat())
 let y0=Math.floor(Math.min(...all,D.alarm_f)-.5),y1=Math.ceil(Math.max(...all,D.alarm_f)+.5)
 const X=t=>L+(t-x0)/(x1-x0)*(w-L-R),Y=v=>T+(y1-v)/(y1-y0)*(h-T-B)
 geo={X,Y,x0,x1,L,R,w}
 g.font='12px Helvetica Neue, Arial, sans-serif'
 // shaded windows
 for(const[a,b,lab]of ch.shade||[]){
  g.fillStyle=lab==='pre-cool'?'rgba(90,166,196,.13)':'rgba(242,147,122,.11)'
  g.fillRect(X(Math.max(a,x0)),T,X(Math.min(b,x1))-X(Math.max(a,x0)),h-T-B)
  g.fillStyle='#9aa6b0';g.textAlign='left';g.fillText(lab,X(Math.max(a,x0))+4,T+12)
 }
 if(ch.validated){
  g.fillStyle='rgba(168,220,240,.08)';g.fillRect(X(0),T,X(ch.validated)-X(0),h-T-B)
  g.fillStyle='#9aa6b0';g.textAlign='left';g.fillText('tested',X(0)+4,T+12)
 }
 // grid and axes
 const step=y1-y0>12?4:y1-y0>6?2:1
 g.strokeStyle='#2b3137';g.lineWidth=1;g.fillStyle='#9aa6b0';g.textAlign='right'
 for(let v=Math.ceil(y0/step)*step;v<=y1;v+=step){g.beginPath();g.moveTo(L,Y(v)+.5);g.lineTo(w-R,Y(v)+.5);g.stroke();g.fillText(m(v)+'°',L-7,Y(v)+4)}
 const xs=ch.xlabel?4:6
 g.textAlign='center'
 for(let t=Math.ceil(x0/xs)*xs;t<=x1;t+=xs)g.fillText(xfmt(t),Math.min(Math.max(X(t),L+14),w-R-20),h-7)
 // alarm
 g.strokeStyle='#f2937a';g.setLineDash([5,4]);g.beginPath();g.moveTo(L,Y(D.alarm_f));g.lineTo(w-R,Y(D.alarm_f));g.stroke();g.setLineDash([])
 g.fillStyle='#f2937a';g.textAlign='left';g.fillText('alarm −5 °F',L+6+(ch.validated?X(ch.validated)-L:0),Y(D.alarm_f)-5)
 // bands then lines
 for(const s of ch.series){
  const k=s.t.map((t,i)=>i).filter(i=>s.t[i]>=x0&&s.t[i]<=x1)
  g.fillStyle=C[s.role]+'33';g.beginPath()
  k.forEach((i,j)=>j?g.lineTo(X(s.t[i]),Y(s.hi[i])):g.moveTo(X(s.t[i]),Y(s.hi[i])))
  k.slice().reverse().forEach(i=>g.lineTo(X(s.t[i]),Y(s.lo[i])));g.fill()
 }
 for(const s of ch.series){
  const k=s.t.map((t,i)=>i).filter(i=>s.t[i]>=x0&&s.t[i]<=x1)
  g.strokeStyle=C[s.role];g.lineWidth=2;g.setLineDash(s.role==='alt'?[6,4]:[]);g.beginPath()
  k.forEach((i,j)=>j?g.lineTo(X(s.t[i]),Y(s.mid[i])):g.moveTo(X(s.t[i]),Y(s.mid[i])));g.stroke();g.setLineDash([])
 }
 $('plot').setAttribute('aria-label',m(ch.title+'. '+cur.verdicts.map(v=>v.label+': '+(v.safe==null?'':v.safe?'safe, ':'not safe, ')+v.detail).join('. ')))
 prices()
}
function prices(){
 const p=cur.chart.prices;if(!p)return
 const[g,w,h]=canvas($('price')),{X,x0,x1}=geo
 const k=p.t.map((t,i)=>i).filter(i=>p.t[i]>=x0&&p.t[i]<=x1),mx=Math.max(...k.map(i=>p.usd_mwh[i]),50)
 const Y=v=>h-4-Math.max(v,0)/mx*(h-14)
 g.fillStyle='rgba(168,220,240,.28)';g.strokeStyle='#a8dcf0';g.lineWidth=1.5;g.beginPath();g.moveTo(X(p.t[k[0]]),h-4)
 k.forEach(i=>g.lineTo(X(p.t[i]),Y(p.usd_mwh[i])));g.lineTo(X(p.t[k.at(-1)]),h-4);g.closePath();g.fill()
 g.beginPath();k.forEach((i,j)=>j?g.lineTo(X(p.t[i]),Y(p.usd_mwh[i])):g.moveTo(X(p.t[i]),Y(p.usd_mwh[i])));g.stroke()
 const top=k.reduce((a,i)=>p.usd_mwh[i]>p.usd_mwh[a]?i:a,k[0])
 g.fillStyle='#cfd7dc';g.font='12px Helvetica Neue, Arial, sans-serif';g.textAlign=X(p.t[top])>w-90?'right':'left'
 g.fillText('$'+Math.round(p.usd_mwh[top]).toLocaleString()+' at '+clock(Math.floor(p.t[top])),X(p.t[top])+(g.textAlign==='left'?6:-6),12)
 $('price').setAttribute('aria-label','Electricity price peaks at $'+Math.round(p.usd_mwh[top])+' per MWh around '+clock(Math.floor(p.t[top])))
}
function hover(e){
 if(!cur||!geo)return
 const b=$('plot').getBoundingClientRect(),x=e.clientX-b.left,{X,x0,x1,L,R,w}=geo
 if(x<L||x>w-R){$('tip').hidden=true;return}
 const t=x0+(x-L)/(w-L-R)*(x1-x0)
 const rows=cur.chart.series.map(s=>{let i=0,dd=1e9;s.t.forEach((v,j)=>{const q=Math.abs(v-t);if(q<dd){dd=q;i=j}});return s.label+': '+m(s.mid[i].toFixed(1))+' °F ('+m(s.lo[i].toFixed(1))+' to '+m(s.hi[i].toFixed(1))+')'})
 const tip=$('tip');tip.hidden=false
 tip.replaceChildren(el('b',null,cur.chart.xlabel?t.toFixed(1)+' h after the power fails':clock(Math.floor(t))+(t%1>=.5?' (half past)':'')),...rows.map(r=>{const d=el('div',null,r);return d}))
 tip.style.left=Math.min(Math.max(x-tip.offsetWidth/2,0),b.width-tip.offsetWidth)+'px';tip.style.top='6px'
}
$('plot').addEventListener('pointermove',hover)
$('plot').addEventListener('pointerleave',()=>{$('tip').hidden=true})
const ro=new ResizeObserver(draw);ro.observe($('plot'))

$('form').onsubmit=e=>{
 e.preventDefault()
 const q=$('q').value.trim();if(!q||busy)return
 $('q').value=''
 const id=match(q);id?ask(id,q):fallback(q)
}
fetch('demo-data.json').then(r=>r.json()).then(j=>{
 D=j
 $('chips').replaceChildren(...D.scenarios.map(s=>{const b=el('button',null,s.short);b.type='button';b.dataset.id=s.id;b.setAttribute('aria-pressed','false');b.onclick=()=>ask(s.id);return b}))
 const s=D.scenarios.find(x=>'#'+x.id===location.hash)||D.scenarios[0]
 user(s.question)
 const d=el('div','msg bot');d.append(el('div','who','Mirrorform twin'))
 for(const c of s.calls){const t=el('details','tool'),sm=el('summary');sm.append(el('span',null,'Ran '),el('code',null,c.tool));t.append(sm,el('pre',null,JSON.stringify({input:c.input,output:c.output},null,1)));d.append(t)}
 s.answer.forEach(p=>d.append(el('p',null,p)))
 $('log').append(d)
 document.querySelector(`#chips [data-id="${s.id}"]`).setAttribute('aria-pressed','true')
 for(const w of s.warnings){const p=el('p','warn');p.append(el('b',null,'What the twin hasn’t seen: '),document.createTextNode(m(w)));d.append(p)}
 show(s)
}).catch(()=>{$('log').append(el('p',null,'The demo data could not be loaded.'))})
