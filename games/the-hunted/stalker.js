import {ease,mix,clamp,seed} from './common.js'
import {chisel,frame,orient,project,cos,sin,PI,tau,hypot,sqrt,min,max,abs,mul,add,sub,unit,lerp,cross,X,Y,Z} from './sculpt.js'

// Local +Y runs from the egg sac to the jaws. The plates curve around
// the abdomen. Individual bristles grow out of cracks between the plates.
function shell(kind){
 const m=chisel(32+kind),{r,globe,tube,pole,nick}=m
 const wide=[20,18,15,23][kind],len=[25,29,22,27][kind]
 globe([0,-14,6],[wide,len,18],.053,21,14)
 for(let j=0;j<9;j++){
   const a=-1.38+j*.316,k=cos(a)
   const y=-14+len*sin(a),nodes=[]
   for(let i=0;i<=16;i++){
     const b=PI*(i/16-.5)*1.18
     nodes.push([wide*k*sin(b),y-4*cos(b),6+18*k*cos(b)])
   }
   tube(nodes,nodes.map((_,i)=>.6+1.75*k*sin(PI*i/16)),.13,6)
   for(let i=0;i<36;i++){
     const b=tau*r(),x=sin(b)*k,z=cos(b)*k
     const p=[x*wide,y-4*z,6+18*z]
     nick(p,add(p,[x*6,-5-r()*9,z*(3+r()*7)]),.17+r()*.52,i%5?.022:.28)
   }
 }
 for(let i=0;i<8;i++){
   const y=-12-i*3
   const z=5+19*sqrt(max(0,1-((y+11)/len)**2)),h=kind===1?17:7
   pole([0,y,z-2],[(i%2?1:-1)*(3+r()*4),y-11,z+h*r()+4],2,.07,.11)
 }
 globe([0,7,0],[16.5,17,13.5],.09,16,10)
 for(let s of [-1,1])for(let j=0;j<5;j++){
   const p=[12*s,-5+5.3*j,1+sin(j)*2]
   globe(p,[4.8,4.6,6],.145,8,5)
   pole(p,add(p,[s*(8+r()*6),-3,4+r()*5]),1.48,.02)
 }
 return m.finish()
}
export const sockets=[[3,13,1,1.57],[6.7,11.6,2.1,1.37],[9.7,9.1,2.5,1.13],[5,12.9,-1.6,.79]]
function skull(){
 const m=chisel(187),{globe,tri,tube,r,pole,nick}=m
 globe([0,0,0],[15,12,11.3],.067,18,11)
 globe([0,7,-3],[11,7,8],.009)
 for(const d of [-1,1]){
   tube([[d*12,-6,1],[d*11,6,5],[d*3,12,4],[0,13,2]],[3,3.5,2.3,.35],.11,8)
   // Recessed uneven eye cluster under a heavy brow.
   for(const [u,y,z,a] of sockets){
     globe([u*d,y,z],[a*1.14,a,a*.88],-1.14,9,6)
   }
   for(let i=0;i<32;i++){
     const p=[d*(9+4*r()),r()*7,1-4*r()]
     nick(p,add(p,[d*(5+r()*5),-r()*8,-2-r()*12]),.35+r()*.54,.05)
   }
   for(let j=0;j<6;j++)pole([d*(1+j*1.4),11,-6],[d*(1+j),14,-10-r()*7],1,.03,j%2?.31:.13)
 }
 return m.finish()
}
function hook(){
 const m=chisel(900)
 m.tube([[0,0,0],[3,4,-4],[5,7,-10],[4,9,-15],[.2,12,-20],[-2,12,-22]],[3.5,4,3.1,1.8,.86,.04],.13,8)
 m.tube([[4.1,5,-5],[6.3,7,-11],[4.6,9,-15],[.2,12,-20]],[.89,.95,.57,.02],.39,4)
 for(let i=0;i<6;i++)m.pole([3,6+i,-7-i*1.46],[-2,8+i,-6-i*1.3],.95,.01,.17)
 return m.finish()
}
function limb(n){
 const m=chisel(781+n),{tube,nick,globe,pole,r}=m
 const w=[3.13,2.23,1.13,.84][n]
 const knots=[0,.075,.24,.67,.88,1].map((z,i)=>[0,i===2?w*.29:i===3?-w*.23:0,z*54])
 tube(knots,[1,1.22,.87,.61,.52,n===2?.035:.45].map(v=>v*w),.093,7,.13)
 globe([0,0,1.2],[w*1.17,w*1.05,3.09],.13,9,6)
 for(let i=0;i<24;i++){
   const a=i*2.39,h=r()*.92,p=[w*(.95-.55*h)*cos(a),w*(.96-.59*h)*sin(a),h*54]
   const f=w*(.52+r()*1.28)
   nick(p,add(p,[cos(a)*f,sin(a)*f,r()*5.8]),.16+r()*.56,i%3?.023:.23)
 }
 if(n<2)for(let j=0;j<4;j++){
   const z=6.5+6.7*j
   pole([0,0,z],[w*(j%2?1:-1)*1.86,-2,z-6.4],.83,.01,.07)
 }
 return m.finish()
}
const shells=[0,1,2,3].map(shell),face=skull(),fang=hook(),bones=[0,1,2,3].map(limb)
function segment(emit,n,a,b,depth,scale,side=1){
 const vec=sub(b,a),up=unit(vec)
 const across=unit(cross(up,abs(up[1])<.9?Y:X))
 emit(bones[n],a,[mul(across,scale*side),mul(cross(up,across),scale),mul(vec,1/54)],depth,2,1,1)
}

