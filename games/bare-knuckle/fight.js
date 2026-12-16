import {engine,W,fill,oval,mix,clamp,cos,sin,hypot,PI,min,max,sign,abs,exp,ease,rand,floor} from './common.js'
import {tube,banner,text,diamond,ink,gold,dark,snow,punch,ice} from './tube.js'
import {church,floorY} from './church.js'
import {boxer,action,pose,paintFighter,collapse,fall} from './boxers.js'

function fight(a){
 const {sound}=a,room=church(a),glass=tube(),c=glass.c
 let liftCam=0,jumpGrace=0,upHeld=false,after=''
 const buttons=[[862,373,54,'strike'],[733,396,48,'block']]
 let state='cover',chosen=0,foes,preview,age=0,clock=0,victor=0,wins=[0,0],round=1,freeze=0,shake=0,quake=0,cam=480,zoom=1,fx=[],hold=0,announce='',tip=0,finish=0
 let blockTap=0
 const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
 function select(i){
   chosen=(i+2)%2;preview=boxer(chosen,1)
   preview.x=695;preview.side=-1;preview.feet=[preview.x+26,preview.x-27];preview.y=floorY
   age=0;a.cue('click',.42,0,.89)
 }
 function home(){
   state='cover';room.reset();select(chosen);sound.wind(.044);a.fingers.clear()
 }
 select(0)
 function begin(first){
   if(first){wins=[0,0];round=1;room.reset()}
   const rival=1-chosen
   foes=[boxer(chosen,0),boxer(rival,1)]
   liftCam=jumpGrace=0;upHeld=false;after='';blockTap=0;clock=0;state='intro';age=0;freeze=shake=hold=quake=finish=0;cam=480;zoom=1;fx=[];tip=0;announce=''
   a.fingers.clear();a.fx('bell',1,0,1);a.cue('land',.25)
   sound.wind(.078)
 }
 function buffer(b,type){
    if(!b||b.ko)return
    if(b.index===0){
      const {dir,block,up}=control(0)
      if(block||b.stun>.15||b.queue.length>=2)return
      const rising=up||jumpGrace>0
      if(rising){upHeld=true;jumpGrace=0}
      b.queue.push({type,dir:rising?2:abs(dir)>.32?sign(b.side*dir):0,until:clock+.74})
    }else{b.bufferTime=.22;b.buffer=type}
 }
 function bursts(x,y,s,heavy,block,style=0){
    fx.push({x,y,s,t:0,heavy,block,style})
    a.fx(block?'ping':'coinHit',heavy?.96:.61,x/480-1,heavy?.88:1.08)
    for(let i=0;i<(block?5:heavy?19:8);i++){
      let q=rand(-1.3,.92),v=rand(70,442)
      room.chunk(x,y,cos(q)*v*s,sin(q)*v-120,rand(1,6),rand(.66,2), 'ink',block?ice:i%4?gold:snow)
    }
 }
 function smash(att,b,p){
   const {side:s}=att
   const rising=p.move==='upper'||p.move==='scythe'
   const gap=(b.x-att.x)*s
   const below=b.y-att.y
   if(gap>p.reach+7||gap<8||below< (p.slam||p.move==='spike'?-169:rising?-96:p.move==='sweep'?-21:-67)||below>(p.air?154:65)){
      if(p.heavy)room.wreck(att.x+s*p.reach,att.y-71,s,11)
      return
   }
   let blocked=b.block>.46&&b.guard>.08&&b.stun<=0
   const k=p.kick,heavy=p.heavy,dir=b.x/480-1
   const low=p.move==='sweep',upper=rising
   const pos=pose(b,clock)[low?5:p.move==='body'||k&&!['heel','wheel'].includes(p.move)?1:2]
   const [x,y]=[pos[0]-s*(low?0:8),pos[1]+(low?5:k?10:6)]
   // A contact locks the drawing to the actual face, ribs or planted shin.
   // Keep maximum reach for range checks and cap the extension on close hits.
   p.contactX=clamp((x-att.x)*s/att.size,46,p.reach/att.size)
   p.contactY=(y-att.y)/att.size
   if(b.index===0&&b.parry>0&&b.stun<=0&&!b.crack&&!b.action&&b.guard>.08){
     // The riposte is earned on the first few frames of block. Holding only guards.
     b.queue.length=0;b.parry=0;b.lock=.55;b.combo=0;b.chain=0;b.bufferTime=0;b.block=0
     att.action=null;att.chain=att.combo=att.block=att.bufferTime=0
     att.stun=.285;att.vx=0;att.stagger=.32;att.hatSpeed=71
     action(b,'upper')
     Object.assign(b.action,{wind:.087,length:.43,reach:max(gap+14,b.action.reach),counter:true,damage:19})
     freeze=.088;shake=2;bursts(x,y,s,true,true,b.id)
     announce='PERFECT BLOCK';tip=.36
     a.fx('snap',.78,dir,1.32);a.fx('bell',.28,dir,1.65)
     return
   }
   if(blocked){
     b.guard-=heavy?.41:.208;b.hatSpeed=max(b.hatSpeed,66);b.surge=0;att.combo=0;att.chain=0
     if(b.guard<=0){blocked=false;b.guard=0;b.crack=1.24;announce='GUARD BREAK';tip=.6}
   }
   if(blocked){
     b.vx=s*(heavy?241:134);att.vx=-s*89
     a.fx('snap',.31,dir,1.14);a.fx('hit',.37,dir,1.32)
     freeze=.063;shake=2.6;bursts(x,y,s,false,true);return
   }
   p.connected=true
   const dmg=p.damage*att.power
   b.hp=max(0,b.hp-dmg)
   const fin=b.hp<=0
   b.stun=fin?1:upper?.6:heavy?.41:.255
   b.shock=heavy?1.13:.76;b.shove=1;b.impact=.12;b.stagger=.18;b.trip=low?.45:0
   b.action=null;b.queue.length=0;b.hurt=.179;b.block=0;b.chain=b.combo=0
   b.vx=s*(fin?555:p.force);b.vy=-p.lift
   b.bone=fin?.168:heavy?.095:0
   b.hatSpeed=max(b.hatSpeed,upper?226:heavy?187:118)
   b.bruise=1-b.hp/b.life;b.surge=0;att.surge=.43
   att.combo=heavy?0:att.combo+1;att.chain=.78
   const call={upper:att.id?'RISING HOOK':'UPPERCUT',sweep:'LOW SWEEP',heel:'HIGH KICK',dive:'FLYING KICK',rush:'DOUBLE TAP',wheel:'SPIN KICK',hammer:'HAMMER FIST',body:'BODY BLOW',check:'SLIP HOOK',hook:'BACKHAND',scythe:'GALLOWS RISE',pendulum:'BELL RINGER',spike:'4  /  LAST RITES'}
   if(call[p.move]||att.combo===2||p.air){
     announce=p.air?({wheel:'SKY WHEEL',dive:'DROP KICK',hammer:'METEOR',upper:'SKY HOOK'}[p.move]||'AIR STRIKE'):p.counter?'COUNTER':(p.count===2?'3  /  ':'')+(call[p.move]||'ONE TWO');tip=p.special?.88:.55
   }
   if(p.special){a.fx('bell',.66,dir,.64);room.wreck(x+s*46,floorY,s,78)}
   freeze=fin?.37:p.special?.193:heavy?.149:.086;shake=fin?13:heavy?9:4;quake=heavy?1:.43
   bursts(x,y,s,heavy||fin,false,att.id)
   a.fx('hit',heavy?.96:.7,dir,heavy?.82:1.09)
   if(!fin&&b.hp<25&&b.hp+dmg>=25){announce='FINISH IT!';tip=.92;a.fx('ready',.63)}
   if(heavy||fin)room.wreck(b.x+s*29,b.y,s,62)
   else if(att.combo===2)room.wreck(b.x+s*16,b.y,s,27)
   if(fin){
     finish={x,y};b.hatSpeed=315
     victor=att.index;wins[victor]++
     after=p.counter?'REVERSAL':p.air?'SKY FALL':p.special?'LAST RITES':upper?'MOON SHOT':'KNOCKOUT!';state='ko';age=0;tip=0;a.fx('finish',1)
     collapse(b,clock,s)
     a.fx('bell',.68,dir,.71);a.fx('glass',.31,dir,.64)
   }
 }
 function control(dt){
   let dir=+a.key('KeyD','ArrowRight')-a.key('KeyA','ArrowLeft')
   let up=a.key("KeyW","ArrowUp")
   let block=a.key('KeyS','ArrowDown','KeyL')||blockTap>0
   blockTap=max(0,blockTap-dt)
   for(let f of a.fingers.values()){
     if(f.cmd==='stick'){dir=clamp((f.x-f.X)/34,-1,1);if(abs(dir)<.14)dir=0;if(f.y-f.Y>28&&abs(dir)<.6)block=true;if(f.y<f.Y-28)up=true}
     if(f.cmd==='block')block=true
   }
   return {dir,block,up}
 }
 function ai(b,h,dt){
   const d=abs(h.x-b.x),rel=sign(h.x-b.x),skill=round*.046
   const style=b.id,range=[94,104][style]
   b.next-=dt
   const alert=h.action&&h.action.t>.064&&d<151
   if(b.next<=0&&!b.action&&b.stun<=0){
     b.next=rand(.17,.33)
     b.intent='in'
     if(b.guard>.28&&d<150&&Math.random()<(alert?.49+skill:.115)){
       b.intent='guard';b.next=rand(.19,.38)
     }else if(d<range+15&&Math.random()<.83){
       const kick=d>112||Math.random()<[.12,.21][style]
       const option=Math.random()
       buffer(b,kick?(option<.18?'sweep':'kick'):option<.17?'upper':option<.24?'hook':'punch')
       b.next=b.buffer==='punch'?rand(.32,.51):rand(.59,.78)-skill
     }else if(d<85&&Math.random()<.54){b.intent='back';b.next=.24}
   }
   return {dir:b.intent==='back'?-rel*.71:b.intent==='guard'?0:rel*clamp((d-range+15)/57,0,.83),block:b.intent==='guard'}
 }
 function stepFighter(b,other,ctrl,dt){
   for(let k of ['hurt','bone','stun','crack','bufferTime','chain','surge'])b[k]=max(0,b[k]-dt)
   b.read=mix(b.read,other.action&&abs(b.x-other.x)<151?1:0,dt*14)
   b.hatSpeed-=dt*1190
   b.hatLift+=b.hatSpeed*dt
   if(b.hatLift<0){b.hatLift=0;b.hatSpeed=b.hatSpeed< -74?-b.hatSpeed*.21:0}
   if(b.ko){
     fall(b,dt)
     // A crumpled fighter can land braced on a knee or forearm.
     if(!b.fell&&b.ko>.24&&b.rag.pts.some((q,i)=>q.y>=floorY-(i===2?18:4))){
       a.fx('hit',.52,(b.x-480)/600,.67)
       b.fell=true
     }
     return
   }
   b.stagger=max(0,b.stagger-dt*2.8)
   b.trip=max(0,(b.trip||0)-dt)
   if(b.shove>0){
     b.shove=max(0,b.shove-dt*14)
     b.impact=mix(b.impact,b.shock,dt*42)
   }else {
     b.impact*=exp(-dt*13)
     if(b.stun>.05)b.stagger=mix(b.stagger,.44,dt*17)
   }
   if(b.chain<=0)b.combo=0
   let ground=b.y>=floorY-.01
   if(!b.index){
     if(ctrl.up&&!upHeld)jumpGrace=.106
     upHeld=!!ctrl.up
     if(ctrl.block||b.stun||!ground)jumpGrace=0
     if(jumpGrace>0&&(jumpGrace-=dt)<=0&&!b.action){
        b.vy=-626;b.vx=ctrl.dir*282;ground=false;b.block=0;b.spring=0
        a.fx('jump',.54,b.x/480-1,b.id?.87:1)
     }
     if(jumpGrace>0)b.spring=9*sin(jumpGrace*29)
   }
   b.parry=max(0,b.parry-dt);b.lock=max(0,b.lock-dt)
   if(ctrl.block&&!b.held&&!b.lock&&ground&&!b.action&&!b.stun&&!b.crack&&b.guard>.08){
      b.parry=.142;b.lock=.32
   }
   b.held=!!ctrl.block
   if(!ctrl.block)b.parry=0
   if(ctrl.block)b.queue.length=0
   while(b.queue.length&&b.queue[0].until<clock)b.queue.shift()
   if(!b.action&&!b.stun){
     if(abs(other.x-b.x)>2&&!other.ko)b.side=sign(other.x-b.x)
     let guard=ctrl.block&&!b.crack&&ground
     b.block=mix(b.block,guard?1:0,dt*33)
     if(guard)b.bufferTime=0
     else if(b.queue.length){
       const input=b.queue.shift()
       action(b,input.type,input.dir)
     }else if(b.bufferTime>0&&b.buffer)action(b,b.buffer)
   }
   if(b.block<.19&&!b.crack)b.guard=min(1,b.guard+dt*.31)
   if(!b.stun)b.vx=mix(b.vx,ctrl.dir*b.pace*(b.action?.28:1)*(1-b.block*.69),dt*(ground?19:7))
   else b.vx*=exp(-dt*(ground?6.4:3.5))
   if(b.action){
     const p=b.action
     if(!p.struck)p.distance=abs(other.x-b.x)/b.size
     p.t+=dt
     if(p.t>=p.wind*.75&&!p.catch){
       p.catch=1;b.vx+=b.side*(p.special?304:p.kick?200:137);a.fx('whoosh',p.heavy?.96:.69,b.x/701-.61,p.kick?.69:1.12)
     }
     if(p.t>=p.wind+.026&&!p.struck&&state==='play'){
       p.struck=true;smash(b,other,p)
     }
     if(p.move==='rush'&&p.t>p.wind+.142&&!p.follow&&state==='play'){
       p.follow=true
       smash(b,other,{...p,reach:p.reach+13,force:451,lift:213,damage:12})
     }
     // A launch opens a brief fourth beat. Catch the opponent on the
     // ascent, or let the step resolve and recover guard.
     if(p.connected&&(p.move==='upper'||p.move==='scythe')&&b.queue.length&&
        other.y<floorY-20&&!other.ko&&p.t>p.wind+.135&&p.t<p.wind+.278){
        const fin=b.queue.shift()
        b.action=null;action(b,fin.dir<0?'wheel':fin.dir>0?'pendulum':'spike')
        if(fin.dir){b.action.wind=.079;b.action.lift=fin.dir<0?216:59;b.action.air=true;b.action.slam=true}
        b.action.reach=max(b.action.reach,abs(other.x-b.x)+30)
        b.action.special=true
        b.vx=b.side*116
        return
     }
     // Only a connected light attack can chain early.
     if(p.connected&&!p.heavy&&(b.queue.length||b.bufferTime>0)&&p.t>p.wind+.093)b.action=null
     else if(p.t>=p.length){if(!p.connected)b.combo=0;b.action=null}
   }
   const before=b.x
   b.x+=b.vx*dt;b.vy+=1390*dt;b.y+=b.vy*dt
   if(b.x<57||b.x>903){
     if(b.stun&&abs(b.vx)>174){
        room.wreck(b.x,b.y,b.side,56);b.vx*=-.56;shake=6;a.fx('snap',.45)
     }
     b.x=clamp(b.x,57,903)
   }
   if(b.y>floorY){
     if(b.vy>189){
       a.cue('land',.44,b.x/480-1,.88);b.spring=9
       if(b.stun>.01)shake=max(shake,4)
     }
     b.y=floorY;b.vy=0
   }
   if(b.stun&&abs(b.vx)>180)room.wreck(b.x,b.y,b.side*-1,28)
   b.spring*=exp(-dt*15)
   // A boxer advances with the lead foot and retreats with the rear foot.
   // Pin each support foot in world space until its partner touches down.
   const speed=abs(b.vx),walk=ground&&!b.stun&&speed>13&&!b.action
   b.run=mix(b.run,walk?clamp(speed/175):0,dt*13)
   const forward=b.side*(sign(b.vx)||1)
   if(!walk){
     b.step=null
     for(let i=0;i<2;i++){
       const target=b.x+b.side*(i?1:-1)*23*b.size
       b.feet[i]=mix(b.feet[i],target,1-exp(-dt*(b.stun||!ground?42:16)))
       b.lift[i]*=exp(-dt*22)
     }
   }else{
     if(!b.step){
       const i=b.nextFoot??+(forward>0),stride=clamp(speed*.176,17,45)*b.size
       b.step={i,from:b.feet[i],u:0,stride}
     }
     const f=b.step,i=f.i
     f.u=min(1,f.u+max(abs(b.x-before),dt*88)/f.stride)
     const target=b.x+b.side*(i?1:-1)*23*b.size+sign(b.vx)*f.stride*(1.44-f.u)
     b.feet[i]=mix(f.from,target,ease(f.u))
     b.lift[i]=sin(PI*f.u);b.lift[1-i]=0
     b.cycle=(i?0:.5)+f.u*.5
     if(f.u>=1){b.nextFoot=1-i;b.step=null;a.cue('trot',.21,b.x/480-1)}
   }
 }
 function step(dt){
   if(state==='cover'){
     age+=dt;preview.hand=0
     if(!preview.action&&age>1.3){action(preview,['rush','upper'][chosen]);age=-1.63}
     if(preview.action&&(preview.action.t+=dt*.74)>preview.action.length)preview.action=null
     return
   }
   if(state==='done')return
   if(freeze>0){freeze-=dt;return}
   if(state==='ko'&&age<.29)dt*=.48
   clock+=dt;age+=dt;tip-=dt
   shake*=exp(-dt*13);quake*=exp(-dt*10)
   if(state==='intro'&&age>1.16){state='play';age=0}
   if(state==='ko'&&age>2.55){
     if(wins[victor]===2){state='done';a.cue(victor?'fail':'clear',.52)}
     else{round++;begin(false)}
     return
   }
   const empty={dir:0}
   const [h,cpu]=foes
   stepFighter(h,cpu,state==='play'?control(dt):empty,dt)
   stepFighter(cpu,h,state==='play'?ai(cpu,h,dt):empty,dt)
   const sep=cpu.x-h.x,gap=abs(sep)
   if(state!=='ko'&&gap<51&&abs(h.y-cpu.y)<60){
     const u=(51-gap)*(sign(sep)||1)
     h.x=clamp(h.x-u*.5,57,903);cpu.x=clamp(cpu.x+u*.5,57,903)
   }
   liftCam=mix(liftCam,clamp((floorY-min(h.y,cpu.y))*.57,0,82),dt*11)
   fx=fx.filter(e=>(e.t+=dt)<.26)
   room.update(dt)
   const mid=(h.x+cpu.x)*.5
   const z=1+.23*clamp(1-(gap-155)/265)-.13*liftCam/82
   cam=mix(cam,clamp(mid,480/z-65,960-480/z+65),dt*6)
   zoom=mix(zoom,z,dt*6)
 }

 function marquee(){
   room.draw(c,a.t)
   ink(c,-15,-5,1010,500,'#10062764')
   const t=a.t
   text(c,'*   HIGH MOON ARCADE   *',480,27,2,gold)
   banner(c,'BARE',480,78,10,t,1)
   banner(c,'KNUCKLE',480,161,11,t,2)
   for(let j=0;j<11;j++){
     const A=j*617, X=480+(j%2?-1:1)*(150+cos(A)*62+Math.abs(113*sin(A))),Y=66+80*sin(A+2)
     if((X<270||X>690)&&Y>30)diamond(c,X,Y,5+sin(t*5+j)*3)
   }
   for(let i=0;i<2;i++){
     const x=330+i*300,who=boxer(i,i),is=i===chosen
     const actor=is?preview:who
     c.save()
     c.translate(x,353);c.scale((i?1:-1)*.91,.91);c.translate(-actor.x,-actor.y)
     if(!is){actor.side=-1;actor.feet=[actor.x+26,actor.x-27]}
     oval(c,'#110a22be',actor.x,floorY,48,7)
     paintFighter(c,actor,t,true);c.restore()
     const col=i?punch:ice
     ink(c,x-80,354,160,25,dark)
     text(c,who.name,x,366,2,is?col:snow)
     if(is){
       const v=Math.round(sin(t*6)*3)
       text(c,'1P',x-95+v,289,3,gold)
       fill(c,gold,x-68+v,279,x-54+v,288,x-68+v,297)
       ink(c,x-78,379,156,3,col)
     }
   }
   text(c,'VS',480,306,4,gold)
   ink(c,328,405,304,41,dark);ink(c,333,401,294,38,'#b64639')
   ink(c,333,397,294,34,gold);ink(c,333,397,294,4,snow)
   text(c,mobile?'TAP TO FIGHT':'PRESS START',480,415,3,dark,false)
   text(c,mobile?'TAP A FIGHTER TO SELECT':'A D  PICK       ENTER  START',480,456,2,snow)
 }
 function meter(b){
   const i=b.index,x=i?537:52,v=i?punch:ice
   text(c,b.name,x,26,3,snow,true,-1)
   for(let j=0;j<2;j++)diamond(c,x+183+j*23,26,7,j<wins[i]?gold:'#785781')
   ink(c,x-4,40,378,27,dark)
   ink(c,x,44,370,18,'#542355')
   const n=Math.ceil(370*b.hp/b.life)
   ink(c,x+(i?370-n:0),44,n,18,b.hp<=24?gold:v)
   ink(c,x+(i?370-n:0),44,n,4,snow)
   for(let j=1;j<=9;j++)ink(c,x+37*j,54,2,8,'#220e425c')
   ink(c,x,66,370,4,dark);ink(c,x+(i?370*(1-b.guard):0),66,Math.round(370*b.guard),4,'#ebb66b')
 }
 function flash(e){
   const r=e.heavy?46:27,d=e.t*5
   if(d>=1)return
   const colour=e.block?ice:gold
   c.save();c.translate(e.x,e.y);c.globalAlpha=clamp(1.35-d*1.6)
   for(let i=0;i<11;i++){
     c.rotate(PI*2/11)
     const h=(i%2?1:.65)*r*(1+d)
     fill(c,i%2?colour:snow,3+d*30,-6,h,0,5+d*30,7)
   }
   if(d<.28)diamond(c,0,0,r*.79,snow)
   c.restore()
 }
 function arena(){
   const dt=clock,fin=state==='ko',[h,cpu]=foes
   c.save()
   const dx=a.reduced?0:shake*sin(dt*103),dy=a.reduced?0:shake*cos(dt*123)
   c.translate(480+dx,276+liftCam+dy)
   const finalBeat=fin&&!a.reduced?ease(1-age*2):0
   const z=zoom+.28*finalBeat
   c.scale(z,z);c.translate(-mix(cam,fin?finish.x:cam,.54*finalBeat),-276)
   room.draw(c,dt)
   if(fin&&age<.24){
      // A frozen contact cel, then a fan of light opening behind the fighters.
      c.save();c.globalAlpha=1-ease(age/.24)
      ink(c,-160,-200,1300,950,'#100627bf')
      c.translate(finish.x,finish.y)
      for(let j=0;j<27;j++){
        c.rotate(PI*2/27)
        const r=58+j%4*18+age*260
        const length=j%3===1?530:205
        fill(c,j%3?'#eeb5623e':'#ffdf864f',r,0,length,-(j%7)*4-3,length,12)
        if(j%2)fill(c,'#fff7c874',r*1.1,2,r*1.9,5,r*2.1,2)
      }
      c.restore()
   }
   for(let b of foes)oval(c,'#181330d8',b.x,floorY+3,47,6)
   for(let b of foes)paintFighter(c,b,dt)
   for(let e of fx)flash(e)
   room.front(c)
   c.restore()
   meter(h);meter(cpu)
   text(c,'RD '+round,480,48,3,gold)
   if(state==='intro')banner(c,age<.66?'ROUND '+round:'FIGHT!',480,178,9,dt,1)
   else if(fin){
      if(age<1.53)banner(c,after,480,127,8,dt,3)
      else text(c,foes[victor].name+' WINS',480,134,5,gold)
   }else if(tip>0)text(c,announce,480,114,3,gold)
   if(state==='done'){
     ink(c,0,0,960,480,'#0e0419cd')
     banner(c,victor?'GAME OVER':'VICTORY!',480,126,11,dt)
     text(c,foes[victor].name+'   '+wins[victor]+' - '+wins[1-victor],480,235,4)
     text(c,mobile?'TAP TO RETRY':'ENTER  REMATCH',480,327,3,gold)
     text(c,mobile?'SELECT FIGHTER':'C  SELECT FIGHTER',480,409,2)
   }else if(mobile){
     const stick=[...a.fingers.values()].find(f=>f.cmd==='stick')
     const x=stick?.X??111,y=stick?.Y??384
     c.save();c.globalAlpha=.83
     for(let [w,h] of [[138,46],[46,138]])ink(c,x-w/2,y-h/2,w,h,dark)
     for(const [u,v,k] of [[0,-43,'^'],[-45,0,'<'],[45,0,'>']])text(c,k,x+u,y+v,3)
     oval(c,ice,x+clamp((stick?.x??x)-x,-42,42),y+clamp((stick?.y??y)-y,-42,42),19)
     for(const [u,v,r,s] of buttons){
       oval(c,dark,u,v+5,r+5);oval(c,s==='block'?ice:punch,u,v,r);oval(c,dark,u,v,r-6);text(c,s.toUpperCase(),u,v,2)
     }
     c.restore()
   }else{
     ink(c,0,412,960,68,'#0c071cbd')
     text(c,'A D  MOVE    W  JUMP    S  GUARD    J  STRIKE',480,431,2,snow)
     text(c,'DIRECTION + J   /   P  COMBOS',480,456,2,gold)
   }
 }
 function draw(){
   c.setTransform(.5,0,0,.5,0,0)
   ink(c,0,0,960,480,dark)
   if(state==='cover')marquee()
   else arena()
   glass.draw(a.c)
 }
 function pauseGuide(){
   const o=a.c
   ink(o,15,12,930,456,'#130d29')
   text(o,'COMBO BOOK',480,46,4,gold)
   text(o,'TAP STRIKE WITH EACH DIRECTION',480,88,2)
   text(o,'F  TOWARD    B  AWAY    U  UP    J  NEUTRAL',480,117,2,ice)
   for(const [i,k] of ['F B    SPIN KICK','B F    DOUBLE TAP','J F F  HAMMER FIST','J B F  BELL RINGER','J F B  GALLOWS RISE','U J    LAST RITES'].entries()){
     text(o,k,90+(i%2)*422,158+Math.floor(i/2)*37,3,snow,true,-1)
   }
   text(o,'UP + STRIKE  UPPERCUT    /    TAP UP TO JUMP',480,275,2,ice)
   text(o,'BACK TO TITLE',480,313,3,punch)
   text(o,mobile?'TAP TO RESUME':'P  RESUME',480,383,3,gold)
   text(o,'GUARD AT IMPACT TO COUNTER',480,426,2)
 }

 function down(f){
   const {x,y}=f
   if(state==='cover'){
     if(y>363&&abs(x-480)<234)begin(true)
     else if(y>178)select(x>480?1:0)
   }else if(state==='done'){
     if(y>375){home()}
     else if(y>294)begin(true)
   }else if(state==='play'||state==='intro'){
     if(x<480)f.cmd='stick'
     else {
       for(let [X,Y,r,label] of buttons)if(hypot(x-X,y-Y)<r+18){
          f.cmd=label
          if(label==='strike')buffer(foes[0],'punch')
          else blockTap=.142
          break
       }
     }
   }
 }
 function key(k){
   if(state==='cover'){
     if(k==='Enter'||k==='Space')begin(true)
     else if(['KeyD','ArrowRight','KeyA','ArrowLeft'].includes(k))select(chosen+(['KeyD','ArrowRight'].includes(k)?1:-1))
   }else if(state==='done'){
     if(k==='Enter'||k==='Space')begin(true)
     else if(k==='KeyC'||k==='Backspace'){home()}
   }else if(state==='play'||state==='intro'){
     if(k==='KeyW'||k==='ArrowUp'){jumpGrace=.106;upHeld=true}
     if(k==='KeyJ'||k==='Space')buffer(foes[0],'punch')
     if(k==='KeyS'||k==='ArrowDown'||k==='KeyL')blockTap=.142
   }
 }
 return {key,step,down,draw,home,pauseGuide,state:()=>state,active:()=>state==='play'||state==='intro'||state==='ko',debug:()=>({foes,room,state,round,wins,age,fx,freeze,liftCam,announce,chosen})}
}
engine(960,480,fight)
