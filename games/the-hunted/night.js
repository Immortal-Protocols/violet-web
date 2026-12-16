import {sin,cos,hypot,abs,clamp,mix,ease,path,oval,line,stroke,mist,scratch,brim,K,W} from './common.js'
import {orient,add,project} from './sculpt.js'
import {sockets} from './stalker.js'

// The same gust changes the brightness of the glass, bends the flame
// and draws in the entire pool. No random noise per rendered frame.
export function lantern(t,p,reduced){
 if(reduced)return {size:1,power:1,height:1,lean:0}
 const lift=.48*sin(t*5.43+sin(t*2.22))+.35*sin(13.8*t)+.17*sin(26*t+.9*cos(7*t))
 const dip=Math.max(0,cos(2.39*t+1.21*sin(1.32*t)))**9*(.67+.33*cos(11*t))
 const flame=.104*lift-.166*dip
 return {size:1+flame,power:1+.81*flame-.071*dip,height:1+.058*sin(4.8*t)-.084*dip,
   lean:.11*p.pend+.042*sin(3.23*t)+.021*cos(8.1*t)}
}

// Use the sockets of the actual articulated skull, even outside the
// moving light. Corn filters the reflection. Solid cover blocks it.
const silver=[[0,'#fffff9d5'],[.21,'#fffeed87'],[.48,'#f9f7e933'],[1,'#fbedce00']]
export function wick(c,l,t,pulse){
 const power=clamp(l.intensity)
 if(!power)return
 const lean=clamp(.55*Math.sin(t*16.8)+.78*Math.sin(t*5.7)+2*pulse.lean,-1,1)
 c.save()
 c.globalAlpha=power
 mist(c,l.x,l.y,17*pulse.size,silver)
 c.translate(l.x,l.y);c.rotate(l.angle)
 // The foot stays pinned to the base of the chimney.
 c.beginPath();c.moveTo(-1.83,2.44)
 c.quadraticCurveTo(-2,-.6,lean*2,-4.8*pulse.size)
 c.quadraticCurveTo(1.2+lean*.6,-.75,1.73,2.6)
 c.quadraticCurveTo(.52,5,-1.83,2.44)
 c.fillStyle='#fffef2';c.fill()
 stroke(c,'#fffde8ac',-4.06,-3.1,-4.5,2.4,.73,.12)
 c.restore()
}

export function reflect(c,b,p,t,roads,phase,caught){
 const dist=hypot(b.x-p.x,b.y-p.y)
 if(dist>323||!roads.clear(b.x,b.y,p.x,p.y,-1))return
 const {top,mouth,s}=b.pose
 const intensity=ease((323-dist)/112)*(caught?1-ease((phase-1.91)/.69):1)
 // At a three-quarter view the far row disappears behind the brow.
 const side=cos(b.heading),back=clamp(-sin(b.heading)),far=ease((dist-98)/123)
 c.save()
 for(const d of [-1,1]){
   const foreshortening=1-.94*ease((d*side-.36)/.63)
   for(let i=0;i<sockets.length;i++){
     const [u,v,w,r]=sockets[i],m=[1,.76,.55,.61][i]*(1-far*[0,.47,.68,.06][i])
     const [x,y]=project(add(top,orient(mouth,[d*u,v,w])))
     const q=s*r*(.98+.1*sin(b.id*7+t*4+i)+.14*b.reach)
     // The hat can briefly cross the brow as the jaws come down.
     const cover=ease((hypot(x-p.x,y-p.y+49)-8)/12)
     const visible=caught?mix(cover,1,ease(phase/.21)):cover
     c.globalAlpha=clamp(visible*intensity*m*foreshortening*(1-.65*back))
     mist(c,x,y,q*(b.attack?5.13:4.06),silver)
     oval(c,'#fffef4',x,y,q*(i===0?1.22:1.03),q*.78,-.38*d)
   }
 }
 c.restore()
}