// A foot is either planted in world coordinates or following one swing
// arc. Each side moves in alternating groups, with the opposite side offset.
function contact(b,leg,roads,lead){
 const s=b.scale,angle=b.heading,forward=[cos(angle),sin(angle),0],right=[sin(angle),-cos(angle),0]
 const X=b.x+clamp((b.vx||0)*lead,-s*24,s*24),Y=b.y+clamp((b.vy||0)*lead,-s*24,s*24)
 const origin=[X,Y,0]
 for(const q of [1,.87,.68,.5,.31,.15]){
   const end=add(origin,add(mul(right,leg.side*leg.spread*s*q),mul(forward,leg.fan*s*q)))
   // Test the toe and the path of the shin against roots and walls.
   if(!roads||roads.clear(b.x,b.y,end[0],end[1],2.5))return end
 }
 return [b.x,b.y,0]
}
function stance(b,roads){
 const n=[4,5,4,6][b.kind]
 b.legs=[]
 for(const d of [-1,1])for(let i=0;i<n;i++){
   const f=2*i/(n-1)-1
   const leg={side:d,f,fan:f*(b.kind===2?47:58)+4,spread:(b.kind===2?66:87)-22*f*f+8*sin(4*i+d),parity:(i+(d===1))%2,delay:i*.023+(d>0?.036:0)}
   leg.toe=contact(b,leg,roads,0);leg.anchor=leg.toe
   b.legs.push(leg)
 }
 b.beat=0;b.surge=0;b.velocity=0;b.wound=0;b.load=0;b.lean=0;b.reach=0
}
function anatomy(b){
 const g=b.grab||0,t=b.age+g,s=b.scale,dir=b.heading
 const panic=(b.scar||0)%2?1:-1
 const attack=b.attack||0,wind=b.reach
 const lunge=b.dive||0
 const take=ease((b.grab||0)/.22),d=b.dead||0
 const crash=b.crash,fall=crash?ease(d/crash.turnTime):0
 const heave=(1-fall)*(sin(t*3.28)*1.44+cos(b.beat*2)*1.7)
 const height=[90,96,71,97][b.kind]
 const approach=(b.stoop||0)*(1-lunge)*(1-take)
 // Brace, lift, two short pulls, then lower the empty claws.
 const snatch=ease((g-.265)/.49)*(1-.65*ease((g-1.91)/.66))
 const tug=sin(PI*ease((g-1.045)/.198))+sin(PI*ease((g-1.445)/.212))
 const brace=sin(PI*ease(g/.42))
 const high=height+heave-3.7*b.load+wind*11-lunge*(1-take)*(height-51/s)-take*(height-52/s)+snatch*59-8*brace+9*tug+b.surge*5-8*(b.stun||0)-approach*(height-63/s)
 const z=crash?crash.z:high
 const twist=sin(PI*fall)
 const side=(b.fallSide||1)*[.85,1.34,.32][b.finish??0]
 const lateral=-4*b.lean+panic*b.surge*6+side*fall*13
 const push=8*lunge*(1-take)-6*wind+take*8-b.surge*10
 const center=[b.x+s*(lateral*sin(dir)+push*cos(dir)),b.y+s*(-lateral*cos(dir)+push*sin(dir)),z*s]
 const pitch=-.06-.065*sin(t*2.38)-wind*.17-.18*lunge-.13*brace+.14*snatch+.19*tug+.23*b.surge-.13*approach
 const roll=snatch*.121*sin(g*6.5)+sin(b.beat)*.054+b.lean*.084+panic*b.surge*.23
 const spin=crash?crash.rebound:0, dir2=dir+(crash?crash.twist*fall:0)
 const rollOver=mix(roll,side*1.12,fall)+spin*side*.25
 const dive=mix(pitch,-.08,fall)+twist*[.71,.11,-.56][b.finish??0]+spin*.16
 const axes=frame(dir2,dive,rollOver,s)
 const top=add(center,orient(axes,[0,17,-2]))
 const mouth=frame(dir2+panic*.19*b.surge,dive-(.24+.18*wind+.15*take-.33*b.surge)*(1-fall)-.08*fall,rollOver+panic*b.surge*.28,s)
 const closing=ease((g-.181)/.11)
 const open=.16+.12*sin(t*5.4)+.36*b.surge+wind*.69+lunge*.42
 const gape=mix(open,1.1-.68*closing-.41*tug+.24*sin(13*g)*snatch-.28*ease((g-1.7)/.2),ease(g/.13))*(1-fall)
 const bite=add(top,orient(mouth,[0,13,-12]))
 return {s,center,axes,top,mouth,bite,gape,wind,lunge,fall,side}
}
// Inertia, then an inelastic collision. Ground contact drives both the
// landing sound and the little second flex of the legs.
function tumble(b,dt){
 const k=b.finish??0
 if(!b.crash){
   const z=(b.pose?.center[2]??84*b.scale)/b.scale
   const v=[121,17,-158][k],g=780
   const duration=(v+sqrt(v*v+2*g*max(0,z-15)))/g
   b.crash={z,v,g,rebound:0,turnTime:duration+.105,twist:[.17,.88,.09][k]*(b.fallSide||1),landed:0}
 }
 const q=b.crash
 if(!q.rest){
   q.v-=q.g*dt;q.z+=q.v*dt
   if(q.z<=15){
     q.z=15
     if(!q.landed)q.landed=b.dead
     q.v*=-.21
     if(q.v<23){q.v=0;q.rest=true}
   }
 }
 q.rebound=q.landed?sin(PI*ease((b.dead-q.landed)/.218)):0
}
export function predator(api,roads){
 function sync(b,dt,grab=0,travel=0){
   if(!b.legs)stance(b,roads)
   b.grab=grab
   if(b.dead>1.2)return
   if(b.dead)tumble(b,dt)
   if(b.wound!==(b.scar||0)){
     b.velocity+=16;b.wound=b.scar||0
   }
   b.velocity+=dt*(-224*b.surge-18*b.velocity)
   b.surge+=b.velocity*dt
   b.beat+=travel*.087/b.scale
   const move=clamp(hypot(b.vx,b.vy)/165),hips=frame(b.heading,0,0,b.scale)
   // Conserve the stance as the animal turns. Both sides retain support
   // while the neighbouring limbs swing. The first pair also acts as claws.
   const airborne=[0,0],limit=Math.floor(b.legs.length/4)
   const attack=b.attack||0
   const dive=ease((attack-.48)/.12)*(1-ease((attack-.8)/.36))
   b.dive=max(dive,(b.dive||0)-dt*6.6)
   const reach=ease(attack/.43)*(1-ease((attack-.49)/.13))
   b.reach=reach?reach:max(0,b.reach-dt*7.8)
   for(const l of b.legs)if(l.start)airborne[+(l.side>0)]++
   for(const l of b.legs){
     const bank=+(l.side>0)
     if(b.dead){
       l.start??=l.toe
       if(!l.fold){
         l.fold=l.toe
         l.curl=[.41,.57,.31][b.finish??0]+.14*sin(l.f*4+l.side)
       }
       const q=b.crash,k=b.finish??0
       const delay=l.delay*(k===2?.4:1)+(l.side===b.fallSide?0:.063)
       const u=ease((b.dead-delay)/(.12+q.turnTime*.91))
       const goal=lerp([b.x,b.y,0],l.fold,l.curl)
       l.toe=lerp(l.fold,goal,u)
       l.toe[2]+=b.scale*(sin(PI*u)*(12+6*l.f+(k===0?16:0))+q.rebound*5)
       continue
     }
     const home=add([b.x,b.y,0],orient(hips,[l.side*l.spread,l.fan,0]))
     const over=hypot(home[0]-l.toe[0],home[1]-l.toe[1])/b.scale
     const lift=b.attack>.03&&b.attack<.6&&l.f>.65
     if(!l.start&&!lift&&airborne[bank]<limit&&(over>33||over>13&&sin(b.beat+l.parity*PI+l.f*.65)>.05)){
       // A blocked leg can be fully extended against a root even while its
       // nominal landing point is still far away. Keep that foot at rest.
       if(l.tried&&hypot(l.tried[0]-home[0],l.tried[1]-home[1])<5*b.scale)continue
       const end=contact(b,l,roads,.19)
       l.tried=home
       if(hypot(end[0]-l.toe[0],end[1]-l.toe[1])<5*b.scale)continue
       airborne[bank]++;l.start=l.toe;l.end=end;l.progress=0
       l.duration=.19-.102*move
     }
     if(l.start){
       l.progress=min(1,l.progress+dt/l.duration)
       l.toe=lerp(l.start,l.end,ease(l.progress))
       l.toe[2]+=b.scale*sin(PI*l.progress)*(10+move*11)
       if(l.progress===1)l.toe[2]=0
       if(l.progress>=1){l.start=null;l.anchor=l.toe;airborne[bank]--}
     }
   }
   // Shift weight off the legs in the air, distilling all contacts into
   // one damped body motion that also moves the jaw and eye sockets.
   const rate=1-Math.exp(-dt*12)
   b.load+=rate*((airborne[1]+airborne[0])/(2*limit)-b.load)
   b.lean+=rate*((airborne[1]-airborne[0])/limit-b.lean)
   b.pose=anatomy(b)
 }
 function joints(b,l,p){
   const {center,axes,s,wind,lunge,fall}=p,d=l.side,f=l.f
   const root=add(center,orient(axes,[d*(12-2*f*f),3+f*13,0]))
   const toe=l.toe.slice()
   if(f>.65){
     const grab=ease((b.grab||0)/.18),lift=wind*.8+grab
     toe[2]+=s*(wind*67+grab*35)
     toe[0]+=s*(cos(b.heading)*18*wind-sin(b.heading)*d*28*lift)
     toe[1]+=s*(sin(b.heading)*18*wind+cos(b.heading)*d*28*lift)
     if(b.grab){
       const close=ease((b.grab-.076)/.28)*(1-ease((b.grab-1.66)/.64))
       const claw=add(p.bite,orient(p.mouth,[d*(f>.91?8:22),3,-(f>.91?11:17)]))
       for(let j=0;j<3;j++)toe[j]=mix(toe[j],claw[j],close)
     }
   }
   // The distal joint trails behind its planted tip. Solve the femur and
   // tibia lengths in the plane through the hip, ankle and outward pole.
   const low=sub(toe,root),horizontal=unit([low[0],low[1],0])
   const ankle=add(toe,add(mul(horizontal,(fall*14-9)*s),[0,0,mix(32,4,fall)*s]))
   const axis=sub(ankle,root),dist=hypot(...axis)||.01,v=unit(axis)
   const a=s*(52+abs(f)*6),shin=s*91
   const h=clamp((dist*dist+a*a-shin*shin)/(2*dist),-a*.8,a)
   const radius=sqrt(max(0,a*a-h*h))
   const pole=unit(cross(cross(v,Z),v))
   let knee=add(add(root,mul(v,h)),mul(pole,radius))
   // When the ankle tucks beneath a shoulder the pole may be nearly
   // vertical. Keep the elbow outside the carapace as the foot comes up.
   const elbow=add(root,orient(axes,[d*(44-abs(f)*7+6*cos(f*9)),f*35,36-13*f]))
   knee=lerp(elbow,knee,.65*ease((dist/s-58)/30))
   const folded=add(ankle,add(mul(horizontal,19*s),[0,0,(5+8*(1-f*f))*s]))
   knee=lerp(knee,folded,ease(fall))
   knee[2]+=s*(1-fall)*(1.65*sin(b.age*4+d+f*3)+7*b.surge*d)
   return [root,knee,ankle,toe]
 }
 function paint(emit,b){
   if(!b.legs)stance(b,roads)
   const p=b.pose||anatomy(b)
   const {center,axes,s,top,mouth,gape,fall}=p
   const depth=b.y
   for(const l of b.legs){
     const points=joints(b,l,p)
     for(let i=0;i<3;i++)segment(emit,i,points[i],points[i+1],depth,s*(b.kind===2?.84:1),l.side)
   }
   emit(shells[b.kind],center,axes,depth,2)
   emit(face,top,mouth,depth,2,1-.88*fall)
   for(let d of [-1,1]){
     const socket=add(top,orient(mouth,[d*5,7,-4]))
     const z=gape*.77
     const jaw=[add(mul(mouth[0],cos(z)*d),mul(mouth[2],sin(z))),mouth[1],add(mul(mouth[2],cos(z)),mul(mouth[0],-d*sin(z)))]
     emit(fang,socket,jaw,depth,2)
     const a=add(top,orient(mouth,[11*d,3,-1])),k=add(top,orient(mouth,[d*(19+4*gape),10,-6+4*gape]))
     const e=add(top,orient(mouth,[d*(16+6*gape),19,-20+12*fall]))
     segment(emit,3,a,k,depth,s*1.5);segment(emit,2,k,e,depth,s*.84)
   }
 }
 function head(b){
   if(!b.legs)stance(b,roads)
   const [x,y]=project((b.pose||anatomy(b)).top)
   return [x-b.x,y-b.y]
 }
 return {sync,paint,head,chest:()=>Array.from(new Float32Array(api.memory.buffer,api.anchors(),2)),
   study(t,scale,kind=3){
     const b={x:200,y:476,age:t,scale,heading:PI*.5+.061*sin(t*1.2),kind,dead:0}
     stance(b,null);b.beat=t*.81;b.pose=anatomy(b);return b
   }}
}
