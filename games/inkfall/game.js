/* Combat is resolved at 120 Hz. The art director reads discrete exposure sheets.
   Times here are in seconds, velocities in drawing units per second. */
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),sign=x=>x<0?-1:1;
let W=1600,FLOOR=642,mode='title',returnMode='title',bookPage=0,now=0,world=0,acc=0;
let pausedAway=false,muted=false,reduced=false,touchMode=false,best=0,record=0,readBest=()=>0,writeBest=()=>{};
let keys=new Set(),contacts=new Map(),pad={x:0,y:0},pointerX=-100,pointerY=-100;
let boy,foes,marks,fx,stage,quota,spawnTime,spawned,breakTime,score,combo,maxCombo,counter,taken,comboTime,freeze,quake,flash,deadTime,comboStamp,ann,seed,serial;
const liveKey=k=>keys.has(k)||[...contacts.values()].some(p=>p.key===k);
const dir=()=>clamp(+liveKey('right')-liveKey('left')+(Math.abs(pad.x)>.27?sign(pad.x):0),-1,1);
const low=()=>liveKey('down')||pad.y>.46;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function clearInputs(){ keys.clear();contacts.clear();pad.x=pad.y=0;if(boy)boy.queue=null }
function sound(name,level=1,x=W/2){InkAudio.play(name,level,(x/W-.5)*1.5)}
function change(to){
 mode=to;buttons.length=0;keyboardIndex=-1;clearInputs();InkAudio.pause(to==='pause'||to==='guide'||to==='replay'||pausedAway);
}
function pause(){
 if(mode==='play'&&boy.hp>0){
   if(!historyFrames.length||historyFrames[historyFrames.length-1].world!==world){recordFrame();recordClock=0}
   change('pause')
 }
}
function resume(){if(mode==='pause')change('play')}
function showBook(){if(mode==='play')pause();returnMode=mode;bookPage=0;change('guide')}
function title(){InkAudio.play('over',0);change('title')}
function start(){
 seed=(Math.random()*0x7fffffff)|0;serial=0;
 boy={x:W*.53,y:0,face:-1,vx:0,vy:0,walk:0,hp:6,inv:0,focus:0,stun:0,attack:null,queue:null,dash:0,cd:0,chain:0,chainTime:0,blink:0,land:0,steps:0,riposte:0};
 world=score=stage=combo=maxCombo=comboTime=counter=taken=freeze=quake=flash=deadTime=comboStamp=0;
 foes=[];marks=[];fx=[];ann=null;record=best;
 historyFrames.length=0;recordClock=0;nextWave();change('play');sound('start');spawn(-1,0);foes[0].x=W*.16;spawnTime=.81;
}
function nextWave(){
 stage++;quota=4+Math.min(stage,14);spawned=0;spawnTime=.26;breakTime=0;
 if(stage>1){
   let heal=boy.hp<6;boy.hp=Math.min(6,boy.hp+1);
   sound(heal?'heal':'wave');if(heal)effect('heal',boy.x,FLOOR-325,.78)
 }
 ann={text:'WAVE '+String(stage).padStart(2,'0'),life:1.47};
}
function spawn(side,kind){
 const h=[1,2,4,1][kind]+Math.min(2,Math.floor(stage/7));
 const elite=stage%4===0&&spawned===quota-1;
 foes.push({id:++serial,x:side<0?-95:W+95,y:0,face:-side,state:'run',s:0,kind,hp:elite?h+5:h,max:elite?h+5:h,
  armored:kind===2||elite,guardUntil:0,elite,walk:rnd()*.25,jump:rnd()<.83,dy:Math.round(rnd()*47-32),vx:0,vy:0,
  speed:([220,183,141,317][kind]+Math.min(140,stage*11))*(.92+rnd()*.22),
  z:[1,.99,1.17,.92][kind]*(elite?1.14:1),cool:0});
 spawned++;
}
function effect(type,x,y,len,o={}) {fx.push({type,x,y,len,t:0,id:++serial,...o})}
function freezeFor(t,shake) {freeze=Math.max(freeze,t);quake=Math.max(quake,shake)}
function addFocus(n){
 if(boy.focus>=100)return;
 boy.focus=Math.min(100,boy.focus+n);if(boy.focus===100){sound('charge');effect('ready',boy.x,FLOOR-boy.y-335,.85)}
}
// Attack rows: exposures, duration of one cel, active exposure numbers,
// blade reach, damage, trail style, forward speed, knock-up, both sides.
const ARTS={
 slash:   ['coil high flash cut cross',.050,[2],389,1,'slash',610,0],
 answer:  ['twist reverse open stride',.054,[1],360,1,'return',500,180],
 shear:   ['draw twist back end stride',.058,[2],383,2,'back',470,230,true],
 twin:    ['tuck coil rise flash cut dive brake',.061,[2,4],420,2,'cross',680,450],
 low:     ['sink tuck low slide brake',.058,[2],385,1,'low',790,260,true],
 launch:  ['draw tuck tuck rise lift crest stride end',.062,[3],379,3,'up',425,910],
 thrust:  ['coil draw rush pierce pierce stride end',.058,[3],520,3,'pierce',1090,220],
 storm:   ['rush flash back reverse stride',.054,[1],456,2,'dash',1130,250,true],
 cyclone: ['tuck back crest open back low brake',.060,[1,4],442,2,'ring',625,380,true],
 sky:     ['air wheel dive air',.060,[1],394,2,'cross',395,310],
 plunge:  ['up drop dive impact impact brake sink',.064,[3],393,4,'drop',420,285,true],
 counter: ['block check back flash stride end',.051,[2,3],492,3,'cross',840,540,true],
 final:   ['draw draw petals crest rush pierce stride back open crest wheel low tuck petals end end',.068,[2,5,7,10,13],1600,3,'ring',0,370,true]
}
for(const a of Object.values(ARTS))a[0]=a[0].split(' ');
function command(k){
 if(mode!=='play'||boy.hp<=0)return;
 if(!['jump','light','heavy','dash','special'].includes(k))return;
 boy.queue={k,left:k==='special'?.46:.24};consume()
}
function closest(x=boy.x) {
 let best=null,d=Infinity;
 for(let e of foes)if(e.hp>0&&Math.abs(e.x-x)<d){d=Math.abs(e.x-x);best=e}
 return best
}
function aim(){
 const p=boy,enemy=closest(),d=dir();
 if(d)p.face=d;
 else if(enemy)p.face=sign(enemy.x-p.x)
}
function consume(){
 let p=boy,q=p.queue;if(p.stun>0||!q||freeze>0||p.hp<=0)return;
 const k=q.k,a=p.attack;
 if(a&&(a.key==='final'||(a.t<a.cancel&&!(k==='dash'&&a.frame>=a.data[2][0]))))return;
 if(k==='jump'){
   if(p.y>0||p.dash>0)return;
   p.attack=null;p.queue=null;p.vy=1130;p.y=1;p.land=0;sound('jump');effect('dust',p.x,FLOOR,.31);return
 }
 if(k==='dash'){
   if(p.cd>0)return;
   p.attack=null;p.queue=null;aim();p.dash=.177;p.cd=.58;p.inv=Math.max(.25,p.inv);p.blink=0;
   for(let e of foes) {
     if(e.hp>0&&Math.abs(p.x-e.x)<355&&((e.state==='wind'&&e.wind-e.s<.22)||(e.state==='attack'&&e.s<(e.kind===2?.176:.115))||(e.state==='leap'&&e.s>.095&&e.s<.32))){
       p.riposte=.65;parry(e);break
     }
   }
   sound('dash');effect('dust',p.x,FLOOR-p.y,.31);return
 }
 if(k==='special'&&p.focus<100){p.queue=null;effect('need',p.x,FLOOR-p.y-295,.55);return}
 let move;
 if(k==='special'){move='final';p.focus=0;p.inv=1.32;p.y=p.vy=0;sound('special')}
 else if(p.riposte>0){move='counter';p.riposte=0;p.inv=.36}
 else if(p.dash>0||p.cd>.30){move=k==='heavy'?'cyclone':'storm';p.cd=Math.min(p.cd,.30)}
 else if(p.y>0){move=k==='heavy'?'plunge':'sky';p.vy=move==='plunge'?160:Math.max(0,p.vy*.74)}
 else if(k==='heavy')move=dir()?'thrust':'launch';
 else if(low())move='low';
 else {move=['slash','answer','shear','twin'][p.chain];p.chain=(p.chain+1)%4;p.chainTime=.79}
 aim();p.dash=0;p.queue=null;
 const data=ARTS[move],duration=data[1]*data[0].length;
 p.attack={key:move,data,frame:-1,t:0,duration,cancel:duration-data[1]*.91,hits:new Set()};
}
function parry(e){
 sound('parry');addFocus(22);freezeFor(.081,5);effect('parry',(e.x+boy.x)*.5,FLOOR-234,.42);
 e.state='hurt';e.s=0;e.cool=.41;e.vx=e.vy=0
}
function slash(a){
 const p=boy,[names,dt,active,reach,damage,style,speed,up,both]=a.data;
 let n=active.indexOf(a.frame),key=a.key==='final'?['ring','dash','back','cross','ring'][n]:style;
 if(a.key==='final'){
   if(n===1||n===3){
     let e=closest(),to=e?e.x+p.face*143:W*(p.x<W/2?.67:.33);
     p.face=sign(to-p.x);let target=clamp(to,229,W-229);
     for(let i=0;i<4;i++)effect('ghost',p.x+(target-p.x)*i*.25,FLOOR,.24,{dir:p.face,name:i%2?'rush':'pierce'});
     p.x=target
   }
   effect('page',p.x,FLOOR-p.y,.24,{dir:p.face})
 }
 if(a.key==='plunge'){p.y=p.vy=0;sound('land');effect('dust',p.x,FLOOR,.31)}
 if(['storm','thrust','shear'].includes(a.key))effect('ghost',p.x-p.face*74,FLOOR-p.y,.134,{dir:p.face,name:a.key==='shear'?'twist':'rush'});
 effect('cut',p.x,FLOOR-p.y,.18,{key,dir:p.face});sound(damage>1?'heavy':'slash',.92,p.x);
 a.hits.clear();a.remaining=.092;
}
function strikeTest(a){
 const p=boy,[names,dt,active,reach,damage,style,speed,up,both]=a.data;
 for(const e of foes){
   let dx=(e.x-p.x)*p.face;
   if(e.hp<=0||a.hits.has(e.id))continue;
   if(a.key!=='final'&&(dx>reach+24||dx<-(both?reach:86)))continue;
   if(a.key!=='final'&&(e.y-p.y> (style==='up'?391:254)||p.y-e.y> (style==='cross'?289:233)))continue;
   if(e.x<-24||e.x>W+24)continue;
   a.hits.add(e.id);
   const face=sign(e.x-p.x);
   // Heavy silhouettes shrug off repeated light hits. A strong opener breaks their guard.
   if(e.armored&&world>e.guardUntil&&['slash','answer','shear','twin','low','storm'].includes(a.key)){
     effect('guard',e.x-face*65,FLOOR-e.y-186,.23,{dir:face});sound('parry',.54,e.x);
     addFocus(3);freezeFor(.033,4);continue
   }
   if(damage>=2)e.guardUntil=world+.85;
   const dead=(e.hp-=damage)<=0;
   combo=comboTime>0?combo+1:1;maxCombo=Math.max(maxCombo,combo);comboTime=1.94;comboStamp=.2;
   score+=(dead?[100,175,315,135][e.kind]:35)*(1+Math.min(4,Math.floor(combo/6)));
   if(e.elite&&dead)score+=500;
   if(a.key!=='final')addFocus((dead?13:9)+(a.key==='counter'?8:0));
   e.s=0;e.face=-face;e.vx=face*(dead?380+rnd()*320:damage>1?295:156);
   e.vy=dead?Math.max(up,370+rnd()*310):up;e.state=dead?'fly':'hurt';e.cool=.33;
   if(dead){counter++;if(e.kind<2)effect('fragment',e.x,FLOOR-e.y-148,.88,{dir:face,kind:e.kind})}
   const cy=FLOOR-e.y+e.dy-(style==='low'?92:190)*e.z;
   effect('hit',e.x-face*28,cy,.44,{big:dead||damage>1,dir:face});
   if(dead&&up>500){e.drape=true;e.vx=-face*540}
   sound(dead?'kill':'hit',dead?.88:.79,e.x);
   freezeFor(a.key==='final'?.035:dead?.079:damage>1?.068:.046,dead?12:7)
 }
}
function damage(e){
 let p=boy;if(p.inv>0||p.hp<=0||e.hit)return;
 let dx=(p.x-e.x)*e.face;
 if(dx< -64||dx>[321,354,250,235][e.kind]*e.z||p.y-e.y>181)return;
 e.hit=true;p.hp--;p.stun=.32;p.inv=1.16;p.attack=null;p.chain=0;p.vx=436*e.face;p.face=-e.face;p.vy=260;
 combo=comboTime=0;taken++;flash=.23;effect('ouch',p.x,FLOOR-p.y-201,.33);
 freezeFor(.112,18);sound('hurt');addFocus(8);
 if(p.hp<=0){clearInputs();sound('over');best=Math.max(score,best);writeBest(best)}
}
function player(dt) {
 let p=boy;
 for(let field of ['stun','inv','cd','land','riposte','dash','chainTime'])p[field]=Math.max(0,p[field]-dt);
 if(!p.chainTime)p.chain=0;
 if(p.queue&&(p.queue.left-=dt)<0)p.queue=null;
 if(!p.queue&&(liveKey('light')||liveKey('heavy')))p.queue={k:liveKey('light')?'light':'heavy',left:.14};
 consume();
 let a=p.attack,d=dir();
 if(p.stun>0){p.x+=p.vx*dt;p.vx*=.94}
 else if(p.dash>0){
   if(p.blink<=0){effect('ghost',p.x,FLOOR-p.y,.2,{dir:p.face,name:'rush'});p.blink=.035}
   p.blink-=dt;p.x+=p.face*1960*dt
 }else if(a){
   const [names,rate,active,reach,dam,key,speed]=a.data;
   a.t+=dt;
   let f=Math.floor(a.t/rate);
   if(a.key==='plunge'&&f===2)p.vy=-Math.max(100,p.y/(3*rate-a.t+dt));
   if(f!==a.frame){a.frame=f;if(active.includes(f))slash(a)}
   if(f>=active[0]-1&&f<=active[0]) {
     let e=closest(),gap=e&&(e.x-p.x)*p.face;
     let follow=gap>127&&gap<reach+235;
     if(follow||dir()||a.key==='storm'||a.key==='thrust')p.x+=p.face*speed*dt;
     else if(!e||gap>reach+235)p.x+=p.face*speed*.14*dt;
   }
   if(a.remaining>0){strikeTest(a);a.remaining-=dt}
   if(a.t>=a.duration)p.attack=null
 }else{
   if(d){p.face=d;p.x+=d*(low()?230:p.y?570:612)*dt;p.walk+=dt}
   else {p.walk=0;aim()}
 }
 if(!(a&&a.key==='plunge'&&a.frame<2)&&p.dash===0){
   p.vy-=3010*dt;p.y+=p.vy*dt;
   if(p.y<=0){
     if(p.vy< -610){effect('dust',p.x,FLOOR,.27);p.land=.07;sound('land',.62)}
     p.vy=0;p.y=0
   }
 }
 let edge=Math.min(224,W*.153);p.x=clamp(p.x,edge,W-edge)
}
function shadowStep(e,dt){
 let p=boy;const dx=p.x-e.x,abs=Math.abs(dx),k=e.kind;
 e.s+=dt;e.cool=Math.max(0,e.cool-dt);
 if(e.state==='dead')return;
 if(e.state==='fly'||e.state==='hurt'){
   e.x+=e.vx*dt;e.vx*=e.hp>0?.963:.994;e.y+=e.vy*dt;e.vy-=2040*dt;
   if(e.hp>0)e.x=clamp(e.x,60,W-60);
   if(e.y<=0){
     e.y=e.vy=0;
     if(e.hp<=0){
       e.state='fall';e.s=0;effect('dust',e.x,FLOOR+e.dy,.34);sound('land',.42,e.x);
       marks.push({x:e.x,y:FLOOR+e.dy,id:e.id});if(marks.length>8)marks.shift()
     }else if(e.s>.265){e.state='run';e.s=0}
   }
   return
 }
 if(e.state==='fall'){e.x+=e.vx*dt;e.vx*=.923;if(e.s>.38){e.state='dead';e.s=0}return}
 if(e.state==='wind'){if(e.s>e.wind){e.s=0;e.state='attack';e.hit=false}return}
 if(e.state==='attack'){
   let h=k===2?.176:.113;
   if(e.s<h)e.x+=e.face*dt*(k===2?440:265);
   if(e.s>h&&e.s<h+.084)damage(e);
   if(e.s>.39){e.s=0;e.state='idle';e.cool=.53}
   return
 }
 if(e.state==='leap'){
   e.y=Math.sin(Math.PI*Math.min(1,e.s/.54))*161;e.x+=e.face*dt*524;
   if(e.s>.32&&e.s<.48)damage(e);
   if(e.s>.54){e.s=e.y=0;e.state='idle';e.cool=.54}return
 }
 e.face=sign(dx);
 if(e.cool>0){e.state='idle';return}
 let near=foes.filter(q=>q!==e&&q.hp>0&&['wind','attack','leap'].includes(q.state));
 let entering=e.x<40||e.x>W-40;
 if(entering){e.walk+=dt;e.state='run';e.x+=e.face*dt*e.speed;return}
 let wait=near.length>=(stage<4?1:2)||near.some(q=>q.face===e.face&&q.s<.36);
 let reach=[237,268,212,175][k]*e.z;
 if(!wait&&e.jump&&k===3&&abs<531&&abs>323){e.state='leap';e.jump=false;e.hit=false;e.s=0;return}
 if(abs<reach&&!wait){
   e.state='wind';e.wind=Math.max(.215,[.49,.54,.65,.35][k]-.019*stage);e.s=0;return
 }
 let advance=abs>(wait?reach+73:reach-1)?e.speed:0;
 for(let q of foes){
   if(q===e||q.hp<=0||sign(p.x-q.x)!==e.face)continue;
   let gap=(q.x-e.x)*e.face;
   if(gap>0&&gap<142&&q.state!=='hurt')advance=Math.min(advance,(gap-109)*4)
 }
 if(abs<96&&wait)advance=-83;
 e.state=Math.abs(advance)>15?'run':'idle';e.walk+=dt*(e.speed/220);e.x+=e.face*advance*dt
}
function tick(dt){
 if(mode!=='play'||pausedAway)return;
 quake=Math.max(0,quake-dt*89);flash=Math.max(0,flash-dt);
 if(freeze>0){freeze-=dt;return}
 world+=dt;for(let f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.len);
 if(boy.hp<=0){
   deadTime+=dt;boy.x=clamp(boy.x+boy.vx*dt,115,W-115);boy.vx*=.926;boy.y=Math.max(0,boy.y-650*dt);
   if(deadTime>1.08)change('over');return
 }
 if(ann&&(ann.life-=dt)<=0)ann=null;
 comboTime=Math.max(0,comboTime-dt);comboStamp=Math.max(0,comboStamp-dt);
 if(!comboTime)combo=0;
 player(dt);
 for(let e of foes)shadowStep(e,dt);
 foes=foes.filter(e=>e.state!=='dead'||e.s<1.9);
 let count=foes.reduce((s,e)=>s+(e.hp>0),0);
 if(spawned<quota){
   spawnTime-=dt;
   if(spawnTime<0&&count<Math.min(7,2+Math.floor(stage*.8))){
     let roll=rnd(),side=spawned===1&&stage===1?1:rnd()<.5?-1:1;
     let atSide=foes.filter(e=>e.hp>0&&sign(e.x-boy.x)===side).length;
     if(atSide>=2||atSide&&count===1||side<0&&boy.x<230||side>0&&boy.x>W-230)side*=-1;
     let k=stage%4===0&&spawned===quota-1?2:(stage===2&&spawned===2)||(stage>1&&roll<.175)?2:stage>=2&&roll<.37?3:roll<.64&&spawned>1?1:0;
     if(stage===2&&spawned===2)ann={text:touchMode?'CROSSED BLADES BREAK GUARD':'L   BREAK GUARD',life:2.26};
     spawn(side,k);spawnTime=Math.max(.47,1.31-stage*.077)*(.82+.31*rnd())
   }
 }else if(!count){
   if(breakTime===0){ann={text:'CLEAR',life:1.1};score+=stage*100;sound('wave',.55)}
   breakTime+=dt;if(breakTime>1.55)nextWave()
 }
}
function step(dt) {
 if(pausedAway)return;
 now+=dt;
 if(mode==='replay'&&runningFilm){
   filmTime+=dt*12;
   while(filmTime>=1){filmTime--;frameAt++;if(frameAt>=historyFrames.length)frameAt=0}
 }
 acc+=Math.min(.1,dt);
 while(acc>=1/120){
   tick(1/120);
   if(mode==='play'&&++recordClock>=5){recordFrame();recordClock=0}
   acc-=1/120
 }
}
function pose(){
 let p=boy;
 if(!p.hp)return deadTime<.14?'recoil':deadTime<.23?'reel':deadTime<.54?'kneel':'bow';
 if(p.stun>0)return p.stun>.18?'recoil':'reel';
 if(p.dash>0)return p.riposte?'block':'rush';
 if(p.attack)return p.attack.data[0][Math.max(0,p.attack.frame)]||'guard';
 if(p.y>0)return p.vy>650?'leap':p.vy>190?'up':p.vy> -420?'air':'drop';
 if(p.land||low())return 'sink';
 return p.walk?'r'+(Math.floor(p.walk*15)%8):(world%1.34>.61?'guard':'breathe')
}