// Pieces leave the rider at the instant the claws close. Bounce until
// they settle on the same ground as the feet.
function loose(x,y,vx,vy,spin,base,gravity){
 let theta=.05,rest=false
 return {step(dt){
   if(rest)return
   vy+=gravity*dt;y+=vy*dt;x+=vx*dt;theta+=spin*dt
   if(y>=base){
     y=base;vy*=-.26;vx*=.53;spin*=-.45
     if(abs(vy)<23)rest=true
   }
 },paint(c,draw){
   c.save();scratch(c,x,base+3,16,2,'#11101766',6)
   c.translate(x,y);c.rotate(rest?-.07:theta);draw();c.restore()
 }}
}
function chain(c,x,y,a,b,l,n){
 const u=x+sin(a)*l,v=y+cos(a)*l
 line(c,K,1.92,x,y,u,v,u+sin(b)*n,v+cos(b)*n)
}
export function capture(p,foe){
 const side=p.side,start=Math.atan2(p.y-foe.y,p.x-foe.x)
 const turn=Math.atan2(cos(start),sin(start))
 const rim=loose(p.x,p.y-49,-side*62,-98,8*side,p.y+3,443)
 const metal=loose(p.x+17*side,p.y-32,35*side,-39,13*side,p.y-1,529)
 let swing=0,omega=side*2.1,previous=p.x
 const state={
   x:p.x,y:p.y-47,
   turn:g=>start+turn*.89*ease((g-.19)/.79)+.095*sin(g*8.4)*ease(g/.43),
   step(dt,g,b){
     const [x,y]=project(b.pose.bite),join=ease(g/.26)
     state.x=mix(p.x,x,join);state.y=mix(p.y-47,y,join)
     // The suspended body lags a change of direction. Each upward
     // impulse transfers through the shoulders, followed by the feet.
     omega+=dt*(-66*sin(swing)-4.6*omega)+(state.x-previous)*.22
     previous=state.x;swing=clamp(swing+omega*dt,-.77,.77)
     rim.step(dt)
     metal.step(dt)
   },
   debris(c,g){
     rim.paint(c,()=>{c.scale(.62,.62);brim(c,0)})
     metal.paint(c,()=>{
       c.scale(side,1)
       path(c,'M-6 -3 L1 -3 2 -2 12 -2 12 1 1 1 0 3 -4 3 -7 7 -10 5 -7 1Z',K,'#b6b4af',.53)
       line(c,'#e8e6dc',.65,-5,-1,0,-1,1,.3)
     })
   },
   rider(c,g,b){
     if(g>1.786)return
     const grip=ease(g/.24),lift=ease((g-.26)/.37)
     const pull=ease((g-1.01)/.233),last=ease((g-1.405)/.327)
     const kick=(.48+.52*lift)*(1-ease((g-1.16)/.45))
     const bob=sin(17*g+.83*sin(g*4))
     const bite=12*grip+19*pull+32*last
     c.save();c.translate(state.x,state.y)
     c.rotate(swing-.22*side*lift+.12*bob*kick)
     c.beginPath()
     c.moveTo(-54,66);c.lineTo(-54,-32+32*grip)
     for(let i=-48;i<=48;i+=2)c.lineTo(i,-32+32*grip-.006*i*i+grip*1.2*sin(i*1.87))
     c.lineTo(54,66);c.closePath();c.clip()
     c.translate(0,7+3*grip-bite)
     const hx=2.3*bob*kick,hy=18.4-2.6*grip
     // The shoulder is held. Arms flail independently of the kicking knees.
     line(c,K,1.86,0,-3,0,2,hx,hy)
     for(const d of [-1,1]){
       const beat=sin(g*17+1.6*d+.6*sin(g*5))
       chain(c,hx,hy,d*(.31+kick*.39)+beat*kick*.75,d*.21+kick*(.7*beat-.98),9.6,10.5)
       chain(c,0,0,d*(1.05+.86*kick*beat),d*(.51-.7*kick*beat),10,11)
     }
     oval(c,W,0,-8.4,7.97,8.34)
     c.strokeStyle=K;c.lineWidth=1.76;c.stroke()
     for(const d of [-1,1]){
       oval(c,K,3*d,-9,2,2.44);oval(c,W,3*d,-9,1.17,1.45)
       oval(c,K,3*d,-9.8,.57,.83)
     }
     oval(c,K,0,-4.74,1.54,1.68)
     c.restore()
   }
 }
 return state
}
