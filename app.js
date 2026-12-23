const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s)
const header=$('header'),menu=$('.menu'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
function toggle(open){
 header.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',open)
}
menu.onclick=()=>toggle(!header.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){toggle(false);menu.focus()}})
function progress(){
 header.classList.toggle('scrolled',scrollY>35)
 $('.progress').style.transform='scaleX('+scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+')'
}
addEventListener('scroll',progress,{passive:true})
addEventListener('resize',progress);progress()
$('.belt').append($('.belt>div').cloneNode(true))

// Observe each untransformed card. Only the cards entering together share a queue.
const gallery=(()=>{
 const tiles=[...$$('#work .tile')]
 const groups=[...$$('#work .group')]
 const narrow=matchMedia('(max-width:810px), (pointer:coarse)')
 const visible=new Set(),animations=new Map()
 let ready=false,nextStart=0,watch,queueTimer=0
 function stop(tile){
  const run=animations.get(tile)
  if(run){run.cancel();animations.delete(tile)}
 }
 function reveal(tile,instant=false){
  if(!tile.classList.contains('awaiting'))return
  tile.classList.remove('awaiting')
  tile.closest('.group').classList.remove('pending')
  if(instant||reduced.matches)return
  nextStart=performance.now()+410
  const rise=narrow.matches?40:56
  const run=tile.querySelector('.entry').animate([
   {opacity:0,transform:'perspective(1050px) translate3d(0,'+rise+'px,-58px) rotateX(7deg)'},
   {opacity:1,transform:'perspective(1050px) translate3d(0,0,0) rotateX(0deg)'}
  ],{duration:narrow.matches?620:700,fill:'backwards',easing:'cubic-bezier(.19,.88,.25,1)'})
  animations.set(tile,run)
  run.onfinish=()=>{if(animations.get(tile)===run)animations.delete(tile)}
 }
 function flush(){
  if(!ready||reduced.matches)return
  for(const tile of tiles){
   if(!visible.has(tile)||tile.closest('.group').hidden||!tile.classList.contains('awaiting'))continue
   // Start at most one entrance per beat, even after a stalled frame.
   const remaining=nextStart-performance.now()
   if(remaining>0){
    if(!queueTimer)queueTimer=setTimeout(()=>{queueTimer=0;flush()},Math.ceil(remaining))
    return
   }
   reveal(tile)
  }
 }
 function reset(){
  if(watch){watch.disconnect();watch=null}
  clearTimeout(queueTimer);queueTimer=0;visible.clear();nextStart=0
  const enabled=!reduced.matches&&'IntersectionObserver' in window&&!!Element.prototype.animate
  for(const g of groups)g.classList.toggle('pending',enabled)
  for(const tile of tiles){
   stop(tile);tile.classList.toggle('awaiting',enabled)
  }
  if(!enabled)return
  watch=new IntersectionObserver((entries,observer)=>{
   if(observer!==watch||reduced.matches)return
   for(const e of entries){
    const tile=e.target
    if(e.isIntersecting&&e.intersectionRatio>=.12){
     visible.add(tile)
    }else{
     visible.delete(tile)
     if(!e.isIntersecting&&e.boundingClientRect.top>=innerHeight-1&&!tile.matches(':focus')){
      stop(tile);tile.classList.add('awaiting')
     }
    }
   }
   flush()
  },{threshold:[0,.12]})
  tiles.forEach(tile=>watch.observe(tile))
 }
 for(const tile of tiles)tile.addEventListener('focus',()=>{
  stop(tile);reveal(tile,true)
 })
 reduced.addEventListener('change',()=>reset())
 reset()
 return {reset,setReady(value){
  if(value===ready)return
  ready=value
  if(ready)flush()
  else if(!reduced.matches)reset()
 }}
})()