// Four seconds of moving drawings. Keep poses, not canvas copies.
const historyFrames=[];
let recordClock=0,filmBack,frameAt=0,filmTime=0,runningFilm=false,panelUI=true,savePanel=null;
function recordFrame() {
 historyFrames.push({boy:{...boy,attack:null,queue:null,drawing:pose()},world,marks:marks.map(m=>({...m})),foes:foes.map(e=>({...e})),fx:fx.map(o=>({...o})),w:W});
 if(historyFrames.length>96)historyFrames.shift()
}
function beginReplay(){
 filmBack=mode;change('replay');frameAt=historyFrames.length-1;
 for(let i=frameAt;i>=0;i--)if(historyFrames[i].fx.some(f=>f.type==='hit'&&f.t<.071)){frameAt=i;break}
 filmTime=0;runningFilm=false;panelUI=true
}
function seek(x){
 runningFilm=false;frameAt=Math.round(clamp((x-317)/(W-634),0,1)*(historyFrames.length-1))
}
function filmAction(id){
 panelUI=id!=="hide";
 if(id==='roll'){runningFilm=!runningFilm;filmTime=0}
 if(id==='exit')change(filmBack);
 if(id==='save'&&savePanel)savePanel();
 if(id==='earlier'||id==='later'){
   runningFilm=false;frameAt=(frameAt+(id==='earlier'?-1:1)+historyFrames.length)%historyFrames.length
 }
}
