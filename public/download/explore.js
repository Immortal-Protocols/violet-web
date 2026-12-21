;(()=>{
 const group=document.querySelector('.workbench')
 const controls=group.querySelectorAll('[data-mode]')
 const zoom=group.querySelector('.zoom'), demo=group.querySelector('.deck')
 const preview=group.querySelector('#explore'), app=preview.querySelector('iframe')
 const movie=demo.querySelector('video')
 let saved=[], resume=false
 function expand(open){
   if(group.classList.contains('big')===open)return
   group.classList.toggle('big',open)
   if(open){
     group.setAttribute('role','dialog')
     group.setAttribute('aria-modal','true')
     group.setAttribute('aria-label','Violet for Mac')
     saved=[...document.querySelectorAll('header,.hero .intro,main > :not(.hero),footer')].filter(el=>!el.inert)
     for(const el of saved)el.inert=true
   }else{
     for(const el of saved)el.inert=false
     for(const key of ['role','aria-label','aria-modal'])group.removeAttribute(key)
   }
   zoom.setAttribute('aria-label',open?'Exit expanded preview':'Expand Violet preview')
   zoom.focus({preventScroll:true})
 }
 function change(mode){
   const explore=mode==='explore'
   expand(false)
   for(const c of controls)c.setAttribute('aria-pressed',c.dataset.mode===mode)
   if(explore){
     resume=!movie.paused
     movie.pause()
     if(!app.hasAttribute('src'))app.src=app.dataset.src
   }
   preview.hidden=!explore
   demo.hidden=explore
   demo.dispatchEvent(new Event('modechange'))
   if(!explore && resume && !movie.closest('.slide').hidden)movie.play().catch(()=>{})
   visible()
 }
 let inView=true
 function visible(){
   app.contentWindow?.postMessage({visible:inView&&!document.hidden&&!preview.hidden},location.origin)
 }
 for(const c of controls)c.onclick=()=>{
   if(c.getAttribute('aria-pressed')==='false'){
     change(c.dataset.mode)
     c.focus({preventScroll:true})
   }
 }
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;visible()}).observe(group)
 document.addEventListener('visibilitychange',visible)
 app.onload=visible
 zoom.onclick=()=>expand(!group.classList.contains('big'))
 document.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false)})
 window.addEventListener('message',e=>{
   if(e.origin===location.origin && e.source===app.contentWindow && e.data==='exit')expand(false)
 })
 change(new URLSearchParams(location.search).has('demos')?'watch':'explore')
})()
