(()=>{
 const figure=document.querySelector('.discovery'),canvas=figure.querySelector('canvas')
 const ctx=canvas.getContext('2d'),toggle=figure.querySelector('#play-model')
 const buttons=[...figure.querySelectorAll('.stages button')],note=figure.querySelector('figcaption')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 // Known initial air temperature and thermal time constant. The model learns
 // the ambient heat input and the cooling effect, given compressor on/off times.
 const sigma=.24,decay=Math.exp(-1/110)
 const basis=[[0,0]]
 for(let t=0;t<120;t++){
  const on=(t>=30&&t<60)||t>=96
  const [a,b]=basis[t]
  basis.push([a*decay+(1-decay),b*decay-(on?1-decay:0)])
 }
 function model(t,h,c){const [a,b]=basis[t];return 2+a*h+b*c}
 // Reproducible noisy readings, sampled every two minutes.
 let seed=173
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296}
 const samples=Array.from({length:61},(_,i)=>({
  t:i*2,y:model(i*2,16,25)+sigma*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random())
 }))
 const train=samples.filter(s=>s.t<=60),test=samples.filter(s=>s.t>60)
 // Gaussian linear regression. Weighting the first hour's likelihood from
 // zero to one smoothly shows the update from the prior to the fitted model.
 function fit(weight){
  let aa=1/36,ab=0,bb=1/64,u=10*aa,v=14*bb
  for(const {t,y} of train){
   const [a,b]=basis[t],w=weight/sigma**2
   aa+=w*a*a;ab+=w*a*b;bb+=w*b*b
   u+=w*a*(y-2);v+=w*b*(y-2)
  }
  const det=aa*bb-ab*ab,h=(bb*u-ab*v)/det,c=(aa*v-ab*u)/det
  return t=>{
   const [a,b]=basis[t]
   const sd=Math.sqrt(sigma*sigma+(bb*a*a-2*ab*a*b+aa*b*b)/det)
   return [model(t,h,c),1.96*sd]
  }
 }
 const predict=fit(1)
 const mae=test.reduce((s,row)=>s+Math.abs(row.y-predict(row.t)[0]),0)/test.length
 const final='The forecast missed the 30 unseen readings by '+mae.toFixed(2)+' °C on average in this simulation.'
 const copy=[
  'The air warms for 30 minutes with cooling off, then cools as the compressor runs.',
  'The model uses the first hour to estimate how quickly heat enters the room and how much the compressor removes.',
  'Given a longer cooling pause, the model forecasts the next hour. The shaded band shows its uncertainty.',
  'Now compare the forecast with readings the model never saw during fitting.'
 ]
 const times=[0,3200,6800,10600,16200]
 let clock=reduced.matches?16199:0,paused=reduced.matches,active=false,previous=0,raf=0,stage=-1
 let W,H
 function size(){
  W=canvas.clientWidth;H=canvas.clientHeight
  const d=Math.min(3,window.devicePixelRatio||1)
  canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);draw()
 }
 function draw(){
  const k=times.findIndex(t=>t>clock)-1
  const p=clamp((clock-times[k])/(times[k+1]-times[k]))
  const caption=k===3&&p>=.54?final:copy[k]
  if(stage!==k){
   stage=k
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===k))
  }
  if(note.textContent!==caption)note.textContent=caption
  const x=t=>27+(W-45)*t/120,y=a=>H-33-(H-73)*a/9
  const copper='#a8dcf0',paper='#f3f6f8',grey='#7fa9bb'
  ctx.clearRect(0,0,W,H)
  ctx.font='11px ui-monospace,SFMono-Regular,Menlo,monospace';ctx.textBaseline='middle'
  function line(x1,y1,x2,y2,color,w=1){
   ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
  }
  ctx.textAlign='right'
  for(let a=0;a<=8;a+=2){
   line(x(0),y(a),x(120),y(a),'rgba(168,220,240,.09)')
   ctx.fillStyle=grey;ctx.fillText(a,16,y(a))
  }
  ctx.textAlign='center'
  for(let t=0;t<=120;t+=30)ctx.fillText(t===60?'60 min':String(t),x(t),H-13)
  ctx.fillText('°C',12,21)
  ctx.fillText('FIRST HOUR',x(30),21)
  ctx.fillStyle=k>=2?copper:grey;ctx.fillText('FORECAST',x(90),21)
  ctx.setLineDash([4,5]);line(x(60),35,x(60),y(0),'#6f7a83');ctx.setLineDash([])
  const end=k===2?60+Math.round(60*ease(p/.8)):k===3?120:60
  const fn=k===1?fit((Math.exp(6*ease((p-.12)/.78))-1)/(Math.exp(6)-1)):predict
  if(k>=2){
   ctx.beginPath()
   for(let t=60;t<=end;t++){const [mean,w]=fn(t);ctx.lineTo(x(t),y(mean+w))}
   for(let t=end;t>=60;t--){const [mean,w]=fn(t);ctx.lineTo(x(t),y(mean-w))}
   ctx.closePath();ctx.fillStyle='rgba(120,195,225,.3)';ctx.fill()
  }
  if(k>=1){
   ctx.globalAlpha=k===1?ease(p/.14):1
   ctx.beginPath();ctx.lineJoin='round'
   for(let t=0;t<=end;t++)ctx.lineTo(x(t),y(fn(t)[0]))
   ctx.strokeStyle=copper;ctx.lineWidth=2.6;ctx.stroke();ctx.globalAlpha=1
  }
  for(const {t,y:a} of samples){
   const progress=t<=60?(k===0?ease((p*1.24-t/60)*7+.15):1):(k===3?ease((p*2.15-(t-60)/60)*7):0)
   if(!progress)continue
   ctx.globalAlpha=progress;ctx.beginPath();ctx.arc(x(t),y(a),W<350?2.35:3.1,0,Math.PI*2)
   ctx.fillStyle=paper;ctx.fill();ctx.strokeStyle='#11161a';ctx.lineWidth=.8;ctx.stroke()
  }
  ctx.globalAlpha=1
 }
 function frame(t){
  if(previous)clock=(clock+Math.min(100,t-previous))%times[4]
  previous=t;draw();raf=requestAnimationFrame(frame)
 }
 function sync(){
  cancelAnimationFrame(raf);previous=0
  toggle.textContent=paused?'Play':'Pause'
  toggle.setAttribute('aria-label',toggle.textContent+' model animation')
  if(active&&!paused&&!document.hidden)raf=requestAnimationFrame(frame)
 }
 buttons.forEach((b,k)=>b.onclick=()=>{
  paused=true;clock=times[k+1]-1;draw();sync()
 })
 toggle.onclick=()=>{if(paused&&clock>=times[4]-1)clock=0;paused=!paused;sync()}
 reduced.addEventListener('change',()=>{paused=reduced.matches;if(paused)clock=times[4]-1;draw();sync()})
 document.addEventListener('visibilitychange',sync)
 new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync()},{threshold:.15}).observe(figure)
 new ResizeObserver(size).observe(canvas)
 size();sync();document.fonts.ready.then(draw)
})()
