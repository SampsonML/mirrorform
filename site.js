const $=id=>document.getElementById(id)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
function menu(open){
 $('menu').setAttribute('aria-expanded',open)
 $('menu').textContent=open?'Close':'Menu'
 $('links').classList.toggle('open',open)
}
$('menu').onclick=()=>menu(!$('links').classList.contains('open'))
$('links').onclick=()=>menu(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('links').classList.contains('open')){menu(false);$('menu').focus()}})
const video=document.querySelector('video')
let paused=motion.matches
function play(){video.play().catch(()=>{})}
video.onplay=()=>{$('motion').textContent='Pause';$('motion').setAttribute('aria-label','Pause animation')}
video.onpause=()=>{$('motion').textContent='Play';$('motion').setAttribute('aria-label','Play animation')}
$('motion').onclick=()=>{paused=!video.paused;paused?video.pause():play()}
new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting)video.pause()
 else if(!paused)play()
}).observe(video)
const tabs=[...document.querySelectorAll('[data-mode]')]
let cold=true
const input=$('setting'),canvas=$('chart'),c=canvas.getContext('2d')
function choose(isCold){
 cold=isCold
 tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===(cold?'cold':'mine')))
 $('question').textContent=cold?'How long can cooling pause?':'When should the crusher start?'
 $('explain').textContent=cold?'A cold room starts at −22 °C. Try pausing the compressor and watch the air temperature rise before cooling restarts.':'As solar output falls, a battery supplies the mine. Shift a 30-minute crushing run and check how much energy remains for pumps and ventilation.'
 $('parameter').textContent=cold?'Cooling pause':'Crusher start'
 $('maximum').textContent=cold?'120 min':'90 min'
 input.max=cold?120:90
 input.value=cold?45:30
 $('trace').textContent=cold?'Air temperature':'Battery charge'
 $('limit').textContent=cold?'Air limit':'Reserve'
 $('measure').textContent=cold?'Room temperature (°C)':'Battery charge (%)'
 $('assumptions').textContent=cold?'Air starts at −22 °C and warms towards 18 °C with a 10-hour thermal time constant. When the compressor restarts, air cools towards −26 °C with a 40-minute time constant until it reaches −22 °C. The example limit is −18 °C. Air temperature alone cannot establish product safety.':'A 2 MWh battery starts at 80% charge. Solar output falls linearly from 1.8 MW to zero over 150 minutes. The mine draws 1 MW plus 1.2 MW during crushing. Surplus solar is curtailed, and the battery supplies any shortfall without losses. The reserve is 25%. This example omits generator dispatch and power limits.'
 update()
}
function update(){
 const v=Number(input.value)
 $('value').textContent=v+' min'
 input.setAttribute('aria-valuetext',v+' minutes')
 const data=[cold?-22:80]
 for(let t=0;t<150;t++){
  const last=data[t]
  const load=1+(t>=v&&t<v+30?1.2:0)
  const solar=1.8*(1-(t+.5)/150)
  data.push(cold?(t<v?18+(last-18)*Math.exp(-1/600):Math.max(-22,-26+(last+26)*Math.exp(-1/40))):last-Math.max(0,load-solar)*100/120)
 }
 const peak=Math.max(...data),remaining=data[150]
 const result=cold?'Peak: '+peak.toFixed(1).replace('-','−')+' °C. '+(peak>-18?'The air exceeds the −18 °C limit.':'The air stays within the −18 °C limit.'):'Final charge: '+remaining.toFixed(1)+'%. '+(remaining<25?'The battery falls below its reserve.':'The battery stays above its reserve.')
 $('result').textContent=result
 canvas.setAttribute('aria-label',$('measure').textContent+' over 150 minutes. '+result)
 const W=canvas.clientWidth,H=canvas.clientHeight,D=Math.min(devicePixelRatio,3)
 canvas.width=W*D;canvas.height=H*D;c.scale(D,D)
 const low=cold?-24:0,high=cold?-12:100
 const x=t=>34+(W-52)*t/150,y=a=>H-40-(a-low)/(high-low)*(H-68)
 c.font='13px Arial';c.textBaseline='middle';c.textAlign='right'
 c.fillStyle='#f5e5db';c.fillRect(x(cold?0:v),28,x(cold?v:v+30)-x(cold?0:v),H-68)
 const line=(y0,color)=>{c.beginPath();c.moveTo(x(0),y0);c.lineTo(x(150),y0);c.strokeStyle=color;c.stroke()}
 for(let a=low;a<=high;a+=cold?3:25){
  line(y(a),'#d9d3cb');c.fillStyle='#5a544f';c.fillText(a,27,y(a))
 }
 c.setLineDash([5,5]);c.lineWidth=1.6;line(y(cold?-18:25),'#696259');c.setLineDash([])
 c.textAlign='center'
 for(let i=0;i<=150;i+=30)c.fillText(i,x(i),H-23)
 c.font='13px Space,Arial';c.fillText('Minutes',W/2+8,H-7)
 c.lineWidth=3;c.lineJoin='round';c.strokeStyle='#b94e20';c.beginPath()
 data.forEach((a,t)=>c.lineTo(x(t),y(a)));c.stroke()
 const time=cold?v:v+30
 c.fillStyle='#b94e20';c.beginPath();c.arc(x(time),y(data[time]),5,0,Math.PI*2);c.fill()
 if(v||!cold)c.fillText(cold?'Cooling off':'Crusher on',Math.min(W-42,Math.max(68,x(cold?v/2:v+15))),13)
}
tabs.forEach(b=>b.onclick=()=>choose(b.dataset.mode==='cold'))
$('reset').onclick=()=>choose(cold)
input.oninput=update
choose(false)
new ResizeObserver(update).observe(canvas)
document.fonts.ready.then(update)
if(!motion.matches){
 const wave=document.querySelector('.pair path');wave.parentNode.append(wave.cloneNode(true))
 const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
  if(!isIntersecting)return
  target.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:620,easing:'ease-out',delay:Number(target.dataset.delay)||0,fill:'backwards'})
  observer.unobserve(target)
 }),{threshold:.08})
 document.querySelectorAll('h1,.hero p,.hero .action,.pair div,h2,.block p,article,.experiment,.orbit').forEach((el,i)=>{el.dataset.delay=(i%4)*65;observer.observe(el)})
}
