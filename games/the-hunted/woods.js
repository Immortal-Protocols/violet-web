import {K,W,R,clamp,mist,wash,seed,pen,line,stroke,oval,fill,sketch,scratch,paper,star,min,max,mix,PI,abs,sin,cos,exp,ease,rand,path} from './common.js'
import {chalkSoil,lampWash,ears} from './graphite.js'
export const end=5660,posts=[1080,2540,4200,end]
export function lane(d){
 const width=84+sin(d*.009)*11+cos(d*.013)*13+ease((d-1540)/540)*38
 const last=ease((d-5000)/500)
 return [94*sin(d*.0046)+53*sin(d*.0089)+78*sin(d*.0017),width+last*26]
}
export function postX(i){return lane(posts[i])[0]-(i===3?0:39)}
export {stump} from './timber.js'
import {tree,boughs} from './timber.js'
function print(api,w,h,ptr){
 let c=paper(w,h),data=c.createImageData(w,h)
 data.data.set(new Uint8ClampedArray(api.memory.buffer,ptr,w*h*4))
 c.putImageData(data,0,0)
 return c.canvas
}
export function forest(api){
 api.ride(0,0,0,.01,0,0,false,false,0)
 const rand=seed(8602),trees=Array.from({length:10},(_,i)=>tree(rand,i))
 const corn=Array.from({length:7},(_,i)=>print(api,392,208,api.corn(-63,0,312+i*702)))
 const earsByRow=corn.map((_,i)=>ears(i))
 const ground=print(api,384,384,api.dirt_tile(0,0))
 const dust=paper(424,521,1.4)
 for(let i=0;i<570;i++){
   const x=rand()*424,y=rand()*521,sz=rand()**5*11
   stroke(dust,'#25232677',x,y,x+sz+1,y-sz*rand(),.1+rand()*.64,0)
   if(i%8===0)for(let j=0;j<5;j++)stroke(dust,'#201f2244',x+j*4,y+rand()*3,x+rand()*31-4,y-13*rand(),.65,0)
 }
 const rows=[],logs=[]
 for(let y=-end-440;y<690;y+=34){
   for(const s of [-1,1]){
     const [center,w]=lane(-y)
     const pines=-y>1680+rand()*240
     for(let i=0;i<9;i++){
       let x=center+s*(w+6+i*93+rand()*12)
       if(y< -end+328&&abs(x-lane(end)[0])<215-(y+end)*.17)continue
       if(posts.some(d=>abs(y+d)<96&&abs(x-lane(d)[0])<108))continue
       if(pines){
         if(rand()<(i?.37:.30)){
           const tree=trees[rand()*10|0],s=.71+rand()*.7
           rows.push({y,x,tree,s})
           logs.push({x,y,r:8.8*s,tree:true})
         }
       }else {
         const k=7*rand()|0
         rows.push({y,x:x+s*44,corn:corn[k],crop:earsByRow[k],s:.92+rand()*.31})
       }
     }
   }
 }
 for(let d=430;d<end-290;d+=152+rand()*159){
    if(posts.some(x=>abs(d-x)<110))continue
    const [x,w]=lane(d)
    const X=x+(rand()>.5?-1:1)*w*(.52+rand()*.32)
    const f=seed(Math.floor(d*74)),angle=(f()-.5)*1.76
    logs.push({x:X,y:-d,r:9+f()*5,len:16+f()*11,ux:cos(angle),uy:sin(angle),seed:Math.floor(d*74)})
 }
 return {logs,rows,ground:chalkSoil(ground),corn,trees,dust:dust.canvas,light:lampWash()}
}
let cutaway
export function vegetation(c,row,t,hero,poster=false,cam=null,pack=[]){
 const {x,y,s,tree,corn}=row
 c.save();c.translate(x,y)
 let press=0
 if(tree){
   const dx=hero?hero.x-x:500,dy=hero?hero.y-y-33:500
   if(hero&&y>hero.y&&abs(dx)<94*s+42&&dy> -310*s-52){
      // Only lift pigment immediately over the player. Preserve trunk, crown and roots.
      const p=cutaway??=paper(380,510,1)
      p.clearRect(0,0,380,510);p.save();p.translate(190,456)
      boughs(p,tree,x,y,s,t,cam,poster)
      p.restore();p.save();p.globalCompositeOperation='destination-out'
      mist(p,190+dx,456+dy,62,[[0,'#ffffffe6'],[.44,'#ffffffcd'],[1,'#fff0']])
      p.restore();c.drawImage(p.canvas,-190,-456,380,510)
   }else boughs(c,tree,x,y,s,t,cam,poster)
 }else{
   if(hero){
     const dx=x-hero.x,dy=y-hero.y
     const fade=(1-ease((abs(dx)-37)/78))*(1-ease((dy-31)/88))
     if(dy>0)c.globalAlpha=1-.91*fade*ease(dy/17)
     press=fade*clamp(1-abs(dy)/59)*Math.sign(dx)*.29
   }
   // Moving bodies part the leaves through pressure at their feet.
   // A bent row lets the long legs read against the pale ground.
   let broken=0
   for(const b of pack){
     if(abs(y-b.y)>150||abs(x-b.x)>192)continue
     const into=(1-ease((abs(x-b.x)-18)/106))*(1-ease((abs(y-b.y+16)-15)/103))
     broken=max(broken,into*(1-ease(b.dead/1.45)))
     press+=clamp((x-b.x)/50,-1,1)*into*.22
   }
   c.globalAlpha*=.87-.37*broken
   const sway=.059*sin(y*.017+t*2)+.03*cos(x+t*2.76)
   const lean=cam?clamp((x-cam.x)*.00039,-.11,.11):0
   c.save();c.transform(1,0,sway-press,s,0,0)
   c.globalAlpha*=.42;c.drawImage(corn,-90,-83,180,98)
   c.restore()
   c.transform(1,0,1.57*sway-lean-press,s*(.96-.35*broken),0,0)
   c.drawImage(row.crop,-79,-97,158,112)
 }
 c.restore()
}
export function ash(c,t,w,h,lum=1){
 for(let i=0;i<94;i++){
  let x=(i*457.11+sin(t*.73+i)*22+w)%w,y=(i*891.11+h-t*(9+i%17)%h)%h
  c.globalAlpha=lum*(.34+.25*sin(t*2+i))
  oval(c,'#fff',x,y,i%4?.67:1,i%4?.92:1.7,-.6)
 }
 c.globalAlpha=1
}
export function darkness(c,scene,lx,ly,r,lit,t,pulse,life){
 // Vary the light at its source. The same mask carries local lamps along the track.
 const d=scene.fog
 d.clearRect(0,0,400,800)
 wash(d,0,0,400,800,[[0,'#050507ff'],[.17,'#0c0c10f6'],[.36,'#09090af7'],[.57,'#09090bf8'],[.78,'#08080bfc'],[1,'#050507ff']])
 d.globalCompositeOperation='destination-out'
 const pool=(x,y,z,g)=>{
   d.save();d.translate(x,y);d.scale(1,.93)
   d.globalAlpha=g;mist(d,0,0,z,[[0,'#fff'],[.35,'#ffff'],[.62,'#ffffffeb'],[.76,'#ffffff84'],[.91,'#ffffff20'],[1,'#fff0']])
   d.restore()
 }
 // Use a longer throw into the woods. An irregular penumbra reaches the
 // upper boughs, while the bright centre still hangs from the rider's arm.
 d.save()
 d.translate(lx,ly);d.rotate(pulse.lean);d.scale(1,pulse.height)
 d.globalAlpha=Math.min(.98,.91*pulse.power);d.drawImage(scene.light,-r*1.49,-r*2.14,r*2.98,r*3.62)
 d.restore()
 for(const p of lit)pool(p.x,p.y,p.r,p.i)
 d.globalCompositeOperation='source-over'
 c.drawImage(d.canvas,0,0,400,800)
 c.save();c.globalAlpha=Math.min(1,life*pulse.power)
 mist(c,lx,ly,46*pulse.size,[[0,'#fffdf835'],[.24,'#efeada1b'],[1,'#eee5dc00']]);c.restore()
}
