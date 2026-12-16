import {prepare} from './figures.js'
import {clamp,texture,grain} from './ink.js'
import {session,names} from './game.js'
import {fieldArt} from './field.js'
import {track} from './sound.js'

const prefs='highmoon.nightwire.1'
const read=()=>{try{return JSON.parse(localStorage.getItem(prefs))||{}}catch{return {}}}
export function highmoon(host) {
  const frame=document.createElement('div'),canvas=document.createElement('canvas')
  frame.className='high-moon'
  frame.style.cssText='position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;background:#09090b;touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:none;-webkit-tap-highlight-color:transparent'
  canvas.tabIndex=0
  canvas.setAttribute('role','application')
  canvas.style.cssText='display:block;position:absolute;touch-action:none;outline:none;cursor:pointer'
  frame.append(canvas);host.replaceChildren(frame)
  const c=canvas.getContext('2d',{alpha:false}),sound=track(),keys=new Set()
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  let w=360,h=800,scale=1,noise,drawField,drag=null,down=0,active=false
  let g=null,t=0,then=0,painted=-1e5,raf=0,acc=0,status='',best=0,on=true,ready=false
  const scene=()=>g?.mode||'title'
  const enabled=()=>active&&!document.hidden&&!globalThis.__heroAway
  const save=()=>{try{localStorage.setItem(prefs,JSON.stringify({on,best}))}catch{}}
  let saved=read()
  const restore=()=>{saved=read();on=saved.on!==false;best=Math.max(0,+saved.best||0);sound.enable(on)}
  function resize(){
    const a=frame.clientWidth,b=frame.clientHeight
    if(!a||!b||!active)return
    const fitted=Math.min(b,a*2.4)
    const width=Math.min(a,fitted*.742)
    w=Math.round(h*width/fitted)
    scale=Math.min(2,Math.max(1.15,fitted*window.devicePixelRatio/h))
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
    canvas.style.width=width+'px';canvas.style.height=fitted+'px'
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    c.lineCap=c.lineJoin='round';drawField=null;painted=-1e5
  }
  const resizeObs=new ResizeObserver(resize)
  function resetInputs(){keys.clear();down=0;drag=null}
  function flipSound(){
    on=!on;sound.enable(on);save()
    if(on){sound.unlock();sound.cue('click');if(scene()==='play')sound.wind(.118)}
    painted=-1e5
    window.violetSound?.sync()
  }
  function handle(k){
    if(!ready||!k||k==='run')return
    if(k===6){
      flipSound()
    }else{
      resetInputs()
      if([1,5,9,10,11,12].includes(k)||k>=20||(k===2&&scene()==='pause'))sound.unlock()
      const before=scene()
      g.action(k)
      if(before!==scene()){
        if(scene()==='play')sound.wind(.118)
        else if(['pause','rack','title'].includes(scene()))sound.quiet()
        if(scene()==='title'||k===1)drawField=null
        acc=0;then=performance.now()
      }
    }
    painted=-1e5
  }
  function pause(){handle(2)}
  function actionAt(x,y) {
    if(!ready||x<0||x>w||y<0||y>h)return 0
    return g.point(x,y,w)||(scene()==='play'?'run':0)
  }
  function point(e){
    const b=canvas.getBoundingClientRect()
    return [(e.clientX-b.left)*w/b.width,(e.clientY-b.top)*h/b.height]
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!enabled())return
    e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
    const [x,y]=point(e);down=actionAt(x,y)
    drag={x,y,u:x,v:y,id:e.pointerId};painted=-1e5
    if(down==='run'||down===7)sound.unlock()
  }
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const [x,y]=point(e);drag.u=x;drag.v=y
    const d=Math.hypot(x-drag.x,y-drag.y)
    if(down===7&&d>6)down='run'
    if(d>44){drag.x=x-(x-drag.x)*44/d;drag.y=y-(y-drag.y)*44/d}
  }
  canvas.onpointerup=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const action=actionAt(...point(e))
    if(action===down)handle(action)
    drag=null;down=0;painted=-1e5
  }
  canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;down=0}
  function key(e) {
    if(!enabled()||e.metaKey||e.ctrlKey||e.altKey||e.target?.closest?.('input,textarea,button,[contenteditable]'))return
    const k=e.key.toLowerCase()
    if(!['arrowup','arrowdown','arrowleft','arrowright','a','s','d','w','p','m',' ','escape','enter','1','2','3','4','5','6','7','8','g','n','r'].includes(k))return
    e.preventDefault()
    if(e.type==='keyup'){keys.delete(k);return}
    if(e.repeat)return
    keys.add(k)
    if(k==='p'||k==='escape')pause()
    if(k==='m')handle(6)
    if(k==='n'&&scene()==='title')handle(5)
    if(k==='r'&&scene()==='play')handle(7)
    if(k==='g')handle(scene()==='rack'?8:4)
    if(scene()==='pick'&&/^[123]$/.test(k))handle(9+Number(k))
    if(scene()==='rack'&&/^[1-8]$/.test(k))handle(19+Number(k))
    if(k===' '||k==='enter'){
      if(['title','lost','won'].includes(scene()))handle(1)
      else if(scene()==='pause')handle(9)
    }
  }
  function input(){
    const held=(a,b)=>Number(keys.has(a)||keys.has(b))
    let x=held('arrowright','d')-held('arrowleft','a'),y=held('arrowdown','s')-held('arrowup','w')
    if(drag&&down==='run'&&Math.hypot(drag.u-drag.x,drag.v-drag.y)>6){x=drag.u-drag.x;y=drag.v-drag.y}
    return {x,y}
  }
  function draw(){
    if(!noise)noise=grain()
    if(scene()==='play'){
      drawField??=fieldArt(w,h)
      drawField(c,g,reduced)
    }else g.menu(c,w,reduced?1:t,down,best,on)
    texture(c,noise,w,h,reduced?0:t,scene()==='play'?.77:.65)
    const id=scene()+' '+g.wave+' '+on+' '+g.player.slot+' '+g.night
    if(status!==id){
      status=id;frame.dataset.state=scene();frame.dataset.wave=g.wave
      frame.dataset.gun=names[g.player.slot];frame.dataset.hunt=String(!!g.night)
      canvas.style.cursor=scene()==='play'?'none':'pointer'
      const label={
        title:'Dusk or Night Hunt. N to change. Space to ride.',
        pick:'Pick one perk. Press 1, 2 or 3.',
        pause:'Press G to change gun or P to resume.',
        rack:'Choose a gun with keys 1 to 8. Escape to return.',
        play:names[g.player.slot]+'. Drag or use WASD to run. Release to fire. G to change gun. P to pause.'
      }[scene()]||'Space to ride again.'
      canvas.setAttribute('aria-label','High Moon. '+label+' M to toggle sound.')
    }
  }
  function tick(now){
    if(!enabled()||!ready)return
    const dt=clamp((now-then)/1000,0,.1);then=now;t+=dt
    if(scene()==='play'){
      const control=input()
      acc+=dt
      const steps=Math.floor(acc*120)
      if(steps){g.advance(control.x,control.y,w,steps);acc-=steps/120}
      if(Math.floor(g.time*3)!==Math.floor((g.time-dt)*3))sound.night(g.dark*(g.boss?.life>0?1.12:.56))
      if(scene()!=='play'){
        resetInputs();sound.wind(.041)
        if(scene()!=='pick'){best=Math.max(best,g.earned);save()}
      }
    }
    const delay=scene()==='play'?14:scene()==='title'&&!reduced?50:500
    if(now-painted>=delay){painted=now;draw()}
    raf=requestAnimationFrame(tick)
  }
  function blur(){
    resetInputs()
    if(scene()==='play')pause()
  }
  function visibility(){
    cancelAnimationFrame(raf)
    if(!enabled()){blur();sound.quiet();return}
    if(!ready)return
    then=performance.now();painted=-1e5;raf=requestAnimationFrame(tick)
  }
  function onClose(){
    if(!active)return
    active=false;visibility();resizeObs.disconnect()
    window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);window.removeEventListener('blur',blur)
    document.removeEventListener('visibilitychange',visibility);window.removeEventListener('violet-visibility',visibility)
    drawField=null;sound.close()
  }
  function onOpen(){
    if(active)return
    active=true
    if(!ready)prepare().then(()=>{if(!ready)g=session(sound.cue);ready=true;if(active)visibility()}).catch(err=>{
      console.error(err)
      canvas.setAttribute('aria-label','WebAssembly is required to run High Moon.')
      c.fillStyle='#fff';c.fillText('High Moon needs WebAssembly',18,h/2)
    })
    restore();window.violetSound?.bind(()=>on,flipSound);resizeObs.observe(frame);resize()
    window.addEventListener('keydown',key);window.addEventListener('keyup',key);window.addEventListener('blur',blur)
    document.addEventListener('visibilitychange',visibility);window.addEventListener('violet-visibility',visibility)
    visibility()
  }
  return {onOpen,onClose}
}
