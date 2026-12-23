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
 let nextStart=0,watch,queueTimer=0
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
  if(reduced.matches)return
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
 return {reset}
})()

// Ambient stars stay in the hero. The browser handles all page scrolling.
;(()=>{
 const hero=$('.hero'),space=$('#universe'),sky=$('#dust'),ctx=sky.getContext('2d')
 if(!ctx)return
 const small=matchMedia('(max-width:800px), (pointer:coarse)')
 let seed=873
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const stars=Array.from({length:550},()=>({
  theta:rand()*Math.PI*2,slot:rand(),orbit:.15+rand()**1.5*.85,
  r:.34+rand()**3*1.1,tint:rand(),phase:rand()*6.28
 }))
 let W,H,cx,cy,radius,frame,last=-100,visible=true
 function size(){
  W=hero.clientWidth;H=hero.clientHeight
  cx=space.offsetLeft;cy=space.offsetTop;radius=space.offsetWidth/8.1
  const d=Math.min(devicePixelRatio,small.matches?1.35:1.55,Math.sqrt(2350000/(W*H)))
  sky.width=Math.round(W*d);sky.height=Math.round(H*d)
  ctx.setTransform(d,0,0,d,0,0)
 }
 function draw(t){
  frame=requestAnimationFrame(draw)
  if(t-last<48)return
  last=t
  ctx.clearRect(0,0,W,H)
  const half=Math.hypot(W,H)*.54,count=small.matches?250:stars.length
  for(let i=0;i<count;i++){
   const star=stars[i],z=1-((star.slot+t*.000007)%1)
   const r=half*star.orbit/(z+.035)
   if(r<radius||r>half*2.15)continue
   const x=cx+Math.cos(star.theta)*r,y=cy+Math.sin(star.theta)*r
   if(x<-2||x>W+2||y<-2||y>H+2)continue
   const width=Math.min(1.7,star.r*.64/(z+.11))*1.5
   ctx.globalAlpha=Math.min(1,(1-z)/.23,(r-radius)/40)*(.4+.22*Math.sin(t*.00065+star.phase))
   ctx.fillStyle=star.tint<.48?'#ffd3ab':star.tint<.82?'#dceaff':'#ff8849'
   ctx.fillRect(x,y,width,width)
  }
 }
 function update(){
  cancelAnimationFrame(frame)
  if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw)
 }
 size()
 if('ResizeObserver'in window)new ResizeObserver(size).observe(hero)
 else addEventListener('resize',size)
 if('IntersectionObserver'in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(hero)
 document.addEventListener('visibilitychange',update)
 reduced.addEventListener('change',update)
 update()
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
