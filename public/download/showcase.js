;(()=>{
const $=(q,root=document)=>root.querySelector(q)
const all=(q,root=document)=>Array.from(root.querySelectorAll(q))
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const slides=all('.slide'), dots=all('.dots button')
const movie=$('video')
const mod=$('#mod'), select=$('.picker select'), phone=$('.phone .viewport')
let index=0, large=null, hidden=[]
const active=()=>slides[index]
const apps=all('.viewport')
const isNear=new Set()

// Keep the original app viewport for rendering and hit testing at any scale.
function fit(box){
  const w=box.getBoundingClientRect().width
  if(w) box.style.setProperty('--scale',w/360)
}
const resize=new ResizeObserver(changes=>changes.forEach(({target})=>fit(target)))
function sleep(box){
  const f=$('iframe',box)
  if(!f)return
  f.contentWindow?.postMessage({cueVisible:false},'*')
  f.remove()
}
function mount(box){
  if(!box || box.closest('[hidden]') || document.hidden)return
  fit(box)
  if($('iframe',box))return
  const f=document.createElement('iframe')
  f.title=box.dataset.title
  f.setAttribute('sandbox','allow-scripts')
  const id=box.dataset.app
  if(['ink-synth','ink-sketch'].includes(id)){
    // The illustrated editions live in the same app host the homepage uses.
    f.addEventListener('load',()=>f.contentWindow?.postMessage({sample:id.slice(4),neighbors:[],cueVisible:true},'*'))
    f.src='demos/violet-apps.html'
  }else f.src='demos/'+id+'.html'
  box.append(f)
}
const nearby=new IntersectionObserver(changes=>{
  for(const {target:box,isIntersecting} of changes){
    if(isIntersecting){
      isNear.add(box)
      mount(box)
    }else{
      isNear.delete(box)
      if(!box.closest('.expanded'))sleep(box)
    }
  }
},{rootMargin:'180px 0px'})
for(const box of apps){resize.observe(box);nearby.observe(box)}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)for(const box of isNear)mount(box)
})
// Demos and Explore run the same client. Only keep the active demo alive.
// Give it a Mac-sized layout viewport, scaling the whole window together.
const deck=$('.deck'), workbench=$('.workbench'), replay=$('.replay-flow')
function fitDemo(box){
  const {width,height}=box.getBoundingClientRect()
  if(!width||!height)return
  const apps=box.dataset.demo==='apps'
  const compact=width/height<1.25
  const full=workbench.classList.contains('big')
  const logical=apps?(full&&width<560?width:compact?650:1120):(compact?578:932)
  const scale=Math.min(1,width/logical)
  box.style.setProperty('--demo-width',width/scale+'px')
  box.style.setProperty('--demo-height',height/scale+'px')
  box.style.setProperty('--demo-scale',scale)
}
const demoSize=new ResizeObserver(entries=>entries.forEach(e=>fitDemo(e.target)))
function unmountDemo(){
  const box=$('.walkthrough',active())
  if(!box)return
  demoSize.unobserve(box)
  box.replaceChildren()
}
function walkthrough(){
  unmountDemo()
  const box=$('.walkthrough',active())
  replay.hidden=!box||box.dataset.demo==='apps'||deck.hidden
  $('.zoom',workbench).hidden=!deck.hidden&&!box
  if(!box||deck.hidden)return
  fitDemo(box)
  demoSize.observe(box)
  const frame=document.createElement('iframe')
  frame.title=box.dataset.title
  frame.src='explorer/index.html?demo='+box.dataset.demo
  box.append(frame)
}
replay.onclick=walkthrough
let initialDemo=new URLSearchParams(location.search).get('demos')
deck.addEventListener('modechange',()=>{
  const selected=initialDemo?slides.findIndex(s=>$('.walkthrough',s)?.dataset.demo===initialDemo):-1
  initialDemo=null
  if(selected>0)slideTo(selected,false)
  else walkthrough()
})
window.addEventListener('message',e=>{
  const frame=$('.walkthrough iframe',active())
  if(!frame||e.origin!==location.origin||frame.contentWindow!==e.source)return
  if(e.data==='exit'&&workbench.classList.contains('big'))$('.zoom').click()
  if(e.data==='next-demo'||e.data==='prev-demo'){
    if(performance.now()-track<350)return
    track=performance.now()
    slideTo(index+(e.data==='next-demo'?1:-1))
  }
})
function slideTo(to,animate=true){
  const next=(to+slides.length)%slides.length
  if(next===index||large||$('.wide'))return
  const direction=to>index?1:-1
  movie.pause()
  unmountDemo()
  if(!next&&workbench.classList.contains('big'))$('.zoom').click()
  active().hidden=true
  index=next
  const slide=active()
  slide.hidden=false
  dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',i===index))
  $('#current-demo').textContent=slide.getAttribute('aria-label')
  all('.demo-label>span').forEach((el,i)=>el.hidden=index!==i)
  walkthrough()
  if(animate&&!calm.matches){
    slide.animate([{transform:'translateX('+direction*2+'%)',opacity:.38},{transform:'none',opacity:1}],{duration:310,easing:'cubic-bezier(.22,.82,.18,1)'})
    if(slide.contains(movie)){if(movie.ended)movie.currentTime=0;movie.play().catch(()=>{})}
  }
}
dots.forEach((dot,i)=>dot.onclick=()=>slideTo(i))
$('.deck .prev').onclick=()=>slideTo(index-1)
$('.deck .next').onclick=()=>slideTo(index+1)
$('.deck').addEventListener('keydown',e=>{
  if(e.target.matches('input')||large||$('.wide'))return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    slideTo(index+(e.key==='ArrowLeft'?-1:1))
    dots[index].focus({preventScroll:true})
  }
})
const screens=$('.screens')
let origin,block=0,track=0
screens.addEventListener('pointerdown',e=>{
  block=0
  if(!e.isPrimary||e.button!==0||large||$('.wide')||e.target.closest('input,.controls,.grow'))return
  origin={x:e.clientX,y:e.clientY}
  e.target.setPointerCapture(e.pointerId)
})
screens.addEventListener('pointercancel',()=>{origin=null})
screens.addEventListener('pointerup',e=>{
  if(!origin||!e.isPrimary)return
  const dx=e.clientX-origin.x,dy=e.clientY-origin.y
  origin=null
  if(Math.abs(dx)>35 && Math.abs(dx)>1.35*Math.abs(dy)){
    block=performance.now()+350
    slideTo(index+(dx<0?1:-1))
  }
})
screens.addEventListener('click',e=>{if(performance.now()<block){e.preventDefault();e.stopPropagation()}},true)
screens.addEventListener('wheel',e=>{
  if(e.ctrlKey||large||$('.wide')||Math.abs(e.deltaX)<1.6*Math.abs(e.deltaY)||!e.deltaX)return
  e.preventDefault()
  const now=performance.now()
  if(now-track>300 && Math.abs(e.deltaX)>5)slideTo(index+Math.sign(e.deltaX))
  if(Math.abs(e.deltaX)>5)track=now
},{passive:false})

