import {K,W,clamp,fill,stroke,line,oval,seed,pen,grain,texture} from './moon/ink.js'
import {track} from './moon/sound.js'
export * from './moon/ink.js'
export const {sin,cos,atan2,sqrt,hypot,min,max,abs,sign,PI,exp,pow,floor}=Math
export const R='#9f2526', mistWhite=[[0,'#fff'],[.33,'#fff9'],[1,'#fff0']]
export const ease=t=>(t=clamp(t),t*t*(3-2*t)),mix=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>mix(a,b,Math.random()),pick=a=>a[Math.floor(Math.random()*a.length)]
export function path(c,s,f,k,w=1){
 const p=new Path2D(s)
 if(f){c.fillStyle=f;c.fill(p)}
 if(k){c.strokeStyle=k;c.lineWidth=w;c.stroke(p)}
}
export function sketch(c,col,x,y,X,Y,w=1){
 const dx=X-x,dy=Y-y,len=hypot(dx,dy)||1
 const n=sin(y+X)*w*.31
 line(c,col,w,x,y,x+.41*dx+n,y+.44*dy+n+.03*dy*-1,X,Y)
 stroke(c,col,x-dx*.036,y-dy*.036,X+dx*.04,Y+dy*.04,w*.31,0)
}
export function scratch(c,x,y,w,h=6,shade=K,k=14){
 let r=seed(9)
 for(let i=0;i<k;i++){
  const v=r()-.5,j=w*(1-v*v*2)
  stroke(c,shade,x-j*r()*.66,y+h*v+2,x+j*r()*.65,y+h*v-2,r()*1.23+.3,.04)
 }
}
export function title(c,str,x,y,size,width,shade=W){
 const r=seed(456)
 c.save();c.translate(x,y)
 pen(c,str,0,0,size,shade,1.48,3,width,1)
 c.globalAlpha=.32;pen(c,str,-.9,.7,size,shade,1,3,width,0)
 for(let i=0;i<width*.56;i++){
   const xx=(r()-.5)*width,yy=(r()-.5)*size
   oval(c,shade,xx,yy,.25+r()*.57,r()*1.6)
 }
 c.restore()
}
export function star(c,x,y,s,col){
 fill(c,col,x,y-s,x+s*.21,y-s*.23,x+s*.8,y,x+s*.21,y+s*.21,x,y+s,x-s*.23,y+s*.21,x-s*.8,y,x-s*.21,y-s*.22)
}
export function press(c,text,x,y,w,h,over=false){
 c.save();c.translate(x,y);c.scale(w/240,h/50)
 if(over)c.scale(1.035,1.035)
 path(c,'M-94 -24 Q-9 -27 97 -24 C128 -21 126 23 94 24 Q-6 26 -97 24 C-127 22 -128 -22 -94 -24Z',over?'#eee0cd':W,K,1.1)
 path(c,'M-81 -27 L94 -27 Q124 -26 123 0 Q122 27 93 27 L-94 26 Q-123 25 -123 0 Q-123 -26 -92 -27 L-63 -27',null,W,.78)
 for(let s of [-1,1])star(c,93*s,0,7.3,K)
 pen(c,text,0,0,20,K,1.75,4,159,.25);c.restore()
}
// Hold one drawing for each beat. Faces change on the fighter's intention,
// contact, and recovery, not on a random animation clock.
export function head(c,id,x,y,z,angle,mood,blink,lift,bruise){
 c.save();c.translate(x,y);c.rotate(angle*sign(z));c.scale(z,abs(z))
 const pain=mood==='reel',ko=mood==='out',braced=mood==='brace',sharp=mood==='strike'||mood==='chase'
 const shout=mood==='shout',pre=mood==='wind',alert=mood==='watch'||mood==='gasp',spent=mood==='tired'
 const jaw=shout?3:pain?1.5:braced?-1.1:0
 path(c,'M-12 -8 Q-2 -15 11 -10 Q17 '+(10+jaw)+' 4 '+(12+jaw)+' Q-14 15 -12 -8Z','#f7f6f1',K,2.35)
 if(bruise>.3){
   line(c,'#80333a',.84,-9,3,-6,1,-7,5)
   if(bruise>.63)stroke(c,'#872630',8,6,9,10,1,.21)
 }
 for(let d of [-1,1]){
   const j=2.38+d*(id===2?4.05:4.86)
   if(ko){
     for(let v of [-1,1])line(c,K,1.6,j-2,-v*2,j+2,v*2)
   }else if(pain||pre&&d===-1)line(c,K,1.8,j+d*2,-3,j-d*1.57,0,j+d*2,1)
   else if(braced||blink&&mood==='idle')line(c,K,1.9,j-2.2,-.6,j+2.2,.14)
   else {
     if(alert)oval(c,K,j,-.33,2.97,3.15)
     if(alert)oval(c,W,j,-.33,2.24,2.31)
     oval(c,K,j+(alert?1:.52),sharp?.4:0,alert?1:1.54,sharp||spent?1.14:shout?2.7:1.91)
     const tilt=alert?-.57:spent?-.86:sharp||shout||pre?1.66:id===1&&d<0?-.66:.96
     const top=alert?-5.5:sharp?-2.3:-3.43
     line(c,K,id===2?2.1:1.62,j-2.69,top+d*tilt,j+2.4,top-d*tilt)
   }
 }
 if(pain){
   path(c,'M-3 7 L1 4 L6 4 L10 7 L9 10 L4 8 L0 9Z',K)
   line(c,W,.95,1,5.7,6,5.7,8,7)
   stroke(c,'#76212b',8,8,10,12,1.5,.16)
   for(let d of [-1,1])line(c,K,1.1,2+d*2.4,-4,2+d*7,-5.5)
 }else if(shout||mood==='gasp'){
   path(c,shout?'M0 8 Q5 0 10 4 L9 10 Q3 12 0 8Z':'M0 6 Q3 2 7 4 Q11 8 6 9 Q0 10 0 6Z',K)
   line(c,'#ad4748',1.04,3,8,5.1,7,7,7.41)
   if(shout)line(c,W,1.12,5,4.55,9,4.09)
 }else if(ko)line(c,K,1.5,0,6,3,7,6,5,9,6)
 else if(spent)oval(c,K,6,6,2.4,1.7,.16)
 else if(sharp||braced||pre)line(c,K,1.64,0,6,5,4.3,9,5.3)
 else if(id===1)line(c,K,1.65,-2,6,1,5,6,5,9,7)
 else if(id===2)line(c,K,1.56,-2,7,7,6,9,7)
 else line(c,K,1.47,-1,6,5,5.3,9,6)
 if(id===2)line(c,K,.77,8,-5,5,4)
 c.translate(0,-lift/abs(z));c.rotate(-.007*lift)
 brim(c,id)
 c.restore()
}
export function brim(c,id){
 const b=id===0?W:K,d=id===0?K:W
 if(id===2)path(c,'M-15 -7 L-19 -25 Q-6 -29 13 -26 L13 -7Z',K,K,2)
 else if(id===1)path(c,'M-16 -7 C-16 -25 -6 -28 10 -23 Q16 -20 15 -7Z',K,K,2)
 else path(c,'M-13 -6 Q-12 -25 -8 -24 Q-4 -24 1 -21 Q11 -27 12 -22 L14 -7Z',b,K,2.1)
 if(id)line(c,d,1.55,-11,-11,10,-11)
 else path(c,'M-3 -19 L1 -17 6 -20 4 -15 6 -12 1 -13 -2 -10 -2 -14 -5 -15 -2 -16Z',null,K,1.1)
 path(c,'M-25 -12 Q-13 -3 16 -7 L26 -10 Q17 -3 -13 -5Z',K,K,1.75)
 if(id===1)line(c,K,2,-13,-12,-24,-26,-21,-16,-14,-12)
}
export function engine(w,h,init){
 const el=document.querySelector('canvas'), c=el.getContext('2d',{alpha:false}),sound=track(),ink=grain()
 let rot=false,game,prev=0,rest=0
 const keys=new Set(),fingers=new Map(),a={w,h,c,keys,fingers,mouse:[-100,-100],t:0,muted:false,paused:false,sound,dt:1/120,speed:1,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}
 function size(){
   const W=innerWidth,H=innerHeight
   rot=w>h&&W<H
   let s=min((rot?H:W)/w,(rot?W:H)/h)
   const q=clamp(s*devicePixelRatio,1,w>h?2:2.5)
   el.width=Math.round(w*q);el.height=Math.round(h*q)
   // Absorb small differences in handset proportions without clipping controls.
   const portrait=w<h&&H/W>=1.77&&H/W<=2.28
   el.style.width=(portrait?W:w*s)+'px';el.style.height=(portrait?H:h*s)+'px'
   el.style.transform='translate(-50%,-50%) rotate('+(rot?90:0)+'deg)'
   c.scale(el.width/w,el.height/h);c.lineJoin=c.lineCap='round'
 }
 size();window.addEventListener('resize',size)
 function locate(e){
   const b=el.getBoundingClientRect(),u=(e.clientX-b.x)/b.width,v=(e.clientY-b.y)/b.height
   return rot?[v*w,(1-u)*h]:[u*w,v*h]
 }
 a.cue=(...args)=>sound.cue(...args)
 a.fx=(...args)=>sound.fx(...args)
 a.key=(...codes)=>codes.some(k=>keys.has(k))
 a.over=(x,y,b,d)=>abs(a.mouse[0]-x)<b/2&&abs(a.mouse[1]-y)<d/2
 function unlock(){if(!a.muted)sound.unlock()}
 function silence(){fingers.clear();keys.clear();game.cancel?.();sound.quiet()}
 function pause(flag=!a.paused){
   if(!game.active())return
   a.paused=flag;if(flag)silence();else unlock()
 }
 a.pause=pause
 function mute(){a.muted=!a.muted;sound.enable(!a.muted);if(!a.muted&&!a.paused)unlock()}
 a.mute=mute
 window.violetSound?.bind(()=>!a.muted,mute)
 el.onpointerdown=e=>{
   if(e.button>0)return
   e.preventDefault();el.setPointerCapture(e.pointerId);el.focus({preventScroll:true})
   const [x,y]=a.mouse=locate(e)
   if(a.paused){
     if(abs(x-w/2)<125&&abs(y-h*.65)<30){a.paused=false;game.home();silence()}
     else pause(false)
     return
   }
   unlock()
   if(x>w-56&&y<65&&(game.active()||!window.violetSound)){game.active()?pause():mute();return}
   if(!window.violetSound&&game.active()&&x>w-109&&y<57){mute();return}
   const p={x,y,X:x,Y:y,id:e.pointerId}
   fingers.set(p.id,p);game.down(p)
 }
 el.onpointermove=e=>{
   const [x,y]=a.mouse=locate(e),p=fingers.get(e.pointerId)
   if(p){p.x=x;p.y=y}
   el.style.cursor=game.active()&&y>70?'default':'pointer'
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
   const p=fingers.get(e.pointerId);if(!p)return
   fingers.delete(p.id);game.up?.(p)
 }
 el.oncontextmenu=e=>e.preventDefault()
 window.addEventListener('keydown',e=>{
   if(e.metaKey||e.altKey||e.ctrlKey)return
   if(['Space','ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Enter'].includes(e.code))e.preventDefault()
   if(e.repeat)return
   if(e.code==='KeyM'){mute();return}
   if(['KeyP','Escape'].includes(e.code)){if(game.active())pause();else game.key(e.code);return}
   if(a.paused){if(e.code==='Enter'||e.code==='Space')pause(false);return}
   unlock();keys.add(e.code);game.key(e.code)
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>{if(game.active())pause(true);else silence()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();pause(true)}})
 game=init(a)
 // Violet can scroll the phone out of view without hiding the browser tab.
 let visible=true
 if(parent!==window)window.addEventListener('message',e=>{
   if(e.source!==parent||e.data?.type!=='violet:hunted-visible')return
   visible=e.data.visible===true
   if(!visible){if(game.active())pause(true);else silence()}
 })
 function draw(){
    c.save();game.draw();c.restore()
    const live=game.active(),x=w-(live?80:28)
    if(live)for(let i of [w-34,w-25])line(c,W,3.6,i,24,i+.3,39)
    const icon=game.state()==="dawn"?K:W
    if(!window.violetSound){
    line(c,icon,1.7,x-10,29,x-6,29,x,24,x,39,x-6,34,x-10,34,x-10,29)
    if(!a.muted)path(c,'M'+(x+4)+' 27 q5 5 0 9 M'+(x+8)+' 24 q7 7 0 15',null,icon,1.45)
    else line(c,icon,1.6,x+4,27,x+11,36,x+7,31,x+11,27,x+4,36)
    }
    if(a.paused){
      c.fillStyle='#08080cec';c.fillRect(0,0,w,h)
      game.pauseGuide()
    }
    if(!live&&game.state()!=="caught")texture(c,ink,w,h,0,.24,true)
    const state=a.paused?'pause':game.state()
    if(el.dataset.state!==state){
      el.dataset.state=state
      if(parent!==window)parent.postMessage({type:'violet:hunted-state',state},'*')
    }
 }
 let painted=-100,scene
 function frame(now){
   const dt=min(.084,(now-prev)/1000)
   prev=now
   if(!visible||document.hidden){requestAnimationFrame(frame);return}
   if(!a.paused){
     rest+=dt
     while(rest>=a.dt){
       a.t+=a.dt;game.step(a.dt);rest-=a.dt
     }
     const state=game.state()
     if(state==='play'||state==='caught'||state!==scene||now-painted>=1000/25){
       draw();painted=now;scene=state
     }
   }else if(scene!=='pause'||now-painted>90){
     draw();painted=now;scene='pause'
   }
   requestAnimationFrame(frame)
 }
 if(typeof TESTING!=='undefined'&&TESTING)window.test={a,game,draw,simulate(n){for(let i=0;i<n;i++){a.t+=a.dt;game.step(a.dt)}draw()}}
 requestAnimationFrame(frame)
}
