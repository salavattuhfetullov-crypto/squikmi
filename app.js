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
;(()=>{
 const hero=$('.hero'),sky=$('#dust'),ctx=sky.getContext('2d')
 let seed=873,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const stars=Array.from({length:470},()=>({x:rand()*2-1,y:rand()*2-1,z:rand(),r:rand()**3*1.35+.3,phase:rand()*6.28}))
 let w,h,frame,active=false,then=-100,mx=0,my=0,px=0,py=0
 function size(){
  w=sky.clientWidth;h=sky.clientHeight
  const d=Math.min(devicePixelRatio,1.6);sky.width=w*d;sky.height=h*d;ctx.setTransform(d,0,0,d,0,0)
 }
 function draw(t){
  if(t-then>31){
   then=t
   const offset=Math.max(0,Math.min(1,scrollY/h))
   px+=(mx-px)*.06;py+=(my-py)*.06
   $('#universe').style.transform='translate(-50%,-50%) translate('+(-px*13)+'px,'+(offset*55-py*9)+'px) scale('+(1+offset*.24)+')'
   ctx.clearRect(0,0,w,h)
   for(const star of stars){
    const depth=(star.z+1-(t*.000008+offset*.23)%1)%1+.14
    const x=w*.5+(w*star.x*.53-18*px)/depth, y=h*.5+(h*star.y*.54-14*py+offset*63)/depth
    if(x<0||y<0||x>w||y>h)continue
    const dx=x-(w<=800?w*.5:w*.74),dy=y-(w<=800?40+Math.min(.33*w,200):h*.51)
    if(Math.hypot(dx,dy)<Math.min(200,w*(w<=800?.186:.12)))continue
    const r=Math.min(1.7,star.r*.59/depth)
    ctx.globalAlpha=Math.min(.76,(.36+.2*Math.sin(t*.00065+star.phase))*(1.16-depth)*2)
    ctx.fillStyle=star.phase<2?'#ffbf90':'#d6ecff'
    ctx.beginPath();ctx.arc(x,y,r,0,6.284);ctx.fill()
    if(r>1.3){ctx.fillRect(x-4,y-.35,8,.7);ctx.fillRect(x-.35,y-4,.7,8)}
   }
  }
  frame=requestAnimationFrame(draw)
 }
 function play(){
  cancelAnimationFrame(frame)
  if(active&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw)
  else if(reduced.matches)$('#universe').style.transform=''
 }
 hero.addEventListener('pointermove',ev=>{mx=ev.clientX/innerWidth-.5;my=ev.clientY/innerHeight-.5})
 hero.addEventListener('pointerleave',()=>{mx=my=0})
 size();addEventListener('resize',size);document.addEventListener('visibilitychange',play);reduced.addEventListener('change',play)
 new IntersectionObserver(([e])=>{active=e.isIntersecting;play()}).observe(hero)
})()

const projects={
rent:{title:'Аренда помещений',sub:'Сайт для бизнеса',text:'Для базы под Казанью сделал интерактивный план территории. Можно выбрать корпус, посмотреть фотографии и подобрать помещение по площади и типу отопления.',images:['snap1','more1'],shots:['Главная','План базы'],url:'https://kazan-business-spaces-7m12.salavattuhfetullov.chatgpt.site/'},
fit:{title:'Хоуми Фитнес',sub:'Веб-приложение',text:'По пути из гаража в зал камера следует за розовой BMW M4. В конце маршрута открывается план на неделю. Выбираешь тренировку, отмечаешь подходы и следишь за прогрессом.',images:['m4','workouts','fitness','street'],shots:['BMW M4','Тренировки','Обзор','Город'],url:'https://salavattuhfetullov-crypto.github.io/homey-fitness/'},
dji:{title:'DJI Mavic 4 Pro',sub:'dji.com',text:'Знакомство с камерой дрона начинается с полёта над ледником. Дальше можно сравнить объективы и увидеть примеры съёмки.',images:['dji'],url:'https://www.dji.com/mavic-4-pro'},
poppi:{title:'Poppi',sub:'drinkpoppi.com',text:'В центре витрины — банка газировки. Крупные планы и сочные цвета переходят в каталог, где у каждого вкуса своя палитра.',images:['poppi','flavors'],shots:['Витрина','Подборки'],url:'https://drinkpoppi.com/'},
igloo:{title:'Igloo Inc.',sub:'igloo.inc',text:'Прокрутка управляет путешествием по ледяному миру. Камера приближается к иглу, и постройка рассыпается на отдельные блоки. Лучше смотреть на большом экране.',images:['igloo'],url:'https://www.igloo.inc/'}
}
$$('.tabs button').forEach(btn=>btn.onclick=()=>{
 $$('.tabs button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
 const f=btn.dataset.filter
 $('.collection').dataset.filter=f
 $$('.group').forEach(g=>{
 g.hidden=f!=='all'&&g.dataset.type!==f
 if(!g.hidden&&!reduced.matches)g.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})
 })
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
 $$('.block h2,.tile,.process li,.bio>div').forEach(el=>watch.observe(el))
}