// Use the same running instance when enlarging a game or app.
function enlarge(el){
  const on=!large,button=$('.grow',el)
  if(on){
    large=el
    for(let node=el;node!==document.body;node=node.parentElement){
      for(const s of node.parentElement.children)if(s!==node&&!s.inert){s.inert=true;hidden.push(s)}
    }
    button.dataset.old=button.getAttribute('aria-label')
    for(const move of el.closest('.slide')?.getAnimations()||[])move.finish()
    el.setAttribute('role','dialog')
    el.setAttribute('aria-label',$('.viewport',el).dataset.title)
    el.setAttribute('aria-modal','true')
  }else{
    large=null
    hidden.forEach(s=>s.inert=false)
    hidden=[]
    for(const attr of ['role','aria-label','aria-modal'])el.removeAttribute(attr)
  }
  el.classList.toggle('expanded',on)
  button.setAttribute('aria-label',on?'Close expanded preview':button.dataset.old)
  button.focus({preventScroll:true})
  if($('.viewport',el))fit($('.viewport',el))
}
for(const b of all('.grow'))b.onclick=()=>enlarge(b.closest('.phone'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&large)enlarge(large)})

const dialog=$('#game-view'), jump=$('.to-mod'), shots=$('.shots')
const canMod=id=>Array.from(select.options).some(o=>o.value===id)
for(const btn of all('.poster')){
  btn.onclick=()=>{
    const {game}=btn.dataset
    const title=$('.poster-title',btn).textContent
    $('#game-name').replaceChildren($('template',btn).content.cloneNode(true))
    jump.hidden=!canMod(game)
    jump.dataset.game=game
    const img=new Image()
    img.alt=title+' preview'
    img.src='games/'+game+'-1.jpg'
    shots.replaceChildren(img)
    dialog.showModal()
    dialog.scrollTop=0
  }
}
$('.dismiss').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
jump.onclick=()=>{
  dialog.close()
  select.value=jump.dataset.game
  choose('ask')
  mod.scrollIntoView({behavior:calm.matches?'instant':'smooth',block:'center'})
}
const choice=()=>select.selectedOptions[0]
function swap(which){
  const option=choice(), data=option.dataset, file=data[which]
  phone.dataset.title=option.text+(which==='mod'?', '+data.edition:'')
  if(phone.dataset.app!==file){
    sleep(phone)
    phone.dataset.app=file
    if(isNear.has(phone))mount(phone)
    if(!calm.matches)phone.animate([{opacity:.15},{opacity:1}],{duration:370})
  }
  for(const b of all('.compare button'))b.setAttribute('aria-pressed',b.dataset.version===which)
  $('#update').textContent='Previewing '+phone.dataset.title
}
function choose(step,focus=true){
  const option=choice(), data=option.dataset
  const prompt=$('.submit')
  $('span',prompt).textContent=data.request
  prompt.setAttribute('aria-label','Send example prompt. '+data.request)
  $('[data-version=mod]').textContent=data.edition
  for(const s of all('.scene'))s.hidden=s.dataset.step!==step
  swap(step==='done'?'mod':'base')
  const scene=$('[data-step='+step+']')
  if(step==='ask')$('#update').textContent=option.text+'. What would you like to change?'
  if(focus)$('button',scene).focus({preventScroll:true})
  if(!calm.matches && focus)scene.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:270})
}
$('.begin').onclick=()=>choose('ask')
$('.submit').onclick=()=>choose('done')
for(const b of all('.reset'))b.onclick=()=>choose('start')
for(const b of all('.compare button'))b.onclick=()=>swap(b.dataset.version)
select.onchange=()=>choose('start',false)
function stepBy(n){
  select.selectedIndex=(select.selectedIndex+n+select.length)%select.length
  select.onchange()
}
$('.picker .prev').onclick=()=>stepBy(-1)
$('.picker .next').onclick=()=>stepBy(1)
choose('start',false)
})()
