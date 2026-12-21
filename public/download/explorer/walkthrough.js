// The carousel uses an isolated Explorer. The only scripted interactions
// are choosing a starting screen, typing one of the examples and sending it.
function startDemo(id){
  allowSwipe()
  if(id==='apps'){go('apps');return}
  const app=item(id), mod=id==='synth'
  const prompt=mod?app.request:app.prompt
  sideOpen=false
  phone=mod?id:''
  if(!mod)installed.delete(id)
  render()
  const submit=()=>begin(app,mod,prompt,null,true)
  if(calm.matches){submit();return}
  const input=$('textarea')
  const typing=new AbortController()
  let timer
  function stop(){
    clearTimeout(timer)
    typing.abort()
  }
  // A visitor can take over the composer at any point.
  for(const name of ['pointerdown','keydown','beforeinput']){
    document.addEventListener(name,stop,{once:true,signal:typing.signal})
  }
  function type(){
    if(!input.isConnected){stop();return}
    if(input.value===prompt){stop();submit();return}
    input.value=prompt.slice(0,input.value.length+1)
    input.dispatchEvent(new Event('input',{bubbles:true}))
    timer=setTimeout(type,input.value===prompt?650:39)
  }
  timer=setTimeout(type,350)
}

// Events inside an iframe don't bubble to the deck. Leave vertical scroll,
// editable text, dialog controls and the emulator to the visitor.
function allowSwipe(){
  const move=dx=>parent.postMessage(dx>0?'next-demo':'prev-demo',location.origin)
  let start, last=-Infinity
  const blocked=e=>sheet.open||$('#player').open||wide||e.target.closest('input,textarea,aside,pre')
  document.addEventListener('pointerdown',e=>{
    start=e.isPrimary&&!blocked(e)?e:null
  })
  document.addEventListener('pointercancel',()=>{start=null})
  document.addEventListener('pointerup',e=>{
    if(start&&e.pointerId===start.pointerId){
      const dx=start.clientX-e.clientX,dy=start.clientY-e.clientY
      if(Math.abs(dx)>Math.max(52,1.35*Math.abs(dy)))move(dx)
    }
    start=null
  })
  document.addEventListener('wheel',e=>{
    if(e.ctrlKey||blocked(e)||Math.abs(e.deltaX)<=Math.max(5,Math.abs(e.deltaY)*1.6))return
    e.preventDefault()
    if(performance.now()-last>350)move(e.deltaX)
    last=performance.now()
  },{passive:false})
  document.addEventListener('keydown',e=>{
    if(!blocked(e)&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      move(e.key==='ArrowRight'?1:-1)
    }
  })
}
