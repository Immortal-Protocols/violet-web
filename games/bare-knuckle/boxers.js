import {line,fill,oval,path,clamp,mix,cos,sin,PI,hypot,ease,abs,max,rand} from './common.js'
import {floorY} from './church.js'
export const roster=[
 {name:'THE KID',desc:'DOUBLE TAP',id:0,size:1,pace:263,wind:.89,power:.92,life:100},
 {name:'ROOK',desc:'RISING HOOK',id:1,size:.94,pace:295,wind:1,power:1.03,life:96},
]
export function boxer(id,index){
 const def=roster[id],x=index?627:333,side=index?-1:1
 return {...def,x,y:floorY,vx:0,vy:0,side,index,hp:def.life,cycle:0,lift:[0,0],parry:0,held:false,lock:0,move:0,route:0,queue:[],block:0,guard:1,run:0,stun:0,stagger:0,hurt:0,bone:0,hand:0,chain:0,combo:0,crack:0,spring:0,impact:0,ko:0,action:null,hatLift:0,hatSpeed:0,read:0,bruise:0,surge:0,rag:null,buffer:'',bufferTime:0,next:.29,feet:[x-26*side,x+27*side]}
}
// wind-up, recovery end, reach, damage, horizontal and vertical launch
const moves={
 jab:[.106,.308,108,8,98,33], cross:[.122,.342,119,10,133,54],
 hook:[.175,.47,126,16,386,184], upper:[.171,.513,113,16,216,488],
 push:[.184,.48,139,13,339,119], sweep:[.21,.56,147,12,231,135],
 heel:[.232,.573,150,18,477,258], dive:[.134,.421,143,16,385,193],
 rush:[.109,.49,134,8,206,123], wheel:[.203,.598,161,22,617,292],
 body:[.118,.305,124,9,75,32], check:[.129,.319,129,10,93,57], hammer:[.213,.56,139,20,512,220],
 scythe:[.18,.565,143,21,317,574], pendulum:[.18,.55,156,22,619,205],
 spike:[.117,.49,147,10,326,-414]
}
export function action(b,type,dir=0){
 if(b.action||b.stun>0||b.ko)return
 const count=b.chain>0?b.combo:0, air=b.y<floorY-5||b.vy< -196
 let move=type
 // Directions are relative to the opponent at the instant the strike is queued.
 if(type==='punch'){
   if(air){
     move=dir===1?'dive':dir===-1?'wheel':dir===2?'upper':'hammer'
   }else if(!count){
     b.route=dir
     move=dir===2?'upper':dir===1?'body':dir===-1?'check':'jab'
   }else if(count===1){
     const prior=b.route
     b.route=dir
     move=dir===2?'upper':prior===1&&dir===-1?'wheel':prior===-1&&dir===1?'rush':
       prior===-1&&!dir?'sweep':dir===1?'body':dir===-1?'check':'cross'
   }else if(dir===2)move='scythe'
   else if(b.route*dir<0)move=dir>0?'pendulum':'scythe'
   else move=dir>0?'hammer':dir<0?'hook':b.id?'upper':'rush'
 }
 if(type==='kick')move=air?'dive':count>=2&&b.id===1?'wheel':count?'heel':'push'
 if(air&&move==='sweep')move='dive'
 const kick=['sweep','push','heel','wheel','dive'].includes(move)
 const r=b.wind*(kick&&b.id===1?.84:1)
 const [wind,length,reach,damage,force,lift]=moves[move]
 b.hand=1-b.hand;b.buffer='';b.block=0
 b.action={move,air,kick,heavy:!['jab','cross','body','check'].includes(move),hook:['hook','check','pendulum'].includes(move),special:['wheel','scythe','pendulum'].includes(move),route:b.route,count,wind:wind*r,length:length*r,reach:reach*b.size,damage,force,lift,t:0,struck:false,catch:0}
}
export function pose(b,time){
 const {id,x,y,side,cycle,run,size,hurt}=b
 const punch=b.action,kick=punch?.kick
 // The strike snaps to contact, holds, then steps out on twos.
 const raw=punch?.t||0
 const p=punch?.struck?Math.max(punch.wind+.026,Math.floor(raw*22)/22):Math.floor(raw*35)/35,wind=punch?.wind||.1,dur=punch?.length||1
 const move=punch?.move,upper=move==='upper'||move==='scythe',low=move==='sweep',wheel=move==='wheel',hammer=move==='hammer'||move==='spike'
 const prep=wind*.76,contact=wind+.026
 const pre=ease(p/prep)*(1-ease((p-prep)/(contact-prep)))
 const fast=ease((p-prep)/(contact-prep)),recovery=ease((p-contact-.047)/(dur-contact-.047))
 const second=move==='rush'?ease((p-contact-.044)/.086):0
 const drive=fast*(1-recovery)
 const lift=upper?drive*ease((p-wind+.01)/.096):0
 const curl=low?pre*.5+drive:0
 const turn=wheel?sin(clamp(p/(contact+.09))*PI*2):0
 const wobble=sin(time*(id?6.2:8)+b.index)*(id?2.4:3.2)
 const slip=sin(PI*(b.trip||0)/.45)
 const guard=b.block,jump=clamp((floorY-y)/41)
 const sw=sin(cycle*PI*2),st=b.stagger
 const shell=st*8+curl*24+pre*(upper?14:0)+drive*(move==='body'?10:0)-lift*9
 const yOff=(2.4-abs(sw)*5.3)*run-wobble*(1-run*.62)+pre*(kick?11:8)+shell+b.spring
 const vault=move==='spike'?sin(PI*clamp(p/dur))**.64*43:0
 const hip=[-4+4*run+sw*run*3+drive*(upper?4:8)-9*pre-st*9,-53+yOff+7*jump-vault]
 const room=clamp(((punch?.distance??151)-56)/72)
 const stretch=(upper?13:hammer?20:punch?.hook?30:24)*drive*room
 const lean=(id?13:7)+5*run-(move==='check'?43:16)*pre+guard*1.5+st*14-slip*24-b.impact*36+turn*14-drive*(upper?11:5)*(1-room)+sw*3*run
 const chest=[hip[0]+lean+(kick?-(low?26:move==='dive'?9:19)*drive:stretch-17*lift),hip[1]-40-3*drive-5*lift+shell*.39+6*pre+run*5]
 const neck=[chest[0]+3+drive*4-b.impact*10+turn*5, chest[1]-20+4*run-4*lift]
 const feet=[],knees=[]
 for(let i=0;i<2;i++){
   let s=i?1:-1,up=b.lift[i]*run
   let fx=(b.feet[i]-x)/size*side,fy=-(i?11:9)*up
   fx=mix(fx,s*27-8,jump);fy-=jump*(i?14:24)
   if(vault){fx-=vault*(i?.2:.7);fy-=vault*(i?1.16:.72)}
   fx+=slip*(i?31:15);fy-=slip*(i?17:46)
   if(!i){fx-=pre*8+(kick?0:drive*6)}
   // Solve the two leg segments from the planted boot back to the pelvis.
   const dx=fx-hip[0],dy=fy-hip[1],d=max(.1,hypot(dx,dy))
   const bend=Math.sqrt(max(9,31.7**2-.25*d*d))
   let mid=[hip[0]+dx*.5+dy/d*bend,hip[1]+dy*.5-dx/d*bend]
   if(kick&&i){
     const dive=move==='dive',heel=move==='heel'||wheel
     const high=dive?-32:low?-17:heel?-114:-80
     const pivot=pre+drive
     const load=low?[-19,-21]:wheel?[-32,-53]:dive?[19,-81]:[18,-52]
     const chamber=low?[27,-39]:heel?[48,-84]:[47,-73]
     const arc=(heel?23:low?-6:11)*sin(PI*fast)
     // Raise the knee first, unfold around it, then tuck the boot back on recovery.
     let u=fast*(1-ease((p-contact-.046)/(.19*b.wind)))
     const end=punch.contactX??(punch.reach/size-12)
     fx=mix(mix(fx,load[0],pivot),end,u)
     fy=mix(mix(fy,load[1],pivot),punch.contactY??high,u)-arc
     const kneeX=(hip[0]+fx)*.49
     mid=[mix(mix(mid[0],chamber[0],pivot),kneeX+5,u),mix(mix(mid[1],chamber[1],pivot),(hip[1]+fy)*.5-6,u)-arc*.32]
     if(wheel)fx+=turn*6
   }
   knees.push(mid);feet.push([fx,fy])
 }
 const elbows=[],hands=[]
 for(let i=0;i<2;i++){
   const s=i?1:-1
   let hook=punch?.hook
   let h=[chest[0]+36+s*12-guard*6, chest[1]-(i?6:11)+wobble*1.54+sw*4*s*run]
   let j=[chest[0]+(i?28:2),chest[1]+(i?12:23)]
   if(id===1){h[1]+=i?4:-3;h[0]+=s*5}
   if(id===1){j[1]+=4;h[1]+=6;h[0]+=3}
   if(kick){
     h[0]-=drive*(i?17:65);h[1]+=drive*(i?-8:low?46:16)
     j[0]-=drive*(i?12:27);j[1]-=drive*(i?4:-2)
   }
   else if(punch&&(b.hand===i||move==='rush')){
     const active=move==='rush'?drive*(b.hand===i?1-second:second*1.36):drive
     const u=clamp(active)
     const yy=move==='spike'?-165:move==='body'?-68:(upper?-96-49*lift:hammer?-94:hook?-122:-102+5*i)
     const tuck=pre*(upper?35:hammer?-52:hook?-27:6)
     h[0]=mix(h[0]-pre*(upper?15:36),(punch.contactX??(punch.reach/size-6))-(upper?6*lift:0),u)
     h[1]=mix(h[1]+tuck,punch.contactY==null?yy:punch.contactY-(upper?34*lift:0),u)-(hammer?33*sin(fast*PI):hook?15*sin(fast*PI):0)
     j=[mix(j[0]-pre*27,mix(chest[0],h[0],.52),u),mix(j[1]+tuck*.74,mix(chest[1],h[1],.49)+(upper?21:3),u)]
   }
   h=[mix(h[0],chest[0]+24+i*7,guard),mix(h[1],chest[1]-23+i*13,guard)]
   j=[mix(j[0],chest[0]+16+i*6,guard),mix(j[1],chest[1]+10,guard)]
   h[0]-=b.impact*(49+i*23);h[1]-=b.impact*26*s
   elbows.push(j);hands.push(h)
 }
 const at=([u,v])=>[x+u*side*size,y+v*size]
 return [hip,chest,neck,knees[0],feet[0],knees[1],feet[1],elbows[0],hands[0],elbows[1],hands[1]].map(at)
}
const bonds=[[0,1],[1,2],[0,3],[3,4],[0,5],[5,6],[1,7],[7,8],[1,9],[9,10]]
export function collapse(b,t,dir){
 const pts=pose(b,t).map(([x,y],i)=>{
   const f=i<=2?1.23:i<=6?.32:.8
   return {x,y,oldX:x-dir*(2.2+rand(.24,1.4))*f,oldY:y+f*rand(1.3,3.3)}
 })
 const links=[...bonds,[0,2],[3,5],[2,7]].map(([a,d])=>[pts[a],pts[d],hypot(pts[a].x-pts[d].x,pts[a].y-pts[d].y)])
 b.rag={pts,links,prevDt:1/120};b.ko=.001
}
export function fall(b,dt){
 b.ko+=dt
 // Old positions encode a displacement per step. Scale it when entering or leaving slow motion.
 const ratio=dt/b.rag.prevDt,dx=ratio*Math.pow(.995,dt*120),dy=ratio*Math.pow(.994,dt*120)
 b.rag.prevDt=dt
 for(const q of b.rag.pts){
   let vx=(q.x-q.oldX)*dx,vy=(q.y-q.oldY)*dy
   q.oldX=q.x;q.oldY=q.y
   q.x+=vx;q.y+=vy+dt*dt*1608
 }
 for(let step=0;step<6;step++){
   for(let [q,p,d] of b.rag.links){
     let dx=q.x-p.x,dy=q.y-p.y
     let k=(1-d/max(.1,hypot(dx,dy)))*.5
     q.x-=dx*k;q.y-=dy*k;p.x+=dx*k;p.y+=dy*k
   }
   for(let [i,q] of b.rag.pts.entries()){
     let limit=floorY-(i===2?16:2)
     if(q.y>limit){
       q.oldY=limit+(q.y-q.oldY)*.28;q.y=limit;q.oldX=mix(q.oldX,q.x,.41)
     }
     if(q.x<32||q.x>928){
       const edge=clamp(q.x,32,928)
       q.oldX=edge+(q.x-q.oldX)*.29;q.x=edge
     }
   }
 }
 b.x=b.rag.pts[0].x
}
// Cels
import {dark,snow,ice,punch,gold,ink,diamond} from './tube.js'
function face(c,b,x,y,t,rim){
 const {id,side:s}=b,hit=b.hurt>0||b.ko,act=b.action,fast=act&&act.t>act.wind,brace=b.block>.46
 const pre=act&&!fast,wow=!hit&&!act&&!brace&&b.read>.52,blink=t%3.51<.081
 c.save();c.translate(x,y)
 c.rotate(s*(hit?-.42-b.impact*.4:brace?.23:fast?.2:pre?-.18:-.06))
 c.scale(s*b.size*(hit?1.11:1),b.size*(hit?.88:1))
 oval(c,dark,0,0,22,22);oval(c,snow,0,-1,18.8,18.7)
 if(hit){
   for(let X of [-4,10]){
     line(c,dark,3.3,X-3,-7,X+3,-1)
     line(c,dark,3.3,X+3,-7,X-3,-1)
   }
   oval(c,dark,5,9,7,5)
   ink(c,2,9,6,3,punch)
   if(b.hurt>.08)diamond(c,24,-5,8,gold)
 }else{
   if(wow||blink&&!act){for(let X of [-3,10])oval(c,dark,X,-1,3.1,wow?6:1.3)}
   else for(let X of [-4,10]){
     ink(c,X-2,-4,5,6,dark)
     line(c,dark,3.5,X-5,-7-(X<0?2:-2),X+4,-7+(X<0?2:-2))
   }
   if(wow)oval(c,dark,5,9,4,5)
   else if(fast){oval(c,dark,5,8,7,5);ink(c,0,4,9,3,snow)}
   else if(pre||brace)line(c,dark,3,-3,9,2,6,11,7)
   else line(c,dark,3,0,8,10,id?6:9)
 }
 c.translate(0,-b.hatLift/b.size)
 c.rotate(-b.hatLift*.009)
 const hat=id?dark:'#fff1bb'
 if(id){
   oval(c,dark,-3,-16,20,16)
   line(c,punch,4,-19,-16,15,-16)
   fill(c,punch,-17,-19,-27,-41,-21,-39,-14,-24)
 }else{
   path(c,'M-17 -13 L-14 -31 L-4 -29 L10 -33 L15 -29 L18 -13Z',hat,dark,4)
   ink(c,-16,-19,32,5,dark)
   diamond(c,3,-21,6,'#ef9834')
 }
 path(c,'M-30 -18 Q-2 -11 29 -19 Q27 -11 21 -10 Q-26 -4 -30 -18Z',hat,dark,3)
 if(id)line(c,rim,2.1,-26,-16,4,-13,25,-17)
 c.restore()
}
export function paintFighter(c,b,t){
 const a=b.action,k=b.id?punch:ice,hand=b.hand?10:8
 const q=b.ko?b.rag.pts.map(p=>[p.x,p.y]):pose(b,t)
 const phase=a?a.t-a.wind:-1
 if(a&&phase>-.055&&phase<.125&&!b.ko){
   const to=q[a.kick?6:hand],from=q[a.kick?0:1],d=b.side
   const curl=a.move==='upper'||a.move==='scythe'?54:a.move==='hammer'||a.move==='spike'?-53:a.hook?-34:11
   c.save();c.globalAlpha=clamp(1-phase*7)*.85
   for(let i=0;i<4;i++){
     let x=to[0]-d*i*7,y=to[1]+(i-2)*7
     c.fillStyle=i===0?snow:k;c.beginPath()
     c.moveTo(from[0]-d*15,from[1]+curl+i*4)
     c.quadraticCurveTo(x-d*47,y+curl+10,x,y+8)
     c.lineTo(x+d*4,y-4)
     c.quadraticCurveTo(x-d*35,y+curl-8,from[0]-d*15,from[1]+curl+i*4)
     c.fill()
   }
   c.restore()
 }
 const bones=b.bone>0
 function limb(i,j,k,w){
    const pts=[...q[i],...q[j],...q[k]]
    line(c,'#9d91cb',w+2,...pts)
    line(c,dark,w,...pts)
    if(bones)line(c,snow,w*.49,...pts)
 }
 const shoe=(i)=>{
   let [x,y]=q[i]
   oval(c,dark,x+4*b.side,y-2,12,5)
   line(c,k,2,x-6,y+1,x+11,y+1)
 }
 const fist=(i)=>{
   const active=i===hand&&a&&!a.kick&&phase>-.018&&phase<.19
   const [x,y]=q[i],s=b.side,r=active?16:11
   c.save();c.translate(x,y);c.scale(s,1)
   if(active)c.rotate(a.move==='upper'||a.move==='scythe'?-1.06:0)
   oval(c,dark,0,0,r+2,r+2)
   oval(c,k,0,-1,r-1,r-1)
   oval(c,dark,-5,4,r*.51,r*.36)
   ink(c,0,-r*.69,r*.6,3,snow)
   if(b.id)for(let j=-1;j<=1;j++)ink(c,r-4,j*6-1,5,4,gold)
   c.restore()
 }
 limb(1,7,8,6);fist(8)
 limb(0,3,4,7);shoe(4)
 limb(0,5,6,7);shoe(6)
 limb(0,1,2,9)
 if(bones){
   oval(c,dark,...q[2],24,24);oval(c,snow,...q[2],18,16)
   for(let j of [-1,1])oval(c,dark,q[2][0]+j*8,q[2][1],5)
   ink(c,q[2][0]-6,q[2][1]+10,14,9,snow)
   for(let j=1;j<=4;j++)oval(c,snow,mix(q[1][0],q[0][0],j*.14),mix(q[1][1],q[0][1],j*.14),14-j,2)
 }else face(c,b,...q[2],t,k)
 limb(1,9,10,7);fist(10)
 if(b.crack>0)for(let j=0;j<3;j++)diamond(c,q[2][0]+cos(t*10+j*2)*25,q[2][1]-45+sin(t*10+j*2)*6,6,gold)
}