;(()=>{
 const hero=$('.hero'),track=$('.flight'),intro=$('.intro'),space=$('#universe')
 const sky=$('#dust'),ctx=sky.getContext('2d'),work=$('#work'),cue=$('.scroll-cue')
 const small=matchMedia('(max-width:800px), (pointer:coarse)')
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
 let seed=873
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const stars=Array.from({length:550},()=>({
  theta:rand()*Math.PI*2,slot:rand(),orbit:.15+rand()**1.5*.85,
  r:.34+rand()**3*1.1,tint:rand(),phase:rand()*6.28
 }))
 let W,H,view,lead,distance,originX,originY,radius,phone,frame=0,last=0,painted=-1
 let mx=0,my=0,px=0,py=0,position=0,queued=0,starBudget=310
 const fragments=[...document.querySelectorAll('#work>h2,#work>.tabs')]
 function size(){
  queued=0
  if(W!==undefined&&hero.clientWidth!==W)cancelGlide()
  W=hero.clientWidth;H=hero.clientHeight
  view=$('.viewport-meter').offsetHeight
  lead=Math.max(0,H-view)
  distance=Math.max(1,track.offsetHeight-H)
  originX=space.offsetLeft;originY=space.offsetTop
  radius=space.offsetWidth/8.1
  phone=small.matches
  const d=Math.min(devicePixelRatio,phone?1.35:1.55,Math.sqrt(2350000/(W*H)))
  sky.width=Math.round(W*d);sky.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0)
  hero.style.top=-lead+'px'
  position=clamp((scrollY-lead)/distance);painted=-1
  if(reduced.matches){
   cancelGlide();cancelAnimationFrame(frame);frame=0
   for(const el of [space,hero,intro,cue,work,...fragments])el.removeAttribute('style')
   intro.inert=false;work.inert=false;gallery.reset()
   return
  }
  update(position);wake()
 }
 function measure(){if(!queued)queued=requestAnimationFrame(size)}
 function update(p){
  const approach=ease(0,.43,p),fade=ease(.01,.235,p)
  const travel=clamp(p/.744)
  const zoom=Math.exp(Math.log(Math.max(8,Math.hypot(W,view)*.88/radius))*(travel*travel*(1.9-.9*travel)))
  const x=(W/2-originX)*approach-px*13*(1-approach)
  const y=(lead+view*.5-originY)*approach-py*9*(1-approach)
  const bank=approach*6+ease(.21,1,travel)*21
  // Put the camera just above the near side of the disk as it passes the horizon.
  space.style.transform='translate3d(-50%,-50%,0) translate3d('+x+'px,'+y+'px,0) rotate('+bank+'deg) scale('+zoom+') translateY('+(ease(.23,.66,p)*radius*.16)+'px)'
  space.style.opacity=1-ease(.49,.715,p)
  hero.style.setProperty('--veil',1-ease(0,.36,p))
  intro.style.opacity=1-fade
  intro.style.transform='translate3d('+(phone?0:-fade*W*.095)+'px,'+((phone?1:-1)*fade*view*.14)+'px,0) scale('+(1+.11*fade)+')'
  intro.inert=fade>.93
  cue.style.opacity=1-ease(0,.095,p)
  work.inert=p<.62
  work.style.pointerEvents=p<.62?'none':''
  fragments.forEach((el,i)=>{
   const appear=ease(.585+i*.04,.807+i*.044,p)
   el.style.opacity=appear
   el.style.transform=appear===1?'none':'translate3d(0,'+((1-appear)*16)+'px,0) scale('+(.58+appear*.42)+')'
  })
  work.style.opacity=ease(.595,.71,p)
  const onset=.835
  if(p>=onset||p<=.59)gallery.setReady(p>=onset)
  painted=p
 }
 function paint(t,p){
  ctx.clearRect(0,0,W,H)
  if(p>.925)return
  const approach=ease(0,.43,p),flight=ease(.085,.755,p),warp=ease(.18,.625,p)*(1-ease(.61,.86,p))
  const alpha=1-ease(.67,.88,p)
  const cx=originX+(W/2-originX)*approach,cy=originY+(lead+view/2-originY)*approach
  const half=Math.hypot(W,view)*.54
  const count=phone?starBudget:stars.length
  const age=t*.000007+flight*1.46+p*.16
  const roll=flight*.68
  const minRadius=radius*(1-ease(.28,.61,p))
  ctx.lineCap='round'
  for(let i=0;i<count;i++){
   const star=stars[i],z=1-((star.slot+age)%1)
   const theta=star.theta+roll+flight*.24*(1-z)
   const r=half*star.orbit/(z+.035)
   if(r<minRadius||r>half*2.15)continue
   const dx=Math.cos(theta)*r,dy=Math.sin(theta)*r
   const x=cx+dx-12*px,y=cy+dy-12*py
   if(x<-2||x>W+2||y<-2||y>H+2)continue
   const shine=alpha*ease(0,.23,1-z)*ease(minRadius,minRadius+40,r)
   const color=star.tint<.48?'#ffd3ab':star.tint<.82?'#dceaff':'#ff8849'
   const width=Math.min(1.7,star.r*.64/(z+.11))
   ctx.globalAlpha=clamp(shine*(.4+.22*Math.sin(t*.00065+star.phase)+.70*warp))
   if(warp>.02){
    const lens=warp*(.095+.34*(1-z))*.82
    ctx.strokeStyle=color;ctx.lineWidth=width
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.lineTo(x-dx*lens+dy*lens*.13,y-dy*lens-dx*lens*.13);ctx.stroke()
   }else{
    ctx.fillStyle=color;ctx.fillRect(x,y,width*1.5,width*1.5)
   }
  }
  if(warp>.02){
   ctx.globalAlpha=warp*.65
   const mist=ctx.createRadialGradient(cx,cy,half*.04,cx,cy,half)
   mist.addColorStop(0,'#00000000');mist.addColorStop(.52,'#d756190b');mist.addColorStop(1,'#ff82356e')
   ctx.fillStyle=mist;ctx.fillRect(0,0,W,H)
  }
  ctx.globalAlpha=1
 }
 // Limit only the opening gesture. Once at the gallery, native scrolling takes over.
 let touch=null,glide=null,dragY=0,landedAt=-Infinity,lastWheel=-Infinity
 const landing=()=>lead+distance-52
 function cancelGlide(){glide=null;touch=null;lastWheel=-Infinity}
 function wheelMove(e){
  if(reduced.matches||e.ctrlKey||e.metaKey||e.shiftKey||!e.cancelable||
     !e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||
     header.classList.contains('open')||document.querySelector('dialog[open]'))return
  if(e.deltaY<0){cancelGlide();return}
  const now=performance.now(),end=landing()
  // Absorb the tail of the same wheel burst, then return to native scrolling.
  if(scrollY>=end-4&&!glide){
   if(Math.abs(scrollY-end)<4&&now-lastWheel<185&&now-landedAt<850){
    e.preventDefault();lastWheel=now
   }
   return
  }
  e.preventDefault()
  lastWheel=now
  if(glide&&glide.to===end)return
  touch=null
  const delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?view:1)
  const goal=(glide?.to??scrollY)+delta
  // A fast spin completes the whole flight. Small steps keep precise control.
  const fly=goal-scrollY>=Math.min(360,view*.43)||goal>=end-view*.07
  const from=scrollY,to=fly?end:goal
  if(fly){
   glide={from,to,elapsed:0,duration:Math.max(370,(to-from)/distance*1650)}
  }else{
   glide={from,to,wheel:true,elapsed:0,duration:Math.max(230,(to-from)/distance*1820)}
  }
  wake()
 }
 function touchStart(e){
  if(e.touches.length!==1||!phone||reduced.matches||document.querySelector('dialog[open]')||header.classList.contains('open')){
   cancelGlide();return
  }
  const repeated=(!!glide&&Math.abs(glide.to-landing())<4)||
   (Math.abs(scrollY-landing())<4&&performance.now()-landedAt<260)
  if(!repeated)glide=null
  if(!repeated&&scrollY>=landing()-4){touch=null;return}
  const point=e.touches[0]
  touch={repeated,x:point.clientX,y:point.clientY,start:scrollY,lastY:point.clientY,
   startTime:e.timeStamp,lastTime:e.timeStamp,speed:0,drag:false}
 }
 function touchMove(e){
  if(!touch)return
  if(e.touches.length!==1||!e.cancelable){cancelGlide();return}
  const point=e.touches[0],dy=touch.y-point.clientY
  if(!touch.drag){
   if(Math.abs(point.clientX-touch.x)>Math.abs(dy)||dy<=0){
    cancelGlide();return
   }
   touch.drag=true
  }
  e.preventDefault()
  const speed=(touch.lastY-point.clientY)/Math.max(5,e.timeStamp-touch.lastTime)
  touch.speed=speed*.72+touch.speed*.28
  touch.lastTime=e.timeStamp;touch.lastY=point.clientY
  // Extra flicks should not restart the trip or add momentum past the gallery.
  if(touch.repeated&&dy>0)return
  glide=null
  dragY=Math.max(0,Math.min(landing(),touch.start+dy))
  wake()
 }
 function touchEnd(e){
  const gesture=touch
  touch=null
  if(!gesture?.drag||gesture.repeated||glide)return
  const delta=gesture.y-gesture.lastY
  const elapsed=Math.max(1,e.timeStamp-gesture.startTime)
  const speed=e.timeStamp-gesture.lastTime<115?Math.max(gesture.speed,delta/elapsed):0
  const flick=delta>Math.min(65,view*.095)&&speed>.72&&gesture.speed>0
  const to=flick||dragY>=landing()-.09*view?landing():Math.min(landing(),dragY+Math.max(0,speed)*98)
  const from=scrollY,span=Math.abs(to-from)/distance
  if(span<.001)return
  glide={from,to,elapsed:0,duration:flick||span>.27?Math.max(370,span*1650):Math.max(120,span*1240)}
  wake()
 }
 function advance(dt){
  let y
  if(glide){
   const run=glide
   run.elapsed+=Math.min(dt,phone?40:66)
   const f=clamp(run.elapsed/run.duration)
   // Ease through the horizon and decelerate as the gallery settles.
   const u=run.wheel?1-(1-f)**2:f*f*(3-2*f)
   y=run.from+(run.to-run.from)*u
   if(f>=1){
    glide=null
    if(Math.abs(y-landing())<4)landedAt=performance.now()
   }
  }else if(touch?.drag&&!touch.repeated){
   const diff=dragY-scrollY
   const maxStep=distance*Math.min(dt,34)/1420
   y=scrollY+Math.sign(diff)*Math.min(maxStep,Math.abs(diff)*(1-Math.exp(-dt/65)))
  }else return false
  scrollTo({top:y,behavior:'instant'})
  return true
 }
 addEventListener('touchstart',touchStart,{passive:true})
 addEventListener('touchmove',touchMove,{passive:false})
 addEventListener('touchend',touchEnd,{passive:true})
 addEventListener('touchcancel',cancelGlide,{passive:true})
 addEventListener('wheel',wheelMove,{passive:false})
 addEventListener('keydown',cancelGlide)
 document.addEventListener('click',e=>{if(e.target.closest('a,button'))cancelGlide()},true)
 function tick(t){
  frame=0
  if(reduced.matches)return
  const dt=Math.max(1,Math.min(80,t-last||16));last=t
  if(phone&&position<.86){
   if(dt>37)starBudget=Math.max(105,starBudget-14)
   else if(dt<21)starBudget=Math.min(310,starBudget+2)
  }
  const driven=advance(dt)
  const target=clamp((scrollY-lead)/distance)
  if(driven||scrollY<=0)position=target
  else if(phone){
   // Also constrain the visual step for native scrolling and assistive inputs.
   const delta=target-position
   const step=Math.min(dt,40)/(delta>0?1050:470)
   position+=Math.sign(delta)*Math.min(step,Math.abs(delta)*(1-Math.exp(-dt/52)))
  }else if(Math.abs(target-position)>.38||scrollY>lead+distance+view*.15)position=target
  else position+=(target-position)*(1-Math.exp(-dt/82))
  if(Math.abs(position-target)<.00025)position=target
  const moving=painted!==position
  const pointer=Math.abs(mx-px)+Math.abs(my-py)>.002
  px+=(mx-px)*.1;py+=(my-py)*.1
  if(moving||pointer)update(position)
  if(moving||pointer||t-lastPaint>(phone?47:31)){paint(t,position);lastPaint=t}
  if(glide||(touch?.drag&&!touch.repeated)||position<.925||position!==target)wake()
 }
 let lastPaint=-100
 function wake(){
  if(!frame&&!reduced.matches&&!document.hidden)frame=requestAnimationFrame(tick)
 }
 hero.addEventListener('pointermove',ev=>{
  if(ev.pointerType!=='mouse')return
  mx=ev.clientX/W-.5;my=ev.clientY/H-.5
 })
 hero.addEventListener('pointerleave',()=>{mx=my=0})
 addEventListener('scroll',()=>{if(position!==1||scrollY<lead+distance)wake()},{passive:true})
 addEventListener('pageshow',measure)
 document.addEventListener('visibilitychange',wake)
 reduced.addEventListener('change',size)
 size()
 if('ResizeObserver'in window){
  const ro=new ResizeObserver(measure);ro.observe(hero);ro.observe(track)
 }else addEventListener('resize',measure)
})()


