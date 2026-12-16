// Grounded, fixed-step duel. Both knights use identical movement, collision,
// hit reactions and contact windows. The solo rival supplies controller inputs.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let U,X,fighters=[],world=0,matchTime=0,age=0,effects=[],shake=0,sceneryTime=0,impactTime=0,holdLength=0,contactType="",direction=1;
let mode='select',panel='',two=false,roundNo=0,wins=[0,0],winner=-1,bracket=read('duel-cup',0)===1?1:0,matchCount=0;

const controls=()=>({left:false,right:false,guard:false,tap:0,buffer:null});
const opposite=i=>fighters[1-i], rival=()=>tourneys[bracket][roundNo];
const moveToward=(v,target,inc)=>v<target?min(v+inc,target):max(v-inc,target);
const clamp=(v,lo,hi)=>max(lo,min(hi,v));
function fieldSize(){
 U=min(1.29,W/(portrait?374:456),(B-43)/161);
 X=W/U
}
function combatant(i){
 let x=X/2+(i?1:-1)*min(X*.18,96),dir=i?-1:1;
 return {i,o:i?rival():player,x,vx:0,dir,life:100,lag:100,wound:0,guard:100,guardDelay:0,
  blocking:false,deflect:0,parryCd:0,shieldHit:0,stun:0,broken:0,ko:0,dash:0,dashDir:dir,dashCd:0,slip:0,
  attack:null,chain:0,link:0,lastKey:'',lastLine:0,history:[],sameness:0,lastTime:-6,clock:0,inputTime:-5,frenzy:0,serial:0,guardAnswer:0,blockedAt:-5,guardIntent:0,
  stride:0,run:0,recoil:0,brace:0,focus:0,swing:0,drape:0,riposte:0,angle:0,feint:0,
  hold:controls(),reaction:null,feet:[16,-17].map(v=>({x:x+v*dir,h:0,r:0,dur:0,t:0})),
  mind:{next:.7+Math.random()*.36,think:0,guard:0,retreat:0,response:null,pursue:0,answer:0,axis:0,delay:0,turn:0}}
}
function resetBout(){
 fieldSize();fighters=[combatant(0),combatant(1)];matchTime=0;age=0;effects=[];impactTime=holdLength=shake=0;contactType='';winner=-1
}
function beginFight(local=false,fresh=true){
 if(fresh){two=local;roundNo=0;wins=[0,0];if(two)bracket=0}
 mode='fight';panel='';matchCount++;resetBout();clearPresses();
 
 chime(523,.06);say('Violet against '+rival().name+'. Fight!')
}
function finishBout(i){
 if(mode!=='fight')return;
 mode='fall';age=0;winner=i;wins[i]++;releaseAll();
 let a=fighters[i],b=fighters[1-i];a.blocking=false;b.blocking=false;b.attack=null;b.stun=.8;
 b.vx=a.dir*184;b.ko=.001;b.dash=0;a.riposte=0;a.link=0;
 say(a.o.name+' wins. '+wins[0]+' to '+wins[1])
}
function result(){
 mode='result';age=0;
 if(wins[winner]===2){
  if(!two&&winner===0&&roundNo===2){save('duel-cup',1-bracket);horn([392,523,659,784,0,659,784,1046],.123,.13)}
  else horn(winner&&!two?[392,330,262]:[523,659,784],.133,.114)
 }else chime(winner?392:659,.095)
}
function proceed(){
 if(mode!=='result'||age<.13)return;
 if(wins[winner]===2){
  if(!two&&winner===0){
   roundNo++;
   if(roundNo===3){roundNo=0;bracket=1-bracket}
  }
  wins=[0,0];
 }
 beginFight(two,false)
}
function goHome(){
 roundNo=0;wins=[0,0];two=false;bracket=read('duel-cup',0)===1?1:0;
 mode='select';panel='';releaseAll();resetBout();say('Tournament or two players')
}
// The textile keeps moving during contact. Only the duel clock is held.
// Recovery, guard and link timers resume from this exact state.
function impact(type,seconds,dir){
 contactType=type;direction=dir;impactTime=holdLength=seconds;
}
function glow(a){
 if(mode!=='fight')return false;
 if(a.riposte||a.guardAnswer)return true;
 return a.link>0&&a.attack?.landed&&!a.attack.rushed&&impactTime<=holdLength*.53
}
function burst(x,y,type,direction=1,count=11){
 let puff=type==='earth',tint=type==='block'?[milk,steel,sky2]:type==='shove'?[tan,flax,cream]:type==='break'?[amber,red,bronze]:type==='parry'?[light,shine,gold,milk]:[ivory,shine,amber,gold];
 for(let n=0;n<count;n++){
  let a=Math.random()*TAU,v=(.3+Math.random()*.8)*(puff?85:225);
  effects.push({x,y,vx:cos(a)*v+direction*(puff?42:48),vy:puff?abs(sin(a)*v):sin(a)*v+55,
   kind:puff?'dust':'thread',age:0,life:(.16+Math.random()*.22)*(puff?.79:1),
   k:puff?[earth,sand,flax][n%3]:tint[n%tint.length],len:1+Math.random()*6})
 }
 if(!puff)effects.push({x,y,kind:type,life:.208,age:0,vx:0,vy:0,dir:direction})
}
const axisOf=a=>Number(a.hold.right)-Number(a.hold.left);
const ai=a=>a.i===1&&!two;
// One action button. A readied counter takes precedence over a shield
// shove. The next sword pose follows from the last contact and footwork.
function strike(a){
 if(a.ko||a.broken||mode!=='fight')return;
 let h=a.hold,p=a.attack,walk=axisOf(a)*a.dir,d=abs(opposite(a.i).x-a.x);
 let delta=sceneryTime-a.inputTime;
 a.frenzy=delta<.238?min(5,a.frenzy+1):0;
 a.inputTime=sceneryTime;
 if(a.stun>.115&&!a.riposte)return;
 if(p&&p.t<p.wind&&!p.hit){
  if(delta>.065)p.rushed=true;
  return
 }
 if(p&&p.landed){
  if(p.stage===3||!a.link||p.rushed)return;
  if(impactTime>holdLength*.70||delta<.228){p.rushed=true;a.link=0;return}
 }
 if(h.buffer&&h.buffer.key!=='guard')return;
 let stage=p&&p.landed&&a.link?a.chain+1:1;
 let close=d<84,quick=a.link>.245;
 let line=0,power=false;
 if(a.riposte){
  line=a.angle===0?(a.serial%2?1:-1):-a.angle;
  power=walk>=0&&a.riposte>.25;
 }else if(stage>1){
  line=a.lastLine===0?(quick?-1:1):a.lastLine<0?(quick?1:0):(quick?0:-1);
  power=stage===3||(!quick&&a.lastKey==='light');
 }else if((h.guard||h.tap>0||a.guardAnswer)&&!p){
  queueMove(a,'shove',0,0);return
 }else{
  // The last five animations stay out of the rotation where possible.
  let beat=world-a.lastTime;
  let order=walk<0?[-1,1,0,1,-1,0]:walk>0?[0,-1,1,-1,0,1]:[0,1,-1,1,0,-1];
  line=order[(a.serial+(close?0:2)+(beat<1.04?1:0))%order.length];
  if(line===a.lastLine&&a.serial)line=line===1?-1:line+1;
  power=!!a.dash||walk>0&&a.run>.42&&d>82||walk>=0&&a.serial%4===3;
 }
 queueMove(a,power?'heavy':'light',0,line)
}
function queueMove(a,key,dir=0,line=0){
 const h=a.hold,p=a.attack;
 if(a.ko||a.broken)return;
 if(key!=='dash'&&key!=='guard'&&p){
  if(!p.landed||p.rushed||p.stage===3||!a.link)return
 }
 h.buffer={key,line,dir,until:world+(p&&p.landed?.29:.139)}
}
function deflection(a){
 if(a.parryCd||a.broken||a.stun||a.attack||a.guard<6)return;
 a.deflect=.201;a.parryCd=.55;a.guard=max(1,a.guard-4);a.guardDelay=.33;
 a.hold.tap=max(.205,a.hold.tap);a.brace=max(a.brace,.42);sfx('guard')
}
function allowGuard(a){
 if(a.stun||a.broken||a.ko||a.dash){if(a.stun&&a.stun<.086&&!a.broken&&!a.ko)queueMove(a,'guard');return}
 let p=a.attack;
 if(p){
  if(p.t<p.wind-p.arc*.92&&p.stage===1&&!p.counter&&!a.feint&&a.guard>17){
   let current=pose(a);a.attack=null;a.reaction={time:world,from:current,pose:current,in:.001,dur:.158};
   a.feint=.67;a.guard-=12;a.guardDelay=.61;a.link=0;a.sameness=0;sfx('step',.52)
  }else return
 }
 a.hold.tap=.205;deflection(a)
}
function selectTrack(a,key,line,stage,counter){
 const distance=abs(opposite(a.i).x-a.x);
 let travel=axisOf(a)*a.dir,stepping=travel>0||a.dashDir===a.dir&&a.dash>0;
 let heavy=key==='heavy';
 let snapped=world-a.lastTime<.59;
 let pool;
 if(counter){
  pool=heavy?[12,13,10,5,6]:[11,13,9,7,2];
  if(a.angle===-line&&a.riposte>.39)pool.unshift(13)
 }else if(stage===3)pool=heavy?[10,12,8,5]:[9,11,7,2];
 else if(stage===2)pool=heavy?[8,5,6,4]:[7,1,2,0];
 else if(heavy)pool=stepping||distance>88?[6,4,5,8,10]:distance<64?[5,4,8,6,10]:[4,5,6,8,10];
 else if(travel<0)pool=[3,1,0,7,9];
 else if(stepping||distance>84)pool=[2,0,1,7,9];
 else pool=snapped||a.shieldHit?[1,3,0,2,7,9]:[0,1,2,7,9];
 if(stage===2&&world-a.lastTime>.204)pool=[pool[1],pool[0],...pool.slice(2)];
 let idx=pool.find(j=>!a.history.includes((line+1)*14+j));
 if(idx==null)idx=pool.find(j=>a.history[0]!==14*(line+1)+j);
 let id=(line+1)*14+idx;
 a.history.unshift(id);a.history.length=min(5,a.history.length);
 return {id,track:repertoire[line+1][idx]}
}
function startMove(a,q,stage=1){
 const {key,line}=q,heavy=key==='heavy',counter=a.riposte>0,shove=key==='shove';
 let from=pose(a);
 let {id,track}=shove?shieldTrack(a):selectTrack(a,key,line,stage,counter);
 let answer=shove&&a.guardAnswer>0;
 let walk=axisOf(a)*a.dir,rush=a.dash&&a.dashDir===a.dir;
 let same=!counter&&stage===1&&world-a.lastTime<1.65&&
  (ai(a)?a.lastKey===key&&a.lastLine===line:!a.guardAnswer&&!a.feint&&a.lastStep===walk);
 a.lastStep=walk;a.serial++;
 a.sameness=same?min(5,a.sameness+1):0;
 // Lose the old attack rhythm when an actual parry or guard break is earned.
 if(counter||stage>1||answer)a.sameness=0;
 else if(!ai(a)&&a.frenzy>=2)a.sameness=max(a.sameness,2);
 let extra=ai(a)&&!counter&&stage===1&&opposite(a.i).sameness<2?[.215,.147,.106][roundNo]:0;
 let rate=shove?(answer?.226:.318):counter?(heavy?.327:.254):stage>1?(heavy?.353:.262):heavy?.536:.337;
 let wind=max(.146,rate+extra+track[0]*.001+(a.sameness*.023)+(line===1?.019:0)-(rush?.043:0));
 let swing=abs(track[3][2]-track[4][2]);
 let arc=min(wind*.69,(heavy?.191:.138)+swing*.022),follow=(heavy?.23:.188)+abs(track[5][2]-track[4][2])*.024;
 let rest=(heavy?.354:.285)+(stage===3?.183:0)+.058*a.sameness;
 let lunge=track[1]+(rush?13:walk>0?4:walk<0?-5:0);
 let damage=shove?(answer?10:5):(heavy?13:8)+(stage===2?2:stage===3?5:0)+(counter?6:0);
 let reach=shove?80:clamp(10+track[4][0]+track[4][4]+51*cos(track[4][2]),77,103);
 a.guardAnswer=0;
 a.attack={key,heavy,shove,answer,counter,line,from,track,id,wind,arc,follow,rest,stage,reach,lunge,actor:a.i,
  t:0,end:wind+follow+rest,hit:false,landed:false,sounded:false,damage};
 a.hold.buffer=null;a.hold.tap=0;a.deflect=0;a.link=0;a.chain=0;a.reaction=null;
 a.blocking=false;a.riposte=0;a.dash=0;a.slip=0;
 a.lastKey=key;a.lastLine=line;a.lastTime=world;
 if(heavy)sfx('wind',.75)
}
function handleIntent(a,dt){
 let h=a.hold,p=a.attack,q=h.buffer;
 if(q&&q.until<world)q=h.buffer=null;
 if(a.stun||a.broken||a.ko||mode!=='fight'){a.blocking=false;return}
 if(q){
  if(q.key==='dash'&&!p&&!a.dashCd&&a.guard>13){
   a.dashDir=q.dir||axisOf(a)||a.dir;
   a.dash=.202;a.dashCd=.544;a.slip=a.dashDir===a.dir?0:.087;
   a.guard-=8;a.guardDelay=.39;a.deflect=0;h.buffer=null;sfx('dash');
   burst(a.x,1,'earth',-a.dashDir,6)
  }else if(q.key==='guard'){
   if(!p||p.t<p.wind-p.arc*.92){allowGuard(a);h.buffer=null}
  }else if(q.key==='light'||q.key==='heavy'||q.key==='shove'){
   let linkable=a.link>0&&a.chain<3;
   if(!p||p.landed&&linkable&&p.t>=p.wind+p.follow*.82){
    startMove(a,q,linkable?a.chain+1:1)
   }
  }
 }
 p=a.attack;
 let want=h.guard||h.tap>0;
 if(want&&!p&&!a.dash&&a.guard>0){
  if(!a.blocking&&!a.deflect)sfx('guard');
  a.blocking=true
 }else a.blocking=false;
 let dir=axisOf(a),v=dir*(dir*a.dir<0?91:116);
 if(a.blocking)v=dir*47;
 if(a.dash>0)v=a.dashDir*(96+179*sin(PI*a.dash/.202));
 if(p){
  let u=(p.t-p.wind+p.arc+.027)/(p.arc+.13);
  v=dir*12+a.dir*p.lunge*(u>0&&u<1?6*u*(1-u):0)/(p.arc+.13);
  if(p.t>p.wind+p.follow)v=dir*39;
  if(p.hit&&!p.landed)v=0
 }
 if(a.shieldHit&&!p)v=-a.dir*39;
 a.vx=moveToward(a.vx,v,dt*(a.dash?5500:1750))
}
const counters=['guardAnswer','riposte','parryCd','deflect','guardDelay','shieldHit','stun','broken','dash','dashCd','slip','link','wound','feint'];
function advance(a,dt){
 for(let n of counters)a[n]=max(0,a[n]-dt);
 let h=a.hold;h.tap=max(0,h.tap-dt);
 if(!a.link)a.chain=0;
 if(!a.guardDelay&&!a.blocking&&!a.stun)a.guard=min(100,a.guard+dt*(a.attack?9:24));
 if(a.wound<.1)a.lag=max(a.life,a.lag-76*dt);
 if(a.ko)a.ko+=dt;
 a.recoil*=exp(-dt*10);
 if(a.attack){
  let p=a.attack;p.t+=dt;
  if(!p.sounded&&p.t>=p.wind-p.arc*.76){sfx(p.shove?'leather':'sweep',p.heavy?1.37:p.counter?1.19:.88);p.sounded=true}
  if(p.t>=p.end)a.attack=null
 }
 handleIntent(a,dt);
 if(a.stun||a.ko||mode!=='fight')a.vx=moveToward(a.vx,0,dt*(a.ko?518:760));
 let x=a.x+a.vx*dt;
 a.x=clamp(x,34,X-34);
 if(x!==a.x)a.vx=0;
 if(a.ko)a.x=moveToward(a.x,clamp(a.x,45,X-45),dt*107);
 let p=a.attack;
 let upcoming=opposite(a.i).attack;
 let bias=a.blocking&&upcoming&&!upcoming.hit?upcoming.line:a.shieldHit||a.riposte?a.angle:0;
 a.focus=moveToward(a.focus,bias,dt*8);
 a.brace=moveToward(a.brace,a.blocking?1:0,dt*(a.deflect?18:10));
 a.swing=moveToward(a.swing,p?ease(p.wind-p.arc,p.wind,p.t)*(1-ease(p.wind+.03,p.wind+p.follow+.13,p.t)):0,dt*16);
 a.drape=lerp(a.drape,clamp(a.vx*a.dir/162+a.swing,-.5,1),1-exp(-dt*8.4));
 a.run=moveToward(a.run,(a.stun||p||a.ko)?0:min(1,abs(a.vx)/127),dt*10);
 a.stride+=a.vx*a.dir*dt/66;
}
function separate(){
 let [a,b]=fighters,space=68;
 let overlap=space-(b.x-a.x);
 if(overlap>0){
  let center=clamp((a.x+b.x)/2,34+space*.5,X-34-space*.5);
  a.x=center-space*.5;b.x=center+space*.5
 }
}
function contact(a,b){
 let p=a.attack;
 if(!p||p.hit||p.t<p.wind||p.t>p.wind+.058||b.slip||b.ko)return false;
 return abs(a.x-b.x)<=p.reach
}
function hit(a,b,p){
 p.hit=true;p.gap=abs(a.x-b.x);
 let line=p.line,high=line<0,low=line>0;
 let x=b.x-a.dir*(b.blocking?27:12),y=high?65:low?26:47;
 
 if(b.blocking&&!b.broken){
  p.checked=true;
  if(b.deflect>0){
   impact('parry',.245,-a.dir);
   react(a,'bound',line);a.stun=.797;a.vx=-a.dir*117;a.recoil=1;a.link=0;a.hold.buffer=null;
   b.guard=min(100,b.guard+19);b.deflect=0;b.parryCd=.35;b.riposte=.74;b.angle=line;
   if(ai(b)){b.mind.guard=0;b.mind.answer=.225+Math.random()*.116;b.mind.retreat=0;b.mind.next=.85}
   shake=max(shake,1.25);burst(x,y,'parry',-a.dir,18);sfx('parry',1.22);return
  }
  b.guardDelay=1.14;b.guard=max(0,b.guard-(p.shove?44:p.heavy?48:23));b.shieldHit=.332; b.angle=line;
  if(b.guard>0){
   impact('block',p.heavy||p.shove?.177:.135,a.dir);
   b.guardAnswer=.394;
   a.vx=-a.dir*78;b.vx=a.dir*108;
   p.rest+=.084;p.end+=.084;
   if(ai(b)){b.mind.guard=.18;b.mind.next=.225;b.mind.retreat=0}
   burst(x,y,'block',-a.dir,8);sfx('shield',.93+line*.06);shake=max(shake,.62);return
  }
  impact('break',.259,a.dir);b.guard=42;b.broken=1.19;b.blocking=false;b.stun=1.16;
  // A guard break awards initiative. Both players can answer immediately.
  a.riposte=1.06;a.angle=line;p.rest=.113;p.end=p.wind+p.follow+p.rest;
  if(ai(a)){a.mind.guard=0;a.mind.answer=.46;a.mind.retreat=0;a.mind.next=.88}
  b.vx=a.dir*115;b.recoil=1;react(b,'broken',line);
  burst(x,y,'break',a.dir,20);sfx('break',.8);shake=1.9;return
 }
 p.landed=true;a.lastTime=world;
 if(p.stage<3&&!p.rushed){a.chain=p.stage;a.link=.435}
 b.blocking=false;b.dash=0;b.riposte=0;b.deflect=0;b.link=0;b.guardAnswer=0;b.hold.buffer=null;
 let big=p.stage===3||p.heavy||p.shove;
 impact(!b.life||b.life<=p.damage?'finish':p.shove?'shove':big?'power':'hit',b.life<=p.damage?.308:p.stage===3?.245:p.shove?.217:big?.203:.15,a.dir);
 react(b,p.shove?'shoved':'hit',line,big?1.32:1);b.recoil=1;
 b.life=max(0,b.life-p.damage);b.wound=.42;b.stun=p.stage===3?.605:p.shove?.536:p.heavy?.461:.396;
 b.vx=a.dir*(p.stage===3?275:p.shove?178:p.heavy?143:106);
 shake=big?2.1:1;burst(x,y,p.shove?'shove':big?'power':'star',a.dir,big?17:10);
 sfx(!b.life?'finish':p.shove?'thump':big?'power':'hit',big?1.24:.94);
 if(!b.life)finishBout(a.i)
}
// Perception is delayed and probabilistic. Repeated attacks give the rival a
// stronger prediction. A false start can draw out and waste that response.
function opponent(dt){
 let [a,b]=fighters,h=b.hold,m=b.mind,n=roundNo,p=a.attack,dist=b.x-a.x;
 let rnd=Math.random,chance=f=>rnd()<f;
 function choose(line){m.line=line}
 for(let k of ['next','think','guard','retreat','answer','pursue','delay'])m[k]=max(0,m[k]-dt);
 if(age<.56)return;
 if(b.stun){
  m.next=.21-(.045*n);m.retreat=m.guard=m.answer=0;h.guard=h.left=h.right=false;
  m.recover=true;return
 }
 if(m.recover){
  m.recover=false;
  if(chance([.25,.53,.72][n])){m.guard=.21+rnd()*.22;choose(p?p.line:0);if(p&&chance(.38))allowGuard(b)}
  else if(!b.dashCd&&b.x<X-75&&chance(.37)){queueMove(b,'dash',1);m.retreat=.2}
 }
 if(b.riposte){
  h.guard=false;h.left=dist>77;h.right=false;
  if(!m.answer){
   let power=chance(.31+.1*n);
   choose(chance(.69)?-b.angle:1);
   queueMove(b,power?'heavy':'light',0,m.line);m.next=.81;m.pursue=.3
  }
  return
 }
 if(p&&m.seen!==p&&!p.hit){
  m.seen=p;
  const pattern=a.sameness>0,read=pattern?min(.94,.68+a.sameness*.12):[.29,.51,.65][n];
  let anticipates=pattern||p.heavy&&chance(.5);
  let parry=pattern?chance(.78+.05*n):chance([.09,.22,.39][n]);
  let dtReact=anticipates?.105:.155+.036*(2-n);
  let when=parry?max(dtReact,p.wind-(.086+.083*rnd())):dtReact+.045*rnd();
  let plan=chance(read)?parry?'parry':'block':dist>72&&chance(.2+n*.07)?'slip':'none';
  m.response={plan,when,correct:pattern||chance(.4+.16*n),line:p.line}
 }
 let r=m.response;
 if(r&&p===m.seen&&p&&!p.hit&&p.t>=r.when&&dist<p.reach+25&&!b.attack&&!b.dash){
  if(r.plan==='block'||r.plan==='parry'){
   choose(r.correct?r.line:0);
   m.guard=.34+rnd()*.15;
   if(r.plan==='parry')allowGuard(b)
  }else if(r.plan==='slip'&&b.x<X-80&&!b.dashCd){
   queueMove(b,'dash',1);m.retreat=.21
  }
  m.response=null
 }
 if(b.attack&&b.attack.landed&&b.attack.stage<3&&m.last!==b.attack){
  m.last=b.attack;
  if(chance([.26,.56,.75][n])){
   m.extend=world+.18+rnd()*.153
  }else m.retreat=chance(.55)?.66:0
 }
 if(m.extend&&world>=m.extend){
  if(b.link&&b.attack===m.last){
   choose(b.lastLine===1?-1:b.lastLine+1);
   queueMove(b,chance(b.lastKey==='light'?.66:.13)?'heavy':'light',0,m.line)
  }
  m.extend=0
 }
 if(!m.think){
  m.think=.036+rnd()*.044;
  // After the same opening twice, hold a beat for a counter instead of
  // entering its arc blindly. The read expires if the player changes tempo.
  let predicted=a.sameness>=1&&world-a.lastTime<1.20&&dist<103&&a.lastKey;
  if(predicted&&p&&!p.hit&&p.t<p.wind&&!m.guard&&!b.attack&&!b.dash&&b.guard>9){
   m.next=max(.13,m.next);
   if(p.wind-p.t<.123&&p.wind-p.t>.036&&chance((a.sameness===1?.29:.64)+.13*n)){
    choose(p.line);allowGuard(b);m.guard=.29
   }
  }
  if(!m.guard&&!m.retreat&&!b.attack&&!b.dash){
   if(!m.next&&dist<89&&!(predicted&&!p&&world-a.lastTime<.76)){
    choose(chance(.38)?0:chance(.5)?-1:1);
    let heavy=chance(a.blocking?.76:predicted?.12:[.37,.45,.49][n]);
    
    h.guard=false;queueMove(b,b.guardAnswer&&dist<85?'shove':heavy?'heavy':'light',0,m.line);m.turn++;
    m.next=(heavy?1.49:1.14)+[.66,.36,.17][n]+rnd()*.35;
    m.pursue=.44;
    if(n&&heavy&&chance(n===2?.245:.112))m.bait=world+.147;
   }else if(dist>129&&m.next<.51&&!b.dashCd&&chance(.15+.047*n)){
    queueMove(b,'dash',-1);m.pursue=.48
   }else if(!m.pursue&&dist<62&&chance(.23)&&b.x<X-70)m.retreat=.25+rnd()*.22
  }
 }
 if(m.bait&&world>m.bait){
  if(b.attack&&!b.feint&&!a.attack){allowGuard(b);m.guard=.14;m.next=.21}
  m.bait=0
 }
 h.guard=m.guard>0;
 h.left=!m.retreat&&dist>(h.guard?88:b.attack?72:65);
 h.right=!!m.retreat&&b.x<X-38
}
function step(dt){
 if(panel)return;
 sceneryTime+=dt;
 // Loose stitches drift through the held pose, keeping their displacement
 // and velocity as the bodies start to move again.
 let drift=impactTime?dt*.41:dt;
 for(let p of effects){
  p.age+=drift;p.x+=p.vx*drift;p.y+=p.vy*drift;
  if(p.kind==='thread'||p.kind==='dust')p.vy-=drift*446
 }
 effects=effects.filter(p=>p.age<p.life);
 if(impactTime>0){
  impactTime=max(0,impactTime-dt);
  return
 }
 world+=dt;age+=dt;shake*=exp(-17*dt);
 if(mode==='fight'||mode==='fall'){
  if(mode==='fight'){matchTime+=dt;if(!two)opponent(dt)}
  for(let a of fighters)advance(a,dt);
  separate();
  for(let a of fighters)footwork(a,dt);
  if(mode==='fight'){
   let [a,b]=fighters,one=contact(a,b),other=contact(b,a);
   let close=a.attack&&b.attack&&!a.attack.hit&&!b.attack.hit&&abs((a.attack.wind-a.attack.t)-(b.attack.wind-b.attack.t))<.045;
   if((one||other)&&close&&a.attack.line===b.attack.line&&a.attack.heavy===b.attack.heavy){
    let line=a.attack.line;impact('clash',.194,1);
    for(let f of fighters){
     react(f,'stop',line);f.vx=-f.dir*156;f.stun=.358;f.recoil=.54;f.hold.buffer=null
    }
    burst((a.x+b.x)/2,48-line*18,'clash',0,14);sfx('shield',1.24);shake=1.42
   }else if(one&&other){
    if(a.attack.heavy&&!b.attack.heavy||a.attack.heavy===b.attack.heavy&&a.attack.t-a.attack.wind>b.attack.t-b.attack.wind)hit(a,b,a.attack);
    else hit(b,a,b.attack)
   }else if(one)hit(a,b,a.attack);else if(other)hit(b,a,b.attack)
  }else if(age>1.24)result()
 }
}
