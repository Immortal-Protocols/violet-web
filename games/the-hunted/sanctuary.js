// Carved directly in the forest's units. The projection and the orientation
// of the masonry never depend on the player's position or camera.
import {chisel,add,sub,lerp,mul,cross,unit,frame,orient,cos,sin,tau,PI,max,min,abs,Z,X,Y} from './sculpt.js'
import {software} from "./sculpt.js"
import {mist,oval,stroke,paper} from './common.js'
function briar(m,base,h,dir,depth=3,width=h*.038){
 const {r,tube,nick}=m
 const d=[dir*h*(.24+r()*.42),h*(r()-.46)*.38,h]
 const a=add(base,[d[0]*.25,d[1]*.7,h*.58]),b=add(base,d)
 tube([base,a,b],[width,width*.5,.025],.087,4,.2)
 if(depth>0){
   briar(m,a,h*(.38+.4*r()),-dir,depth-1,width*.57)
   briar(m,lerp(a,b,.63),h*(.33+.29*r()),dir,depth-1,width*.43)
 }
 for(let j=0;j<5;j++){
   const p=lerp(a,b,r()),v=add(p,[dir*(j%2?-1:1)*(r()*9+1),r()*6-3,r()*8-1])
   nick(p,v,.4+r()*.86,.04+.13*r())
 }
}
function shore(m,x,y,scale){
 const {r,nick,globe}=m
 for(let j=0;j<11;j++){
   const a=tau*r(),d=r()*17*scale,w=scale*(1.5+5*r())
   globe([x+cos(a)*d,y+sin(a)*d,1],[w,w*.81,w*(.41+r())],.18+.15*r(),6,4,.31)
 }
 for(let j=0;j<40;j++){
   const a=[x+(r()-.5)*27*scale,y+r()*12*scale-4,0]
   nick(a,add(a,[(r()-.5)*14*scale,r()*4,scale*(3+r()**2*22)]),(.45+r())*scale,.02+r()*.21)
 }
}
function ruin(straight=false){
 const m=chisel(37571),{r,quad,tri,tube,pole,nick,globe,box}=m
 const C=.037,B=.12,P=.33
 // A chisel follows each broken timber, with splintered edges and a
 // lengthwise cut running along the surface facing the light.
 function beam(a,b,w,ink=.1){
   const n=unit(sub(b,a))
   const f=unit(cross(n,abs(n[0])>.88?Z:X)),u=cross(f,n)
   tube([a,lerp(a,b,.52),b],[w,w*1.08,w*.91],ink,6,.15)
   for(let j=0;j<10;j++){
     const ang=j*2.4,k=add(mul(u,cos(ang)*w),mul(f,sin(ang)*w))
     nick(add(lerp(a,b,r()*.32),k),add(lerp(a,b,.61+r()*.44),k),.27+r()*.56,j%3?.028:.48)
   }
 }
 function wall(x,y,w,d,base,h,roof){
   box(x,y-d,base,w,d,h,.084)
   if(roof){
     tri([x,y,h+base],[x+w*.5,y,h+base+roof],[x+w,y,h+base],.15)
   }
   // Individual courses of dressed fieldstone, weathered to different depths.
   for(let side=0;side<2;side++){
     const width=side?d:w
     for(let z=base;z<base+h+(side?0:roof);z+=6){
       const inset=z<base+h?0:width*.5*(z-h-base)/roof
       for(let i=inset;i<width-inset-1;){
         const len=min(6+r()*12,width-i-inset)
         const k=1+r()*1.8,H=4.28+r()*1.54
         const col=(side?.085:.13)+r()**2*.21
         if(side)box(x+w-.1,y-i-len,z,k,len-.28,H,col)
         else box(x+i,y-.1,z,len-.27,k,H,col)
         for(let j=0;j<5;j++){
           const p=r()*len,v=z+r()*H
           const a=side?[x+w+k,y-i-p,v]:[x+i+p,y+k,v]
           nick(a,add(a,[side?0:2+r()*4,side?4:0,1+r()*3]),.2+r()*.48,j===0?.61:.016)
         }
         i+=len
       }
     }
   }
 }
 function arch(x,y,h,w,H,side=false,door=false,opening=false){
   const pt=(u,v,d)=>side?[x+d,y+u,h+v]:[x+u,y+d,h+v]
   const points=(rad,height,d)=>[pt(-rad,0,d),pt(-rad,height*.6,d),pt(-rad*.89,height*.75,d),
     pt(-rad*.57,height*.87,d),pt(0,height,d),pt(rad*.56,height*.87,d),pt(rad*.89,height*.75,d),pt(rad,height*.6,d),pt(rad,0,d)]
   for(const [k,c,z] of [[3.6,P,3.4],[2.5,C,4],[0,door?-1.23:opening?.015:-.83,4.6]]){
     const row=points(w+k,H+k,z),p=pt(0,H*.4,z)
     for(let j=0;j<row.length;j++)tri(p,row[j],row[(j+1)%row.length],c)
   }
   for(const f of [-1,1]){
     tube(points(w+2*f,H+f*2,5.2),Array(9).fill(f>0?1.46:1.01),f>0?.28:C,5)
     if(door){
       beam(pt(f*(w+5),-1,6),pt(f*(w+5),H*.63,6),3.44)
     }
   }
   if(!door&&!opening){
     for(let j=-1;j<=1;j++)pole(pt(j*w*.46,0,5.4),pt(j*w*.46,H*(j?.82:1),5.4),.95,.63,C)
     for(let j=0;j<6;j++){
       pole(pt(-w,H*(.08+.114*j),5.4),pt(w,H*(.11+.114*j),5.4),.79,.51,C)
       if(j%2)nick(pt(-w,H*(.06+.11*j),5.7),pt(.5*w,H*(.21+.11*j),5.7),1.4,C)
     }
     beam(pt(-w-4,0,4),pt(w+4,0,4),1.86)
   }
 }
 function rose(x,y,z,R){
   const pt=(i,d,v)=>[x+d*cos(i),y+v,z+d*sin(i)]
   for(let i=0;i<40;i++){
     const a=i*tau/40,b=(i+1)*tau/40
     tri(pt(0,0,4),pt(a,R,4),pt(b,R,4),C)
     quad(pt(a,R,4),pt(b,R,4),pt(b,R+3,4),pt(a,R+3,4),.23+r()*.22)
   }
   for(let j=0;j<12;j++){
     const a=j*tau/12
     const at=(p,d)=>pt(a+p,d*R,5)
     quad(at(0,.21),at(.158,.6),at(0,.96),at(-.158,.6),-.75)
     pole(at(.21,.24),at(.27,.97),.63,.91,P)
   }
   globe(pt(0,0,6),[3,1,3],-.84,10,6)
 }
 // The nave has one long receding side and a pair of uneven gables.
 wall(-86,0,172,119,1,82,73)
 for(let f of [-1,1]){
   for(let j=0;j<2;j++)arch(f*(46+21*j),0,16,6,48)
   beam([f*77,4,85],[f*84,12,0],4.7)
   beam([f*28,4,123],[f*82,4,79],3.4)
   for(let j=0;j<4;j++){
     const Y=-12-32*j
     if(f===1)arch(86,Y,16,7,53,true)
     beam([f*86,Y-15,80],[f*95,Y-15,0],4.15)
   }
   // Overlapping slate with ragged lips, missing corners and a sagging ridge.
   const pt=(u,v,d=0)=>[f*u*96,v,156-u*80-4*sin(u*PI)-sin(-v*.026)*4+d]
   for(let i=0;i<14;i++)for(let j=0;j<16;j++){
     const v=10-j*9.1+(i%2)*4.3,u=i/14,l=u+(1.07+r()*.31)/14
     const a=pt(u,v),b=pt(u,v-9.7),e=pt(l,v-.3,2.3),d=pt(l+r()*.011,v-9.4,2)
     quad(a,b,d,e,.075+r()**2*.23)
     quad(e,d,add(d,[0,0,-2]),add(e,[0,0,-2]),.024)
     for(let j=0;j<3;j++){
       const f=r()
       nick(add(lerp(a,b,f),[0,0,1]),add(lerp(e,d,f),[0,0,.18]),.77,j?.044:.34)
     }
   }
   beam(pt(.995,12),pt(.995,-130),4)
   beam(pt(0,15),pt(1.09,15),5.22)
   beam(pt(.07,13,-7),pt(.97,13,-7),1.8)
   for(let j=0;j<34;j++){
     const u=r()
     pole(pt(u,18),pt(u+.035,18,-5-r()**2*17),.77,0,.071)
   }
 }
 beam([-2,9,157],[-1,-133,156],3)
 // The chancel steps sit under the feet at the end of the path.
 for(let i=0;i<5;i++){
   const w=21+3*i
   box(-w,11+i*4,0,w*2,5,12-i*2.25,.38)
   beam([-w,16+i*4,11-i*2.25],[w,16+i*4,11-i*2.25],1.23)
 }
 wall(-26,12,52,53,2,185,0)
 for(let f of [-1,1]){
   beam([f*24,16,1],[f*24,16,185],3.16)
   beam([f*26,16,94],[f*26,-41,95],1.6)
   beam([f*25,20,53],[0,20,75],3.12)
 }
 for(let h of [80,125,132,187]){
   box(-29,-43,h,58,60,3,.12)
   beam([-30,17,h+3],[30,17,h+3],2.25,.27)
 }
 rose(0,13,104,16)
 arch(0,12,12,13,52,false,true)
 arch(0,12,137,12,43,false,false,true)
 arch(26,-13,137,12,43,true)
 // Octagonal taper with a bent finial and wind-whipped cross.
 const apex=[straight?0:-8,-14,273]
 for(let i=0;i<8;i++){
   const point=a=>[40*cos(a+.39),-14+38*sin(a+.39),190]
   const a=point(i*PI/4),b=point((i+1)*PI/4)
   tri(a,b,apex,.057+.07*r())
   beam(a,apex,1.4,.15)
   for(let j=0;j<14;j++){
     const v=lerp(a,b,r())
     nick(add(v,[0,0,-6*r()]),lerp(v,apex,.39+r()*.62),r()*1.46+.2,j%4?C:.43)
   }
 }
 if(straight){
   beam([0,-14,271],[0,-14,303],2.05)
   beam([-11,-14,290],[11,-14,290],1.86)
 }else{
   beam([-8,-14,271],[-10,-14,300],1.91)
   beam([-20,-14,289],[1,-14,289],1.66)
 }
 // Climbing blackthorn breaks the architectural outline into the woodland.
 for(const d of [-1,1]){
   for(let j=0;j<9;j++){
     const x=d*(28+j*6.7+r()*3),y=6+r()*10
     shore(m,x,y,.46+r()*.73)
     briar(m,[x,y,0],9+r()**2*37,d,2)
   }
   for(let i=0;i<4;i++){
     const x=d*(24+r()*48),y=18
     briar(m,[x,y,0],19+r()*32,d,3,1.19)
   }
 }
 // Shallow nave and an exposed, taller shaft above the crossing.
 const geometry=m.finish()
 for(let i=0;i<geometry.length;i+=7){
   const depth=geometry[i+1]
   if(depth<0)geometry[i+1]*=.52
   if(geometry[i+2]>185)geometry[i+2]+=Math.min(16,(geometry[i+2]-185)*.4)
 }
 return geometry
}
function ironwork(){
 const m=chisel(4903),{pole,tube,globe,nick,r}=m
 // Hook, pierced cap, chimney, spun foot and bent guard wires.
 const arc=[]
 for(let i=0;i<=12;i++)arc.push([4*cos(PI*i/12),0,-6.1+6*sin(i*PI/12)])
 tube(arc,arc.map(()=>.46),.28,5)
 tube([[0,0,-5],[0,0,-6],[0,0,-8],[0,0,-10],[0,0,-11]],[1.8,3.3,3.1,7.2,6.1],.14,11)
 tube([[0,0,-20.6],[0,0,-22],[0,0,-24],[0,0,-25]],[5.6,6.8,6.45,5.1],.135,12)
 for(let j=0;j<8;j++){
   const a=j*PI/4,rad=(l,z)=>[cos(a)*l,sin(a)*l,z]
   pole(rad(4,-10),rad(3,-7),.3,.21,.63)
   pole(rad(6,-11),rad(5,-21),.52,.38,.058)
   pole(rad(5,-8.7),rad(5.4,-9.4),.36,.2,.69)
   pole(rad(1.9,-5.4),rad(2.1,-6.8),.36,.22,.017)
   if(j%2===0)tube([rad(4,-8),rad(7.3,-11.5),rad(6.5,-18),rad(5,-23)],[.81,.83,.51,.66],.13,5)
 }
 return m.finish()
}
function glass(burning){
 const m=chisel(793)
 m.tube([[0,0,-10.5],[0,0,-15],[0,0,-19],[0,0,-21]],[3.8,4.6,4.61,3.61],burning?-.95:.37,11,.043)
 for(let i=0;i<5;i++){
   const a=i*1.256
   m.nick([cos(a)*4.7,sin(a)*4.7,-13],[cos(a+.03)*4.95,sin(a+.03)*4.95,-19],.56,-.88)
 }
 return m.finish()
}
function gallows(index){
 const m=chisel(3387+index*661),{r,tube,pole,nick,globe}=m
 const trunk=[[0,0,0],[-3,-2,23],[0,0,41],[-7,2,72],[-4,2,91],[-10,-1,117],[-8,3,135]]
 const radii=[12,8.3,6.8,5.9,6.2,3.8,.15]
 tube(trunk,radii,.17,10,.19)
 for(let i=0;i<6;i++){
   for(let j=0;j<23;j++){
     const a=r()*tau,v=[cos(a),sin(a),0],p=add(trunk[i],mul(v,radii[i]))
     nick(p,add(trunk[i+1],mul(v,radii[i+1]+r()*2)),.64+r()*.54,j%3?.022:.51)
   }
   const tip=[(r()-.5)*57,(r()-.5)*43,0]
   tube([trunk[1],mul(tip,.52),tip],[4,3,.06],.12)
 }
 for(let j=0;j<10;j++){
   const p=trunk[2+(j%4)]
   briar(m,p,j%2?24+r()*22:12+r()*19,j%3?-1:1,3,1+r()*1.81)
 }
 tube([[-6,0,72],[3,-2,92],[21,0,106],[27,1,121],[38,3,129]],[4,4.5,3.4,1.26,.14],.14,8)
 tube([[-17,1,104],[5,1,103],[28,0,106],[34,0,103]],[2.31,3.7,2.66,.21],.19,7)
 for(let j=0;j<9;j++){
   const h=j*1.35+93
   tube([[-12,-1,h],[-10,6,h+.4],[-3,9,h-3],[2,6,h-1],[2,-2,h+3]],[.8,1,.86,.65,.83],j%3?.11:.37,5)
 }
 for(let i=0;i<4;i++){
   const z=106-i*3.2
   const a=i%2?[1,0,0]:[.47,.91,0],chain=[]
   for(let j=0;j<=9;j++)chain.push(add([22,0,z],add(mul(a,1.32*sin(j*tau/9)),[0,0,2.13*cos(j*tau/9)])))
   tube(chain,chain.map(()=>.51),.168,5)
 }
 for(let j=0;j<4;j++)shore(m,6*j-11,r()*8-3,.53+.48*r())
 return m.finish()
}
function belfry(){
 const m=chisel(817)
 m.tube([[0,0,-4],[0,0,-9],[0,0,-18],[0,0,-22],[0,0,-23]],[2,6,7,10,11],.27,13,.06)
 m.pole([0,0,0],[0,0,-27],1,.8,.26)
 m.globe([0,0,-27],[1.9,1.9,2],.32)
 return m.finish()
}
const pale=[[0,'#fffdeeeb'],[.24,'#fcf7e882'],[.59,'#efe9dc25'],[1,'#f0edd900']]
export function sanctuary(){
 let chapel=ruin(),bronze=belfry(),front
 const marks=[],posts=[],cage=ironwork(),on=glass(true),off=glass(false),fixed=frame(PI*.5+.414)
 function lantern(emit,at,axes,depth,burning,t,material=1,flame=1){
   emit(cage,at,axes,depth,material)
   emit(burning?on:off,at,axes,depth,material,burning?flame*(1+.065*sin(t*13)+.04*sin(t*35)):1)
 }
 return {
   mark(c,x,y,lit){
     // Small silver impressions struck from the same cage as the post.
     const i=lit?1:0
     if(!marks[i]){
       const d=paper(38,40,3)
       const at=[19,8.5,0],axes=frame(1.42,.04,.08,1.02)
       lantern((...args)=>software(d,...args),at,axes,0,lit,0)
       d.globalCompositeOperation='source-atop'
       d.fillStyle=lit?'#fff9e345':'#dbdbe460'
       d.fillRect(0,0,38,40)
       marks[i]=d.canvas
     }
     if(lit)mist(c,x,y+4,22,pale)
     c.drawImage(marks[i],x-19,y-20,38,40)
     if(lit)mist(c,x,y+4,9,pale)
   },
   // A level front elevation for the last page. Keep a little roof depth
   // and project the bell with the same view as its window.
   east(emit,x,y,t){
     const at=[x,y,0],axes=[[1.04,0,0],[0,.29,0],[0,0,1.06]]
     emit(front??=ruin(true),at,axes,y,1,1.11)
     const bell=frame(PI/2,0,.12*sin(t*1.75))
     emit(bronze,add(at,orient(axes,[0,20,172])),bell.map(v=>orient(axes,v)),y,1,1.54)
   },
   chapel(emit,x,y,t){
     const at=[x,y,0]
     emit(chapel,at,fixed,y,1,1.14)
     emit(bronze,add(at,orient(fixed,[0,20,172])),frame(1.98,0,.125*sin(t*1.75)),y,1,1.67)
   },
   post(emit,x,y,t,i,lit){
     emit(posts[i]??=gallows(i),[x,y,0],frame(1.47),y)
     lantern(emit,[x+22,y-2,94],frame(1.4+.19*sin(t*1.33),.05,.073*sin(t*2.26),1.51),y,lit,t)
   },
   hand(emit,l,p,t){
     const at=[l.hand,l.up+33*.91,33]
     lantern(emit,at,frame(PI*.5+.24*sin(2*t),.05,-l.angle,1.05),p.y+.08,true,t,3,l.intensity??1)
   },
   glow(c,x,y,t,i,flare,age){
     if(i===3){
       mist(c,x-8,y-12,66+sin(t*5)*2,pale)
       mist(c,x-8,y+17,39,pale)
     }else{
       mist(c,x+22,y-65,38+flare*65+2*sin(t*6),pale)
     }
     for(let j=0;j<23;j++){
       const u=(j*.174+t*.34)%1,X=x+(i===3?-7:22)+sin(j*81+u*2)*u*24
       const Y=y-(i===3?1:63)-u*(48+j)
       stroke(c,'#fffdeeaa',X,Y,X-1,Y+(1-u)*4,.89*(1-u),.07)
     }
   }
 }
}