const projects={
rent:{title:'Аренда помещений',sub:'Сайт для бизнеса',text:'Для базы под Казанью сделал интерактивный план территории. Можно выбрать корпус, посмотреть фотографии и подобрать помещение по площади и типу отопления.',images:['snap1','more1'],shots:['Главная','План базы'],url:'https://kazan-business-spaces-7m12.salavattuhfetullov.chatgpt.site/'},
fit:{title:'Хоуми Фитнес',sub:'Веб-приложение',text:'По пути из гаража в зал камера следует за розовой BMW M4. В конце маршрута открывается план на неделю. Выбираешь тренировку, отмечаешь подходы и следишь за прогрессом.',images:['m4','workouts','fitness','street'],shots:['BMW M4','Тренировки','Обзор','Город'],url:'https://salavattuhfetullov-crypto.github.io/homey-fitness/'},
kattan:{title:'КАТАН',sub:'kattan.ru',text:'Загородные дома из клееного бруса. От общего вида дома в сосновом лесу сайт переходит к деталям фасада, знакомит с командой и показывает её проекты.',images:['kattan','kattan-detail'],shots:['Главная','О компании'],url:'https://kattan.ru/'},
flexity:{title:'Flexity',sub:'flexity.ru',text:'Сервисные офисы в центре Москвы. Фотографии интерьеров помогают представить рабочий день в каждом пространстве. На сайте можно выбрать локацию и записаться на просмотр.',images:['flexity','flexity-detail'],shots:['Главная','Офисы'],url:'https://flexity.ru/'},
igloo:{title:'Igloo Inc.',sub:'igloo.inc',text:'Прокрутка управляет путешествием по ледяному миру. Камера приближается к иглу, и постройка рассыпается на отдельные блоки. Лучше смотреть на большом экране.',images:['igloo'],url:'https://www.igloo.inc/'}
}
$$('.tabs button').forEach(btn=>btn.onclick=()=>{
 $$('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
 const f=btn.dataset.filter
 $('.collection').dataset.filter=f
 $$('.group').forEach(g=>{
 g.hidden=f!=='all'&&g.dataset.type!==f

 })
 gallery.reset()
 if($('.tabs').getBoundingClientRect().top<80)$('#work').scrollIntoView()
 progress()
})
$$('.tile').forEach(tile=>{
 const cover=tile.querySelector('.cover')
 tile.addEventListener('pointermove',ev=>{
 if(reduced.matches||ev.pointerType!=='mouse')return
 const b=tile.getBoundingClientRect()
 const x=(ev.clientX-b.left)/b.width-.5, y=(ev.clientY-b.top)/b.height-.5
 cover.style.transform='perspective(950px) rotateY('+x*7+'deg) rotateX('+(-y*7)+'deg)'
 })
 tile.addEventListener('pointerleave',()=>cover.style.transform='')
 tile.onclick=()=>{
 const id=tile.dataset.id,p=projects[id],view=$('.preview'),controls=$('.shots')
 $('#caseTitle').textContent=p.title
 $('#case .label').textContent=p.sub
 $('#case p').textContent=p.text
 $('#case a').href=p.url
 $('#case a').textContent=id==='fit'?'Открыть приложение':'Открыть сайт'
 view.classList.toggle('phones',id==='fit')
 const images=p.images.map((n,i)=>{const im=new Image();im.src=n+'.webp';im.alt=p.title+' — '+(p.shots?.[i]||'Главная');im.hidden=i!==0;return im})
 view.replaceChildren(...images)
 controls.hidden=!p.shots
 function slide(i){
 images.forEach((im,k)=>im.hidden=k!==i)
 Array.from(controls.children).forEach((el,k)=>el.setAttribute('aria-pressed',k===i))
 if(!reduced.matches)images[i].animate([{opacity:0.35,transform:'scale(.98)'},{opacity:1,transform:'none'}],{duration:240})
 }
 controls.replaceChildren(...(p.shots||[]).map((text,i)=>{
 const b=document.createElement('button');b.type='button';b.textContent=text;b.setAttribute('aria-pressed',i===0);b.onclick=()=>slide(i);return b
 }))
 $('#case').showModal();$('#case').scrollTop=0
 if(!reduced.matches)$('#case .inside').animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'})
 }
})
$$('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.addEventListener('click',e=>{if(e.target===d)d.close()})
})
$('#max').onclick=()=>{$('#copy').textContent='Скопировать';$('#maxInfo').showModal()}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText('+79270337127');$('#copy').textContent='Скопировано'}
 catch{const range=document.createRange();range.selectNodeContents($('#maxInfo strong'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);$('#copy').textContent=document.execCommand('copy')?'Скопировано':'Номер выделен'}
}
if(!reduced.matches&&'IntersectionObserver' in window){
 const watch=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(!e.isIntersecting)return
 e.target.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],{duration:570,easing:'ease-out'})
 watch.unobserve(e.target)
 }),{threshold:.08})
 $$('.block:not(#work) h2,.process li,.bio>div').forEach(el=>watch.observe(el))
}
