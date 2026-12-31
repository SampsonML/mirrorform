(()=>{
 const frame=document.querySelector('.pair'),[left,right]=frame.querySelectorAll('div')
 const control=document.querySelector('.scene-controls'),toggle=control.querySelector('#run'),buttons=[...control.querySelectorAll('.pick')]
 const wave=frame.querySelector('svg'),physical=left.querySelector('img'),mesh=right.querySelector('img')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const systems=[
  ['mine','Power flow','Open-pit mine with a solar array, battery storage and an ore crusher',[
   'M240 472L406 547L517 490L516 444L423 396L314 345L220 284L220 144',
   'M623 366L520 411L423 362L317 313L244 259L244 150']],
  ['warehouse','Cold air circulation','Cutaway of a refrigerated warehouse with cooling fans, compressors and pallet racks',[
   'M369 170 C436 135 528 204 650 258 S687 407 612 436 C537 465 558 330 498 295',
   'M400 159 C468 126 584 198 686 243 S723 430 640 459 C562 490 522 356 473 321',
   'M347 180 C428 154 496 217 596 268 S637 390 596 403']],
  ['datacenter','Coolant flow','AI data center with server aisles and overhead cooling pipes',[
   'M101 343 V249 Q101 237 116 232 L287 170 L723 283 Q740 287 740 301 V391',
   'M721 401 V315 Q721 300 706 296 L287 188 L128 244 Q114 250 114 263 V344',
   'M427 221 V258 L197 368 V421','M610 268 V309 L391 437 V480']],
  ['wind','Wind flow','Three offshore wind turbines and an electrical substation',[-2,-1,0,1,2].map(y=>
   'M33 '+(175+y*32)+' C195 '+(151+y*26)+' 233 '+(165+y*16)+' 284 '+(157+y*17)+' S445 '+(169+y*25)+' 488 '+(163+y*18)+' S645 '+(208+y*15)+' 790 '+(227+y*29))]
 ]
 const files=systems.map(([key])=>['','-twin'].map(s=>{const img=new Image();img.src='assets/'+key+s+'.webp';return img}))
 const clone=physical.cloneNode();clone.alt='';clone.className='overlay';clone.setAttribute('aria-hidden','true')
 right.append(clone)
 const ns='http://www.w3.org/2000/svg',flow=document.createElementNS(ns,'svg')
 flow.setAttribute('viewBox','0 0 836 712');flow.setAttribute('class','overlay flow');flow.setAttribute('aria-hidden','true');right.append(flow)
 wave.append(wave.querySelector('path').cloneNode(true))
 let current=0,elapsed=0,last=0,paused=reduce.matches,visible=true,raf=0
 let intro=!paused,transition=null,queued=null
 const hold=2600,duration=2520
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 // Separate the original blades from the towers once, in artwork coordinates.
 const windIndex=systems.findIndex(([name])=>name==='wind')
 const rotors=[
  [[306,175,163,414,11,8],[488,182,414,570,7,5],[650,225,570,732,7,5]],
  [[297,175,151,406,11,8],[482,182,406,565,7,5],[645,225,565,730,7,5]]
 ]
 const periods=[6100,5250,5650]
 const surface=(w=836,h=712)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h
  return c
 }
 function turbineLayer(image,side){
  const base=surface(),baseCtx=base.getContext('2d')
  baseCtx.drawImage(image,0,0)
  const blades=rotors[side].map(([x,y,a,b,r,half])=>{
   const bottom=y+(r===11?94:54)
   const sprite=surface(b-a,bottom),ctx=sprite.getContext('2d')
   ctx.drawImage(image,-a,0)
   baseCtx.clearRect(a,0,b-a,bottom)
   for(let row=y+r;row<bottom;row++){
    const width=half+Math.min(10,Math.floor((row-y-r)*.48))
    ctx.clearRect(x-a-width,row,2*width,1)
    baseCtx.drawImage(image,x-width,row,width*2,1,x-width,row,width*2,1)
   }
   baseCtx.drawImage(image,x-half,y+r+4,half*2,2,x-half,y+2,half*2,r-2)
   return {sprite,x,y,a}
  })
  const layer=surface(),ctx=layer.getContext('2d')
  layer.className='overlay';layer.setAttribute('aria-hidden','true')
  return {layer,draw(ms){
   ctx.clearRect(0,0,836,712);ctx.drawImage(base,0,0)
   for(let i=2;i>=0;i--){
    const {sprite,x,y,a}=blades[i]
    ctx.save();ctx.translate(x,y)
    ctx.rotate(2*Math.PI*(ms%periods[i])/periods[i])
    ctx.drawImage(sprite,a-x,-y);ctx.restore()
   }
  }}
 }
 let wind=null,rotorTime=0
 const copy=surface(),copyCtx=copy.getContext('2d')
 copy.className='overlay';copy.setAttribute('aria-hidden','true')
 function turn(dt){
  if(current!==windIndex&&transition?.to!==windIndex)return
  if(!ready(windIndex))return
  if(!wind){
   wind=files[windIndex].map(turbineLayer)
   physical.after(wind[0].layer);mesh.after(wind[1].layer);clone.after(copy)
   showWind()
  }
  rotorTime+=dt
  wind.forEach(w=>w.draw(rotorTime))
  if(current===windIndex){
   copyCtx.clearRect(0,0,836,712);copyCtx.drawImage(wind[0].layer,0,0)
  }
 }
 function showWind(){
  if(!wind)return
  const on=current===windIndex&&!reduce.matches
  for(const el of [physical,mesh,clone])el.style.opacity=on?'0':''
  for(const el of [wind[0].layer,wind[1].layer,copy])el.hidden=!on
 }
 files[windIndex].forEach(img=>img.addEventListener('load',()=>{
  if(current===windIndex){turn(0);showWind();opening(intro?elapsed:2800)}
 }))
 function scene(i){
  current=i
  const [,effect,description,lines]=systems[i]
  physical.src=clone.src=files[i][0].src;mesh.src=files[i][1].src
  turn(0);showWind()
  physical.alt=description;mesh.alt='Copper wireframe of the same system illustrating '+effect.toLowerCase()
  left.querySelector('span').textContent=buttons[i].getAttribute('aria-label')
  right.querySelector('span').textContent='Digital twin · '+effect.toLowerCase()
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  flow.replaceChildren()
  lines.forEach((d,j)=>{
   for(const type of ['trace','moving']){
    const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('class',type)
    p.setAttribute('pathLength','100');p.style.animationDelay=(-.35*j)+'s';flow.append(p)
   }
  })
 }
 function opening(t){
  const travel=ease((t-540)/1840),reveal=ease((t-770)/1600)
  const split=(frame.clientWidth-left.offsetWidth)/2*(1-travel)
  left.style.transform='translateX('+split+'px)'
  right.style.transform='translateX('+(-split)+'px)'
  right.style.opacity=ease((t-540)/250)
  clone.style.clipPath='inset(0 0 0 '+reveal*100+'%)'
  mesh.style.clipPath='inset(0 '+(1-reveal)*100+'% 0 0)'
  if(wind){
   copy.style.clipPath=clone.style.clipPath
   wind[1].layer.style.clipPath=mesh.style.clipPath
  }
  flow.style.opacity=ease((t-2030)/580)
  wave.style.opacity=ease((t-1870)/550)
  frame.querySelectorAll('span').forEach(el=>el.style.opacity=ease((t-1680)/650))
 }
 // Register the left edge, near corner, and right edge of each tabletop.
 // Each anchor gives x, upper silhouette, and bottom elevation in source pixels.
 const anchors=[
  [[18,269,470],[215,132,579],[423,55,681],[625,79,577],[817,233,472]],
  [[11,336,373],[218,163,498],[421,103,617],[627,173,538],[825,428,458]],
  [[18,394,419],[258,155,519],[494,133,614],[656,179,506],[816,379,401]],
  [[57,389,495],[241,319,589],[419,300,681],[599,324,594],[780,384,500]]
 ]
 left.style.zIndex='1'
 const layers=[left].map(el=>{
  const canvas=document.createElement('canvas')
  canvas.className='overlay';canvas.setAttribute('aria-hidden','true')
  canvas.width=640;canvas.height=545;canvas.hidden=true
  el.insertBefore(canvas,el.firstChild)
  return canvas
 })
 const cache=new Map()
 function ready(i){return files[i].every(im=>im.naturalWidth&&im.complete)}
 function mapping(a,b){
  const key=a+':'+b
  if(cache.has(key))return cache.get(key)
  const field=[]
  for(let x=0;x<640;x++){
   const u=x*836/640
   let k=0
   while(k<3&&u>anchors[a][k+1][0])k++
   const f=(u-anchors[a][k][0])/(anchors[a][k+1][0]-anchors[a][k][0])
   const point=i=>anchors[i][k].map((p,j)=>p+(anchors[i][k+1][j]-p)*f)
   const src=point(a),dst=point(b)
   field.push({dx:dst[0]-u,dy:dst[2]-src[2],base:src[2],
    scale:Math.min(1.6,Math.max(.65,(dst[2]-dst[1])/Math.max(130,src[2]-src[1])))-1})
  }
  cache.set(key,field);return field
 }
 function morph(t){
  const {from,to}=transition
  opening(2700*(1-ease(t/.57)))
  if(t<.44)return
  const progress=ease((t-.44)/.56)
  if(physical.style.visibility!=='hidden'){
   layers[0].hidden=false
   physical.style.visibility='hidden'
   if(wind)wind[0].layer.hidden=true
  }
  const fields=[mapping(from,to),mapping(to,from)]
  layers.forEach((canvas,side)=>{
   const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
   ctx.clearRect(0,0,w,h)
   ctx.globalCompositeOperation='lighter'
   for(let x=0;x<w;x++){
    // Broad moving blend zone; the weights always sum to one.
    const mix=ease(progress*1.85-.85*x/w)
    for(let j=0;j<2;j++){
     const weight=j?mix:1-mix
     if(weight<=0)continue
     const m=fields[1-j][x],p=j?1-progress:progress
     const sx=x*836/w+m.dx*p
     const sw=836/w+(fields[1-j][Math.min(w-1,x+1)].dx-m.dx)*p
     const scale=1/(1+m.scale*p)
     const sy=m.base-(m.base+m.dy*p)*scale
     ctx.globalAlpha=weight
     const idx=j?to:from
     const source=idx===windIndex&&wind?wind[side].layer:files[idx][side]
     ctx.drawImage(source,sx,0,sw,712,x,sy*h/712,1,h*scale)
    }
   }
   ctx.globalAlpha=1
  })
 }
 function start(to){
  if(!ready(to)){queued=to;return}
  queued=null
  const ms=intro?duration*.57*(1-Math.min(elapsed/2700,1)):0
  intro=false
  transition={from:current,to,ms}
 }
 function finish(i,replay=false){
  transition=null;intro=replay;elapsed=0
  scene(i);opening(intro?0:2800)
  layers.forEach(l=>l.hidden=true)
  physical.style.visibility=mesh.style.visibility=''
 }
 function tick(time){
  const dt=last?Math.min(90,time-last):0
  last=time
  turn(dt)
  if(transition){
   transition.ms+=dt
   if(transition.ms>=duration)finish(transition.to,true)
   else morph(transition.ms/duration)
  }else if(queued!==null&&ready(queued)){
   const target=queued;queued=null
   if(target!==current)start(target)
  }else if(intro){
   elapsed+=dt;opening(elapsed)
   if(elapsed>=2700){intro=false;elapsed=0}
  }else if(!paused){
   elapsed+=dt
   if(elapsed>=hold&&queued===null)start((current+1)%systems.length)
  }
  if(!paused||queued!==null||transition)raf=requestAnimationFrame(tick)
 }
 function sync(){
  cancelAnimationFrame(raf);last=0
  frame.classList.toggle('paused',paused||!visible)
  toggle.classList.toggle('play',paused)
  toggle.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow')
  if(visible&&(!paused||queued!==null))raf=requestAnimationFrame(tick)
 }
 function select(i){
  if(reduce.matches||paused){queued=null;finish(i)}
  else if(transition)queued=i
  else if(i!==current)start(i)
  else elapsed=0
  sync()
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i))
 toggle.onclick=()=>{
  paused=!paused
  if(paused)queued=null
  sync()
 }
 reduce.addEventListener('change',()=>{paused=reduce.matches;queued=null;finish(current);sync()})
 new ResizeObserver(()=>{if(intro)opening(elapsed);else if(transition)morph(transition.ms/duration)}).observe(frame)
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(frame)
 control.hidden=false;scene(0);opening(intro?0:2800);sync()
})()
