import {bed} from './bed.js'
import {grove} from './grove.js'
import {engine,paper,clamp,sin,cos,abs,PI,exp,max,min,hypot,mix,ease,rand,sign,path,line,stroke,mist,oval,scratch,wash,K,W} from './common.js'
import {actors,prepare,painter} from './moon/figures.js'
import {forest,stump,vegetation,lane,end,posts,postX,ash,darkness} from './woods.js'
import {guide,blood} from './trail.js'
import {predator} from './stalker.js'
import {software} from './sculpt.js'
import {sanctuary} from './sanctuary.js'
import {passage} from './passage.js'
import {sentinel} from './coal.js'
import {bank,cast} from './graphite.js'
import {capture,reflect,lantern,wick} from './night.js'
import {loadLettering,write,ice} from './moon/lettering.js'
import {morning,action} from './morning.js'
const reload=.86

function hunter(x,y,kind,id){
 const b={x,y,id,kind,radius:[14,16,12,20][kind],scale:[1,1.14,.86,1.41][kind],hp:[4,5,3,9][kind],vx:0,vy:0,hit:0,alarm:0,attack:0,wait:1.2,age:0,dead:0}
 return b
}
function hunted(a){
 const {c,sound}=a
 const {api,fire}=actors(749),person=painter(),w=400,h=800
 const world=forest(api)
 let moth,ink,fallenLamp,elbowSide,fall
 const roads=passage(world),mesh=predator(api,roads),art=sanctuary()
 world.fog=paper(w,h)
 world.grove=grove(world,lane);world.bed=bed(lane)
 let p,mode,time,fiends,shots,flash,prints,lit,next,cam,shake,alarm,grab,fear,crows,phase,chapter,step,count,heartbeat
 const poster=sentinel()
 function reset(start){
   p={radius:9,x:0,y:0,vx:0,vy:0,hp:1,angle:.38,side:1,pend:0,spin:0,load:0,cool:.4,ammo:6,travel:0}
   time=lit=shake=flash=alarm=fear=crows=phase=step=count=heartbeat=0
   chapter='THE CORN';next=5.5;grab=null
   api.clear_pack();ink=blood();moth=guide();elbowSide=1;fallenLamp=null;fall=null
   fiends=[];shots=[];prints=[];cam={x:0,y:-52}
   api.ride(0,0,.38,.01,0,0,false,false,0)
   mode=start?'play':'cover'
   a.fingers.clear()
   if(start){a.fx('bell',.76,0,.75);a.fx('lament',.34,-.8,.68)}
 }
 reset(false)
 function canSee(b){
   return roads.clear(p.x,p.y,b.x,b.y,-.5)
 }
 function send(kind,boss=false){
   // Alternate approaches, with a warning from behind every third encounter.
   const side=p.x>203?-1:p.x< -203?1:count%2?1:-1
   let x=p.x+side*rand(78,221),y=p.y-rand(542,574)
   const behind=!boss&&count%3===2&&p.y< -122
   if(behind){y=min(303,p.y+460);x=p.x+side*rand(30,88)}
   if(y< -end-220){
     x=clamp(p.x+side*380,-565,565);y=max(-end-220,p.y-205)
   }
   // Enter from a clear edge, with a connected route back to the lane.
   let spot=null
   for(let k=0;k<28;k++){
     const X=clamp(x+Math.round(k/2)*(k%2?-1:1)*19,-548,548)
     if(!roads.clear(X,y,X,y,21))continue
     spot??=X
     if(roads.clear(X,y,lane(-y)[0],y,21)){spot=X;break}
   }
   const b=hunter(spot??lane(-y)[0],y,kind,++count)
   roads.slide(b,0,0,b.radius)
   b.heading=Math.atan2(p.y-b.y,p.x-b.x)
   b.behind=behind;b.maxHp=b.hp
   b.walk=0
   fiends.push(b)
   a.fx('creak',boss?.86:.47,side*.8,boss?.46:.62+.09*kind)
   if(behind)a.fx('creak',.9,side*.55,.65)
 }
 function shot(b){
   const aim=Math.atan2(b.y-p.y,b.x-p.x)
   let [X,Y]=fire(.46)
   const [hx,hy]=mesh.head(b),height=max(15,-hy)
   shots.push({x:p.x+X*1.09,y:p.y+Y*1.09,X:b.x+hx,Y:b.y-height,t:0})
   p.cool=.406;p.ammo--;p.spin+=p.side*2.8;shake=3.7;flash=1
   a.cue('fire0',.92,0,.91)
   const exposed=b.attack>0&&b.attack<.49
   if(exposed){
     b.attack=0;b.wait=.73;b.stun=.17
     a.fx('snap',.33,(b.x-p.x)/200,1.24)
   }
   b.hit=1;b.scar=(b.scar||0)+1;b.hp=max(0,b.hp-(exposed?2:1))
   b.dir=aim
   if(!b.hp){
     // Fold to the open side of the path, away from the traveller. Keep
     // the carapace and forelegs on the same side of a post as the feet.
     const side=abs(cos(aim))>.24?sign(cos(aim)):sign(sin(b.id*7))
     const clearance=f=>{
       for(let i=51;i>0;i-=6)if(roads.clear(b.x,b.y,b.x+f*i*b.scale,b.y,6))return i
       return 0
     }
     const left=clearance(-side),right=clearance(side)
     b.fallSide=(right<38&&left>right?-side:side)
     b.span=clamp(max(left,right)/51,.24,1)
   }
   const push=b.hp===0?148:exposed?128:[86,73,68,36][b.kind]
   b.vx+=cos(aim)*push;b.vy+=sin(aim)*push
   ink.burst(b.x+hx,b.y,height,aim,b.hp?1:1.36)
   a.cue('hit',.43,(b.x-p.x)/300,.97);a.cue('wet',.19,(b.x-p.x)/300)
   if(!b.hp){
     b.attack=0
     b.finish=exposed?0:(b.id%2?1:2);b.dead=.001;mesh.sync(b,a.dt);shake=6
     // A clean kill buys a stretch of quiet before the last stand of pines.
     if(b.kind===3)next=max(next,time+15)
     a.fx('shriek',.52,(b.x-p.x)/215,.51)
   }else if(b.alarm<=0){
     a.fx('breath',.55,(b.x-p.x)/215,.61)
     a.fx('shriek',.52,(b.x-p.x)/215,.84+b.kind*.073)
     b.alarm=1.06
   }
   if(!p.ammo){p.load=reload;a.cue('load0',.48)}
 }
 function lampPosition(x,y,t){
   if(fallenLamp)return fallenLamp
   const sway=sin(p.travel*.095)
   const sx=p.sx??0,sy=p.sy??-36
   const hand=x+sx-elbowSide*(18.3+sway*1.43),up=y+sy+1.36+sin(t*4)*.72+sway*1.19
   return {hand,up,x:hand-16.51*sin(p.pend),y:up+16.51*cos(p.pend),angle:p.pend}
 }
 function drive(dt){
   let dx=+a.key('KeyD','ArrowRight')-a.key('KeyA','ArrowLeft'),dy=+a.key('KeyS','ArrowDown')-a.key('KeyW','ArrowUp')
   const finger=a.fingers.values().next().value
   if(finger){
     dx=finger.x-finger.X;dy=finger.y-finger.Y
     const d=hypot(dx,dy)
     if(d>54){finger.X=finger.x-dx/d*54;finger.Y=finger.y-dy/d*54}
     if(d<6)dx=dy=0
   }
   const len=hypot(dx,dy),walking=len>.1
   const speed=walking?98*(finger?clamp((len-5)/31):1)/len:0
   const px=p.x,py=p.y,vx=p.vx
   p.vx=mix(p.vx,dx*speed,dt*13);p.vy=mix(p.vy,dy*speed,dt*13)
   if(!walking)p.vx=p.vy=0
   roads.slide(p,dt*p.vx,dt*p.vy,p.radius,fiends)
   let dd=hypot(p.x-px,p.y-py)
   p.travel+=dd
   if(p.travel>step+19){
     step+=19;a.cue('trot',.22,0,.96)
     prints.push({x:p.x+((step/19)%2?4:-4),y:p.y,t:time})
   }
   prints=prints.filter(o=>time-o.t<3)
   const moveDir=walking?Math.atan2(dy,dx):p.side>0?.44:PI-.44
   let d=152,target=null
   for(const b of fiends){
     const z=hypot(b.x-p.x,b.y-p.y)
     if(!b.dead&&z<d&&canSee(b)){target=b;d=z}
   }
   const dest=!walking&&target?Math.atan2(target.y-p.y,target.x-p.x):moveDir
   const turn=Math.atan2(sin(dest-p.angle),cos(dest-p.angle))
   p.angle+=clamp(turn,-dt*10,dt*10)
   if(abs(cos(p.angle))>.175)p.side=sign(cos(p.angle))
   elbowSide=mix(elbowSide,p.side,1-exp(-dt*18))
   p.cool-=dt
   if(p.load>0){
     p.load=max(0,p.load-dt)
     if(!p.load){p.ammo=6;a.cue('set0',.45)}
   }
   p.spin+=-(66*sin(p.pend)+p.spin*4.6)*dt+(p.vx-vx)*.021+sin(p.travel*.131)*dd*.048+fear*dt*34*sin(time*51)
   p.pend=clamp(p.pend+p.spin*dt,-1.15,1.15)
   api.ride(p.x,p.y,p.angle+sin(time*33)*(.01+.04*fear),dt,time,p.load/reload,0,walking&&dd>.035,0)
   if(walking||target!==p.target){p.focus=0;p.target=target}
   else p.focus+=dt
   if(target&&!walking&&p.focus>.105&&abs(turn)<.16&&p.ammo&&!p.load&&p.cool<=0)shot(target)
 }
 function hunt(dt){
   const boss=lit===3&&!crows
   if(boss){send(3,true);crows=1;next=time+16}
   if(time>next&&!fiends.some(b=>b.kind===3&&!b.dead)&&fiends.filter(b=>!b.dead).length<(lit>=2?2:1)){
     send([0,2,1,2,0,1][count%6])
     next=time+rand(13.7,17.6)-lit*.37
   }
   let close=410,drain=0
   for(const b of fiends){
     b.age+=dt;b.hit=max(0,b.hit-dt*3.7);b.alarm-=dt;b.wait-=dt
     if(b.dead){
       b.dead+=dt
       if(b.dead<.66){
         roads.slide(b,dt*b.vx,dt*b.vy,b.radius)
         const drag=exp(-dt*(b.crash?.landed?13:4.8));b.vx*=drag;b.vy*=drag
       }
       mesh.sync(b,dt)
       if(b.crash?.landed&&!b.landed){
         const pan=clamp((b.x-p.x)/202,-1,1)
         a.cue('land',.54,pan,.78+b.kind*.04);a.fx('snap',.24,pan,.69)
         ink.pool(b.pose.center[0],b.pose.center[1],b.dir)
         shake=1.6;b.landed=true
       }
       continue
     }
     const dx=p.x-b.x,dy=p.y-b.y,d=max(.001,hypot(dx,dy)),pan=clamp(-dx/154,-1,1)
     close=min(close,d)
     if(!b.warned&&d<242){b.warned=true;a.fx('lament',.59,pan,[.79,1.11,1.25,.64][b.kind])}
     // Only the live head can catch the traveller. A leg brushing the lane
     // is harmless. Check the jaw's reach even between committed lunges.
     const diving=b.attack>=.50&&b.attack<.82
     const reach=diving?24*b.scale+13:b.radius+p.radius+5
     if(d<reach&&canSee(b)&&(!diving||dx*b.nx+dy*b.ny>0)){
       mode='caught';phase=0;grab=b;p.hp=0
       fallenLamp=lampPosition(p.x,p.y,time)
       fallenLamp.vx=-elbowSide*37;fallenLamp.vy=-52;fallenLamp.floor=p.y+8
       b.vx=b.vy=p.vx=p.vy=0
       b.attack=0;mesh.sync(b,dt)
       fall=capture(p,b);shake=5
       a.cue('damage',.68);a.cue('chitter',.93,pan,.78);a.fx('breath',.7,pan,1.1)
       return
     }
     const goal=roads.steer(b,p),gx=goal.x-b.x,gy=goal.y-b.y,len=hypot(gx,gy)||1
     let ax=gx/len,ay=gy/len
     const inLight=posts.some((u,i)=>i<lit&&hypot(b.x-postX(i)-21,b.y+u)<112)
     b.stoop=mix(b.stoop||0,ease((146-d)/85),1-exp(-dt*9))
     if(!b.stun&&b.wait<=0&&d<[96,101,88,131][b.kind]&&!b.attack&&canSee(b)&&roads.clear(b.x,b.y,p.x,p.y,Math.min(8,b.radius))){
       b.attack=.001;b.nx=dx/d;b.ny=dy/d
       a.fx('rasp',.94,pan,.73+.08*b.kind)
       a.fx('shriek',.49,pan,.56)
     }
     let speed=[59,64,79,70][b.kind]*(1+.2*(1-b.hp/b.maxHp))*(d>189?1.89:1)*(b.age<.48?.5:1)
     if(b.behind&&d>95)speed=max(speed,138)
     if(inLight)speed*=.68
     b.stun=max(0,(b.stun||0)-dt)
     if(b.stun)speed=0
     if(!b.attack&&!b.stun&&goal===p&&b.kind===2&&d>106&&d<243){
       // The stooped one cuts across open ground and straightens to rush.
       const angle=.72*sin(b.age*5.4)*ease((d-106)/46)
       const u=ax*cos(angle)-ay*sin(angle),v=ay*cos(angle)+ax*sin(angle)
       if(roads.clear(b.x,b.y,b.x+u*39,b.y+v*39,b.radius)){ax=u;ay=v}
     }
     if((b.kind===1||b.kind===3)&&d<202&&canSee(b)){
       // The lantern gutters as the larger hunters close in.
       drain=max(drain,ease((202-d)/74)*((b.attack>0&&b.attack<.8)?.36:.17)*(1-b.hit)*(b.stun?0:1))
     }
     if(b.attack){
       b.attack+=dt*(b.kind===3&&b.attack<.5?.82:1)
       ax=b.nx;ay=b.ny
       if(b.attack<.5)speed=0
       else if(b.attack<.8){
         speed=399*b.scale*sin(PI*(b.attack-.5)/.3)
       }else{speed=6;if(b.attack>1.24){b.attack=0;b.wait=b.kind===3?1.79:.87}}
     }
     if(b.hit>.45&&b.attack<=.5)speed*=.66
     b.vx=mix(b.vx,ax*speed,dt*13);b.vy=mix(b.vy,ay*speed,dt*13)
     if(!b.attack){
       for(const q of fiends)if(!q.dead&&q!==b){
         const u=max(.1,hypot(b.x-q.x,b.y-q.y)),v=max(0,81-u)*.88
         b.vx+=dt*9*v*(b.x-q.x)/u;b.vy+=dt*9*v*(b.y-q.y)/u
       }
     }
     const X=b.x,Y=b.y
     const blocked=roads.slide(b,b.vx*dt,b.vy*dt,b.radius,[p,...fiends])
     if(blocked&&b.attack>.5&&b.attack<.8){
       b.attack=.81;b.wait=.84;b.stun=.35;a.cue('land',.31,pan)
     }
     const dist=hypot(b.x-X,b.y-Y)
     // Turn to follow a detour, but commit to the telegraphed charge.
     const committed=b.attack>0&&b.attack<.8
     const facing=committed?Math.atan2(b.ny,b.nx):Math.atan2(ay,ax)
     b.heading+=clamp(Math.atan2(sin(facing-b.heading),cos(facing-b.heading)),-dt*10,dt*10)
     mesh.sync(b,dt,0,dist)
     b.walk+=dist
     if(b.walk>17){
       b.walk-=17
       if(d<393)a.cue('skitter',.45*clamp(1-d/414),pan,.57+b.kind*.063+rand(-.04,.04))

     }
   }
   fiends=fiends.filter(b=>b.dead<19&&abs(b.y-p.y)<650)
   p.drain=mix(p.drain||0,drain,dt*7)
   fear=mix(fear,ease(1-close/260),dt*5)
   if(time>heartbeat&&fear>.15){a.fx('pulse',.15*fear,0,.61);a.fx('breath',.31*fear,0,.94);heartbeat=time+1.22-fear*.61}
 }
 function update(dt){
   const t=a.t
   if(mode==='cover'){
     api.ride(0,0,.4+.05*sin(t*4),dt,t,0,0,0,0)
     p.pend=.19*sin(t*2.4)
     return
   }
   if(mode==='lost'||mode==='dawn')return
   flash=max(0,flash-dt*5.4)
   time+=dt;phase+=dt
   shake*=exp(-dt*10);alarm=max(0,alarm-dt)
   if(mode==='caught'){
     const lamp=fallenLamp
     lamp.vy+=dt*388
     lamp.hand+=dt*lamp.vx;lamp.up+=dt*lamp.vy
     lamp.angle=mix(lamp.angle,1.36*elbowSide,dt*7)
     if(lamp.up>lamp.floor){lamp.up=lamp.floor;lamp.vy*=-.22;lamp.vx*=.28}
     lamp.x=lamp.hand-16.51*sin(lamp.angle);lamp.y=lamp.up+16.51*cos(lamp.angle)
     const face=fall.turn(phase)
     grab.hit=max(0,grab.hit-dt*5)
     grab.heading=face
     mesh.sync(grab,dt,phase)
     fall.step(dt,phase,grab)
     const crossed=t=>phase>=t&&phase-dt<t
     if(crossed(.27)){a.fx('snap',.64,0,.77);a.cue('chitter',.5,0,.56)}
     if(crossed(.57)){a.cue('land',.5,0,1.5);a.cue('drop',.29,0,.72)}
     if(crossed(.79))a.fx('shriek',.47,0,.59)
     if(crossed(1.12)||crossed(1.52)){
       const [x,y,z]=grab.pose.bite
       ink.burst(x,y,z*.91,grab.heading,phase<1.3?.73:.47)
       a.cue('hit',.68,0,.62);a.fx('snap',.61,0,.58)
       a.cue('wet',.25,0,.52);shake=phase<1.3?5:3
       if(phase>1.3)a.cue('gulp',.47,0,.72)
     }
     if(crossed(1.88)){a.fx('bell',.81,0,.42);a.fx('breath',.63,0,.55)}
     if(phase>=2.9){mode='lost';a.cue('fail',.48)}
   }else{
     drive(dt)
     moth.step(p,lit,dt,time,fiends)
     const x=postX(lit),y=-posts[lit]
     const l=lampPosition(p.x,p.y,time)
     // The post has a foot, a hanging flame and a reach from either side.
     // Only the current post is live. The guide never gates activation.
     const within=hypot(p.x-x,p.y-y)<63 ||
       hypot(l.x-x-21,l.y-y+65)<53 || hypot(p.x-x-21,p.y-y+65)<49
     if(lit===3?hypot(p.x-x,p.y-y)<41:within){
       if(lit===3){mode='dawn';a.fx('bell',1);a.cue('clear',.33);return}
       lit++;p.ammo=6;p.load=0
       chapter=['THE CORN','THE HOLLOW','BLACK PINES','THE LAST MILE'][lit]
       a.fx('bell',.93,-.28,.84+lit*.085);alarm=2.4
     }
     hunt(dt)
   }
   cam.x=mix(cam.x,p.x,1-exp(-dt*6))
   cam.y=mix(cam.y,p.y-48+clamp(p.vy*.51,-48,65),1-exp(-dt*5))
   ink.step(dt)
   for(const q of shots)q.t+=dt
   if(shots.length&&shots[0].t>=.14)shots.shift()
   sound.night(.88,1,true,time);sound.wind(.24+.048*sin(time*.86)+.048*sin(time*.31)+.035*fear+.085*ease((-p.y-1600)/520))
 }
 function rider(x,y,t,scale=1){
   c.save();c.translate(x,y);c.scale(scale,scale)
   scratch(c,0,0,44,5,'#121115be')
   person(c,api,-1,0,0,0,1.09)
   const [u,v]=mesh.chest()
   p.sx=u;p.sy=v
   if(!fallenLamp){
     const l=lampPosition(0,0,t)
     const dx=l.hand-u,dy=l.up-v,d=hypot(dx,dy)
     const bend=Math.sqrt(max(0,13*13-d*d*.25))
     const jx=u+dx*.49-elbowSide*1.4,jy=v+dy*.46+bend
     line(c,K,1.65,u,v,jx,jy,l.hand,l.up)
     if(mode!=="play"){
       art.hand((...args)=>software(c,...args),l,p,t)
       const pulse=lantern(t,p,a.reduced)
       l.intensity=pulse.power;wick(c,l,a.reduced?0:t,pulse)
       mist(c,l.x,l.y,25*pulse.size,[[0,'#fffde197'],[1,'#fffbdf00']])
     }
   }
   c.restore()
 }
 function tableau(populate){
   const player={x:200,y:800,radius:0},light={x:152,y:455}
   if(!world.grove?.(c,0,0,0,player,light,[],[],populate,true)){
     populate((...args)=>software(c,...args))
   }
 }
 function backdrop(){
   const t=a.t
   c.fillStyle='#09090a';c.fillRect(0,0,w,h);c.drawImage(poster,0,0,w,570)
   c.globalAlpha=1
   tableau(emit=>mesh.paint(emit,mesh.study(a.reduced?0:t,1.97,0)))
   wash(c,0,484,400,107,[[0,'#09090a00'],[.67,'#09090aee'],[1,'#09090a']])
   rider(198,521,t,1.12)
   ash(c,t,400,590,.84)
   write(c,'HIGH MOON',200,44,16,ice,124,.21)
   write(c,'THE HUNTED',200,112,76,ice,343,.046)
   for(let s of [-1,1])stroke(c,'#eee9dc',200+s*65,44,200+s*110,44,.79,0)
   write(c,'LIGHT THREE LAMPS',200,587,21,ice,226,.108)
   write(c,'REACH THE CHURCH',200,614,21,ice,212,.108)
   action(c,'ENTER',687,a.over(200,687,238,60))
   write(c,'DRAG TO WALK   /   RELEASE TO FIRE',200,755,16,ice,309,.119)
 }
 function play(){
   const t=time,d=a.reduced?0:shake
   const zoom=grab&&!a.reduced?1+.92*ease(phase/.94)-.28*ease((phase-1.75)/.87):1
   const ox=200-cam.x+d*sin(t*276),oy=400-cam.y+d*cos(t*232)
   const focus=grab?ease(phase/.72):0
   const endFocus=ease((phase-1.59)/.94)
   const fx=grab?mix(200,ox+mix(fall.x,fallenLamp.x,endFocus),focus):200
   const fy=grab?mix(415,oy+mix(fall.y+2,fallenLamp.y-32,endFocus),focus):415
   c.save();c.translate(200,415);c.scale(zoom,zoom);c.translate(-fx,-fy)
   if(!fallenLamp){
     person.prepareRider(api)
     ;[p.sx,p.sy]=mesh.chest()
   }
   const light=lampPosition(p.x,p.y,t),lx=light.x+ox,ly=light.y+oy
   const pulse=lantern(t,p,a.reduced)
   const extinguish=grab?1-ease((phase-2.04)/.65):1
   const radius=(118*pulse.size-fear*5+flash*13-(p.drain||0)*48)*extinguish
   light.intensity=pulse.power*extinguish
   const layer=[],pools=[]
   c.save();c.translate(ox,oy)
   c.fillStyle='#d6d5d0';c.fillRect(-ox,-oy,w,h)
   for(let i=floor(-ox/384);i*384<w-ox;i++)for(let j=floor(-oy/384);j*384<h-oy;j++){
     c.globalAlpha=.57;c.drawImage(world.ground,i*384,j*384,384,384)
   }
   c.globalAlpha=.85
   for(let i=floor(-ox/424);i*424<w-ox;i++)for(let j=floor(-oy/521);j*521<h-oy;j++)c.drawImage(world.dust,i*424,j*521,424,521)
   c.globalAlpha=1
   if(!world.grove){
   for(let i=floor((cam.y-425)/53);i<(cam.y+450)/53;i++){
     const y=i*53+sin(i*3)*13,[x,width]=lane(-y)
     for(let side of [-1,1]){
       const u=x+side*(width-17+21*sin(i*71+side*31))
       if(u+ox>-43&&u+ox<441)bank(c,u,y,side,a.reduced?0:t,i*47+side)
     }
   }
   }
   world.bed(c,oy)
   ink.floor(c)
   for(let v of prints){
     c.globalAlpha=.39*clamp(1-(t-v.t)/3);oval(c,K,v.x,v.y,1.55,4.1,.3)
   }
   c.globalAlpha=1
   function objects(emit){
     for(const b of fiends)if(abs(b.y+oy-405)<(b.dead>1.2?499:637)&&abs(b.x+ox-200)<375)mesh.paint(emit,b)
     for(let i=0;i<4;i++){
       const y=-posts[i],x=postX(i)
       if(y+oy< -95||y+oy>1190)continue
       if(i===3)art.chapel(emit,x,y,t)
       else art.post(emit,x,y,t,i,i<lit)
     }
     art.hand(emit,light,p,t)
   }
   const atlas=world.grove?.(c,ox,oy,a.reduced?0:t,p,light,fiends,layer,emit=>{
     objects(emit)
     if(!grab)moth.paint(emit,t)
   })
   if(!atlas){
   objects((model,at,axes,depth)=>layer.push([depth,()=>software(c,model,at,axes)]))

   // Test the full wind-blown crown, not just the roots, against each light.
   // This runs when depth-sorted layers paint, after all sources have been gathered.
   function treeVisible(row){
     const x=row.x+ox,y=row.y+oy,s=row.s
     function nearPool(px,py,r){
       const dx=max(0,abs(px-x)-129*s),dy=max(0,y-py-(row.tree.h+38)*s,py-y-23*s)
       return dx*dx+dy*dy<(r+14)**2
     }
     return nearPool(lx,ly,radius*2.62)||pools.some(v=>nearPool(v.x,v.y,v.r))
   }
   for(let row of world.rows)if(row.y+oy> -32&&row.y+oy<h+(row.tree?(row.tree.h+38)*row.s:140)&&abs(row.x+ox-200)<(row.tree?210+159*row.s:313)){
     if(row.tree&&abs(row.x+ox-200)>136*row.s+203)continue
     layer.push([row.y,()=>{
       if(row.tree&&!treeVisible(row))return
       vegetation(c,row,a.reduced?0:t,p,false,cam,fiends)
     }])
     if(row.tree){
       cast(c,row.x,row.y,light.x,light.y,row.s)
     }
   }
   for(let g of world.logs)if(!g.tree&&abs(g.y+oy-400)<490)layer.push([g.y,()=>stump(c,g,cam,a.reduced?0:t)])
   }
   for(let i=0;i<posts.length;i++){
     const y=-posts[i],x=postX(i),j=y+oy
     if(j< -50||j>1080)continue
     const big=i===3
     if(!big)cast(c,x,y,light.x,light.y,1,true)
     const litHere=i<lit,age=litHere&&i===lit-1?2.4-alarm:10
     const flare=litHere?Math.exp(-age*2.8)*Math.sin(Math.min(PI/2,age*11)):0
     const r=big?302:litHere?138+flare*71:78
     pools.push({x:x+ox+(big?0:21),y:j-(big?106:65),r,i:litHere||big?.96:.19})
     if(litHere||big)layer.push([y+.02,()=>art.glow(c,x,y,t,i,flare,age)])
   }
   if(grab){
     layer.push([p.y,()=>fall.debris(c,phase)])
     layer.push([Math.max(p.y,grab.y)+1,()=>fall.rider(c,phase,grab)])
     pools.push({x:fall.x+ox,y:fall.y+oy-24,r:104*grab.scale,i:.58*ease(phase/.55)*(1-ease((phase-1.59)/.61))})
   }else layer.push([p.y,()=>rider(p.x,p.y,t)])
   layer.sort((a,b)=>a[0]-b[0])
   for(let q of layer)q[1]()
   for(const b of shots){
     c.globalAlpha=clamp(1-b.t/.14)
     stroke(c,W,b.x,b.y,b.X,b.Y,1.46,.35)
     pools.push({x:b.X+ox,y:b.Y+oy,r:74,i:.81*c.globalAlpha})
   }
   c.globalAlpha=1;wick(c,light,a.reduced?0:t,pulse)
   c.restore()
   darkness(c,world,lx,ly,max(1,radius),pools,t,pulse,extinguish)
   c.save();c.translate(ox,oy)
   for(const b of fiends)if(!b.dead&&b.pose&&(!grab||b===grab))reflect(c,b,p,t,roads,phase,!!grab)
   c.restore()
   // Preserve the first red impulse above the wash, then let the spray fall back into shadow.
   c.save();c.translate(ox,oy);ink.air(c,light,radius,fiends);c.restore()

   c.restore()
   if(mode==='caught'){
     c.globalAlpha=ease((phase-2.41)/.45)
     c.fillStyle='#09080b';c.fillRect(0,0,w,h);c.globalAlpha=1
     return
   }
   c.save();c.translate(ox,oy);moth.draw(c,t,atlas);c.restore()
   wash(c,0,0,w,108,[[0,'#08080bf3'],[1,'#08080b00']])
   for(let j=0;j<3;j++)art.mark(c,172+j*28,31,j<lit)
   for(let i=0;i<6;i++){
     let x=160+i*16
     const full=i<(p.load?6*(1-p.load/reload):p.ammo)
     c.save();c.translate(x,753);c.rotate(.13)
     path(c,'M-3 7 L-3 -6 Q0 -16 3 -6 L3 7Z',full?W:null,full?W:'#666369',1.25)
     line(c,K,.95,-3,-4,3,-4);line(c,full?W:'#666369',1.76,-4,10,4,10);c.restore()
   }
   if(time<5.4||alarm>0){
     c.globalAlpha=clamp((alarm>0?alarm:5.4-time)*1.4)
     write(c,time<5.4?'FOLLOW THE MOTH':lit===3?'FIND THE CHURCH':chapter,200,95,20,ice,206,.14)
     c.globalAlpha=1
   }
 }
 function draw(){
   if(mode==='cover')backdrop()
   else if(mode==='dawn'){
     morning(c,tableau,art,a.reduced?0:a.t)
   }else if(mode==='lost'){
     c.fillStyle='#09080b';c.fillRect(0,0,w,h)
     c.save();c.beginPath();c.rect(0,0,400,332);c.clip()
     mist(c,200,180,191,[[0,'#bbb9b5'],[.6,'#66656a'],[1,'#09080b00']])
     tableau(emit=>mesh.paint(emit,mesh.study(a.t,3.95)))
     wash(c,0,239,400,94,[[0,'#09080b00'],[1,'#09080b']]);c.restore()
     ash(c,a.t,w,h,.54)
     write(c,'TAKEN',200,392,84,ice,270,.06)
     write(c,lit+' / 3 LAMPS LIT',200,481,22,ice)
     action(c,'GO AGAIN',687,a.over(200,687,240,58))
     write(c,'TITLE',200,754,19,ice)
   }else play()
 }
 function down({x,y}){
    if(mode==='caught'||mode==='play')return
    if(mode==='dawn'){reset(x>=56||y>60);return}
    if(abs(y-687)<38&&abs(x-200)<147)reset(true)
    else if(y>728&&mode!=='cover')reset(false)
 }
 function pauseGuide(){
   write(c,'PAUSED',w/2,h*.34,63,ice,228)
   action(c,'RESUME',h*.51,a.over(200,408,238,60))
   write(c,'BACK TO TITLE',w/2,h*.65,18,ice)
 }
 return {draw,down,pauseGuide,home:()=>reset(false),state:()=>mode,active:()=>mode==='play',key(k){if(k==='Escape'&&mode==='dawn')reset(false);else if(k==='Space'||k==='Enter')down({x:200,y:687})},
   step:update,debug:()=>({p,cam,lit,fiends,time,mode,world,posts,lane,ink,guide:moth.at(),lamp:lampPosition(p.x,p.y,time),phase,grab,fall,roads,send})}
}
const floor=Math.floor
Promise.all([prepare(),loadLettering()]).then(()=>engine(400,800,hunted))
