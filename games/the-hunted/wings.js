import {chisel,frame,mul,add,PI,sin,cos,software} from './sculpt.js'
import {mist,clamp} from './common.js'

// Keep the full arcing tips inside a 64-unit tile even when banked.
export const gap=8,mothRows=96
// A pale silk moth. Each pleat rises toward a vein and thins at the
// scalloped margin. The hind wings follow the forewings a beat late.
function leaf(front){
 const m=chisel(front?873:922),{r,quad,tri,nick,tube}=m
 const P=front?[[1,2],[4,6],[9,8],[13,8.5],[16.1,8.1],[15.3,6.5],[15,4],[13,2.8],[13,2],[11,.45],[9,.3],[8,-1.4],[6,-.92],[3,-2],[1,-1]]:
 [[1,1],[6,1],[9,0],[11,-2],[10,-4],[9,-4.8],[8.8,-7],[7,-8],[5.4,-7.7],[4,-9],[2,-7],[2,-4],[1,-2]]
 const pt=(i,k)=>{
   const [x,y]=P[i]
   return [x*k,y*k,sin(k*PI)*(i%2?1.35:2.24)+k*(1.4*cos(i*.47)+.14*r())]
 }
 for(let i=1;i<P.length;i++){
   const bands=[.04,.37,.64,.75,.86,.97,1]
   for(let j=1;j<bands.length;j++){
     const u=bands[j-1],v=bands[j],k=front?[.64,.99,.49,.94,.84,.32]:[.61,.81,.38,.84,.62,.32]
     quad(pt(i-1,u),pt(i-1,v),pt(i,v),pt(i,u),-k[j-1]*(.84+r()*.27))
   }
   if(i%2===0)tube([pt(i,.07),pt(i,.56),pt(i,.91)],[.17,.22,.055],.074,4)
   for(let j=0;j<4;j++){
     const p=pt(i,.9+r()*.1)
     nick(p,add(p,[r()*1.7,r()-.73,-r()*.64]),.22,-(.35+r()*.58))
   }
 }
 if(!front)tube([[6,-6,0],[6.5,-9,-1],[8,-12,-1],[7,-15,1],[6,-17,1]],[.96,.69,.45,.26,.02],-.88,5)
 return m.finish()
}
function silk(){
 const m=chisel(813)
 m.globe([0,0,0],[1.75,4.5,1.58],-.68,9,6)
 m.globe([0,2,.4],[1.75,1.64,1.74],-.97,9,6)
 for(let d of [-1,1]){
   m.tube([[d,2,1],[d*2.6,5,1],[d*5,6,2]],[.21,.46,.04],-.83,4)
   for(let j=0;j<14;j++)m.nick([d*.81,2-j*.4,1.14],[d*m.r()*2.7,1-j*.46,1.2],.32,j%3?-.97:.07)
 }
 return m.finish()
}
const fore=leaf(true),hind=leaf(false),body=silk(),zero=[0,0,0]
export function guideWings(emit,t,bank,at=zero){
 const beat=t*21.7+1.25*sin(t*3.8)
 const flight=frame(-PI*.5+bank+.11*sin(t*3.9),-.29+.1*sin(beat),.61*bank,.98)
 const [r,f,z]=flight
 for(let d of [-1,1])for(let j=0;j<2;j++){
   const q=.32+.83*sin(beat-.66*(1-j)+d*.07)-.19*cos(2*beat)
   const span=add(mul(r,d*cos(q)),mul(z,sin(q)))
   const normal=add(mul(r,-d*sin(q)),mul(z,cos(q)))
   const bent=add(f,mul(z,.22*cos(beat+j*.8)))
   emit(j?fore:hind,at,[span,bent,normal],0,4,.91+.13*cos(q*1.6))
 }
 emit(body,at,flight,0,4)
}
export function mothPrint(c,x,y,t,bank,atlas){
 c.save()
 c.translate(x,y)
 mist(c,.7,2,19,[[0,'#110f17a6'],[.44,'#0d0d162d'],[1,'#0d0d1600']])
 mist(c,0,0,20,[[0,'#fffbe244'],[.6,'#fffeed12'],[1,'#fff8e300']])
 if(atlas)c.drawImage(atlas,atlas.width/2-mothRows/2,atlas.height-mothRows-gap,mothRows,mothRows,-32,-32,64,64)
 else guideWings((...args)=>software(c,...args),t,bank)
 c.restore()
}
