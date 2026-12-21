(()=>{
let manual=false,visible=true,drag,robotTarget
const send=data=>parent.postMessage(data,'*')
const capture=Element.prototype.setPointerCapture
Element.prototype.setPointerCapture=function(id){if(id!==987)return capture.call(this,id)}
const raf=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window),pending=new Map()
let seq=0
function schedule(id,fn){
 const handle=visible?raf(t=>{pending.delete(id);fn(t)}):null
 pending.set(id,{handle,fn})
}
window.requestAnimationFrame=fn=>{schedule(++seq,fn);return seq}
window.cancelAnimationFrame=id=>{cancel(pending.get(id)?.handle);pending.delete(id)}
function take(){
 if(!manual){manual=true;send({take:true})}
}
addEventListener('keydown',e=>{if(e.isTrusted)take()},true)
addEventListener('pointerdown',e=>{
 if(!e.isTrusted)return
 if(e.isPrimary)drag={x:e.clientX,y:e.clientY,t:e.timeStamp,edge:Math.min(e.clientX,innerWidth-e.clientX)<innerWidth*.08,first:!manual}
 take()
},true)
addEventListener('pointerup',e=>{
 if(!e.isTrusted||!drag||!e.isPrimary)return
 const {x,y,t,edge,first}=drag;drag=null
 const dx=e.clientX-x
 if(edge&&e.timeStamp-t<500&&Math.abs(dx)>innerWidth*.39&&Math.abs(dx)>Math.abs(e.clientY-y)*1.62&&(edge||e.timeStamp-t<700))send({swipe:dx<0?1:-1})
},true)
addEventListener('wheel',e=>{if(!e.ctrlKey&&Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.35)send({wheel:true,dx:e.deltaX,dy:e.deltaY,mode:e.deltaMode,at:performance.timeOrigin+e.timeStamp})},{passive:true})
addEventListener('message',e=>{
 if(e.source!==parent)return
 const {show,type,x,y}=e.data||{}
 if(type==='gallery-observe'&&!manual){send({galleryState:window.galleryObserve?.()});return}
 if(typeof show==='boolean'&&visible!==show){
  visible=show
  for(const [id,{handle,fn}] of pending){cancel(handle);schedule(id,fn)}
 }
 const forwarded = e.data?.galleryInput === true
 if(!type||!type.startsWith('pointer')||(manual&&!forwarded&&type!=='pointercancel'))return
 if(forwarded && type==='pointerdown')take()
 const opts={pointerType:'touch',pointerId:987,isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:y,buttons:type==='pointerdown'||type==='pointermove'?1:0}
 if(type==='pointerdown')robotTarget=document.elementFromPoint(x,y)
 if(!robotTarget)return
 const pointer=new PointerEvent(type,opts)
 Object.defineProperty(pointer,'galleryRobot',{value:true})
 robotTarget.dispatchEvent(pointer)
 // A forwarded tap hits the sound button's shadow host, not the button itself.
 if(type==='pointerup' && (robotTarget.closest('button') ||
    (forwarded && robotTarget.matches('violet-speaker'))))robotTarget.click()
 if(type==='pointerup'||type==='pointercancel')robotTarget=null
})
/* GAME_AUDIO */
addEventListener('load',()=>raf(()=>raf(()=>send({loaded:true}))))
})()
