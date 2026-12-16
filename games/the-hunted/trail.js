import {guideWings,mothPrint} from './wings.js'
import {bleeds} from './moon/bleed.js'
import {sin,cos,clamp,ease,mix,PI,rand,hypot,oval,line,stroke,mist,path,K,W} from './common.js'
import {posts,lane} from './woods.js'

export function blood(){
 const stains=[],drops=[],print=bleeds(),blots=[]
 const stain=(x,y,a,k)=>stains.push({x,y,a,k,t:0})
 function burst(x,y,z,a,force=1){
   // Torn pigment at the contact point. Ballistic beads make their own
   // smaller impressions, only when they strike the earth.
   blots.push({x,y:y-z,a,k:force,t:0})
   for(let j=0;j<Math.round(22*force);j++){
     const dir=a+rand(-1,1)*(j%6?.61:2.4),v=rand(25,155)*force*(j%3?1:.43)
     drops.push({x,y,z,dx:v*cos(dir),dy:v*sin(dir)*.64,dz:rand(-105,78),
       k:rand(.36,1.66)*force,shade:j%4?'#7b0c20':'#ad2030'})
   }
 }
 function step(dt){
   for(let j=blots.length-1;j>=0;j--)if((blots[j].t+=dt)>.21)blots.splice(j,1)
   for(let i=drops.length-1;i>=0;i--){
     const d=drops[i]
     d.dz-=874*dt;d.x+=dt*d.dx;d.y+=dt*d.dy;d.z+=dt*d.dz
     if(d.z<=0){
       stain(d.x,d.y,Math.atan2(d.dy,d.dx),d.k*(i%11?1.3:3.68))
       drops.splice(i,1)
     }
   }
   for(let i=stains.length-1;i>=0;i--)if((stains[i].t+=dt)>32)stains.splice(i,1)
 }
 return {burst,step,drops,stains,blots,pool:(x,y,a)=>stain(x,y,a,12),
 floor(c){print(c,{stains},()=>true)},air(c,light,radius){
   c.save()
   for(const f of blots){
     const u=f.t/.21
     c.save();c.translate(f.x,f.y+u*u*8);c.rotate(f.a)
     const k=(.27+ease(u*2.15))*(1-.62*u)*f.k
     c.scale(k,k*.86)
     for(let j=0;j<11;j++){
       const dir=.84*cos(j*8.37),span=9+18*(.5+.5*sin(44*j))
       const a=span*cos(dir),b=span*sin(dir)
       c.save();c.globalAlpha=(1-u)**1.2*.73
       c.lineWidth=.42+(j%3)*.49;c.strokeStyle='#841529'
       c.beginPath();c.moveTo(a*u*.73,b*u*.73);c.quadraticCurveTo(a*.53,b*.44-3,a,b);c.stroke()
       oval(c,'#a20f25',a,b,.8+j%2,.68,dir)
       c.restore()
     }
     for(let j=0;j<22;j++){
       const r=sin(j*917),x=2+8*cos(j*5.42),y=7*r
       oval(c,j%3?'#7c0c204a':'#a30c224d',x,y,5*(1-u),2*(1-u),r)
     }
     c.restore()
   }
   for(const v of drops){
     const y=v.y-v.z,k=v.k,dx=v.dx*.016,dy=(v.dy-v.dz)*.016
     c.globalAlpha=ease((radius+122-hypot(v.x-light.x,y-light.y))/100)
     oval(c,v.shade,v.x-.4*dx,y-.4*dy,k+.36*hypot(dx,dy),k*.65,Math.atan2(dy,dx))
   }
   c.restore()
 }}
}
// The guide travels on its own clock and waits ahead. A lost walker sees a
// return flight toward the turn they missed, including a missed lamp behind them.
export function guide(){
 let distance=94,x=44,y=-131,bank=0,vx=0,vy=0
 function step(p,lit,dt,t,pack=[]){
   const here=-p.y,goal=posts[lit]
   const lead=clamp(189+28*sin(t*.91),158,220)
   const far=Math.abs(p.x-lane(here)[0])>117
   const ahead=Math.min(goal,here+(far?88:lead))
   distance+=clamp(ahead-distance,-138*dt,dt*(156+20*cos(t*1.7)))
   if(here>goal-27)distance=goal
   let dx=lane(distance)[0]-p.x,dy=-distance-p.y
   let ratio=Math.min(1,143/Math.abs(dx),282/Math.abs(dy))
   const perch=ease(1-Math.abs(goal-distance)/98)
   let tx=p.x+dx*ratio+perch*(lit===3?0:-17)+sin(t*2.37)*(19-15*perch)+sin(t*4.1)*5
   let ty=p.y+dy*ratio-27-68*perch+cos(t*2.93)*7+sin(t*7.88)*3
   for(const b of pack){
     if(!b.pose||b.dead)continue
     const [X,Y,Z]=b.pose.top
     const near=ease(1-hypot(tx-X,ty-Y+Z*.91)/91)
     tx+=near*(b.id%2?57:-57);ty-=near*36
   }
   // Bank into a turn before accelerating. The spring coasts through the
   // moving target and settles into a short orbit above the unlit post.
   const k=9,friction=Math.exp(-dt*k*1.47)
   vx=(vx+(tx-x)*dt*k*k)*friction
   vy=(vy+(ty-y)*dt*k*k)*friction
   x+=vx*dt;y+=vy*dt
   bank+=(clamp(vx*.0052,-.87,.87)-bank)*(1-Math.exp(-dt*11))
 }
 return {step,draw:(c,t,atlas)=>mothPrint(c,x,y,t,bank,atlas),
   paint:(emit,t)=>guideWings(emit,t,bank),at:()=>({x,y,distance})}
}
