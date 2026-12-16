const live=document.getElementById('status');
let touchMode=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
let pointers=new Map(),held=new Set(),lastTap=[{},{}],previous=0,acc=0,spinId=0,lastPaint=0;
const say=s=>live.textContent=s;
function fit(){
 let w=innerWidth,h=innerHeight,last=X;
 portrait=w/h<1.11;
 W=portrait?326:round(min(557,max(480,237*w/h)));
 H=round(min(portrait?720:433,max(portrait?296:237,W*h/w)));C=round(W/2);
 B=H-(portrait?max(103,min(148,round(.21*H))):76);
 let scale=min(w/W,h/H);S=min(9,max(5,Math.ceil(scale*devicePixelRatio)));
 canvas.width=W*S;canvas.height=H*S;canvas.style.width=W*scale+'px';canvas.style.height=H*scale+'px';
 cloth=new Uint16Array(W*H);dress();meadow();fieldSize();
 for(let a of fighters){
  let dx=a.x*(X/last-1);a.x+=dx;for(let f of a.feet){f.x+=dx;f.dur=0}
 }
}
function drawEffects(){
 for(let p of effects){
  let u=min(1,p.age/p.life),x=round(p.x*U),y=B-round(p.y*U);
  if(p.kind==='dust'){seed(p.k,x,y,1.82*(1-u));continue}
  if(p.kind==='thread'){
   let f=(1-u)*.033;
   cord(p.k,u<.4?2:1,x,y,x-p.vx*f,y+p.vy*f);continue
  }
  let f=1-u,fallen=1-f*f;
  push(x,y,(p.dir||1)*U,U);
  if(p.kind==='block'||p.kind==='shove'){
   // Short arcs press inward against a block. A shove has a broader wake.
   let block=p.kind==='block',r=(block?15:23)+fallen*13;
   for(let j=0;j<3;j++){
    let at=(j-1)*r*.68,len=r*(j===1?.79:.53),off=-4-j%2*4;
    cord(block?sky2:amber,3*f,off+6,at-len*.52,off+2,at,off+7,at+len*.38);
    cord(block?milk:shine,2*f,off+3,at-len*.55,off-2,at,off+3,at+len*.45)
   }
   for(let j of [-1,1])cord(block?milk:gold,2*f,-4,j*6,-r,j*r*.79)
  }else if(p.kind==='parry'||p.kind==='clash'){
   let r=(p.kind==='parry'?31:23)+12*fallen;
   for(let i=0;i<8;i++){
    let t=(i+.5)*PI/4,v=r*(i%2?.64:1);
    let a=cos(t),b=sin(t),z=3.4*f;
    field(i%2?shine:amber,a*v*u-b*z,b*v*u+a*z,a*v,b*v,a*v*u+b*z,b*v*u-a*z);
    cord(i%2?milk:shine,1.8*f,a*v*u,b*v*u,a*v,b*v)
   }
   for(let j=0;j<4;j++){
    let t=PI*.5*j;
    diamond(shine,cos(t)*r*.67,sin(t)*r*.67,2)
   }
  }else{
   let power=p.kind==='power'||p.kind==='break';
   let r=(power?32:22)*(1+fallen*.3);
   for(let j=-3;j<=3;j++){
    let t=j*.49-.33,v=r*(j%2?.67:1),dx=cos(t)*v,dy=sin(t)*v,w=power?5:3;
    field(power?amber:honey,u*dx-w*f,u*dy-w*f,dx,dy,u*dx+w*f,u*dy+w*f);
    cord(power?shine:milk,2*f,dx*u,dy*u,dx,dy)
   }
   cord(power?shine:cream,3*f,-11,-13,2,-2,0,5,12,16)
  }
  if(f>.26){diamond(p.kind==='block'?sky2:gold,0,0,round(9*f));diamond(snow,0,0,round(5*f))}
  pop()
 }
}
function draw(){
 arena(sceneryTime);
 let dx=0,dy=0;
 if(!reduced.matches&&shake>.36){
  let t=holdLength-impactTime;
  let force=shake*exp(-t*15);
  dx=round(force*direction*cos(t*77)*1.55);dy=-round(force*.71*sin(t*91))
 }
 push(dx,dy);
 for(let a of fighters){
  seed(earth,a.x*U,B+1,30*U,2.55);
  for(let f of a.feet)seed(sandDark,(f.x+3*a.dir)*U,B+1,10*U,1.4)
 }
 let [a,b]=fighters;
 // During a block the shield is foremost. Let the impact land on its rim.
 let order=a.blocking||b.attack?.checked?[1,0]:b.blocking||a.attack?.checked?[0,1]:b.attack&&!a.attack?[0,1]:[1,0];
 for(let i of order)drawKnight(fighters[i]);
 drawEffects();pop();fightHUD();controlsUI();if(panel)instructions();sew()
}
function frame(now){
 if(document.hidden)return;
 if(!previous)previous=now;
 acc+=min(.1,max(0,(now-previous)/1000));previous=now;
 const hz=1/120;
 while(acc>=hz){step(hz);acc-=hz}
 let rate=mode==='fight'||mode==='fall'?60:reduced.matches?6:30;
 if(now-lastPaint>=1000/rate-1){draw();lastPaint=now}
 if(!panel)spinId=requestAnimationFrame(frame)
}
function restart(){
 cancelAnimationFrame(spinId);previous=0;lastPaint=0;acc=0;spinId=requestAnimationFrame(frame)
}
function clearPresses(){pointers.clear();held.clear();lastTap=[{},{}]}
function releaseAll(){clearPresses();for(let a of fighters)a.hold=controls()}
function menu(v){
 releaseAll();panel=v;cancelAnimationFrame(spinId);
 if(panel)say(panel==='pause'?'Paused. Enter resumes. Escape returns to the menu.':'Press Enter to continue.');
 else{say('Ready');restart()}
 draw()
}
function accept(){
 wake();
 if(panel==='versus'){beginFight(true);restart()}
 else if(panel){menu('')}
 else if(mode==='select'){beginFight();restart()}
 else if(mode==='result')proceed()
}
const solo={KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',KeyJ:'strike',KeyK:'guard',KeyF:'strike',KeyG:'guard',Space:'guard'};
function mapping(code){
 if(!solo[code])return null;
 let i=two&&(/^(Arrow|Key[JK])/.test(code))?1:0;
 return [i,solo[code]]
}
function press(i,k){
 let a=fighters[i],h=a.hold;
 if(k==='left'||k==='right'){
  if(!h[k]&&world-(lastTap[i][k]??-1)<.224){queueMove(a,'dash',k==='left'?-1:1);lastTap[i][k]=-1}
  else lastTap[i][k]=world;
  h[k]=true
 }else if(k==='guard'){h.guard=true;allowGuard(a)}
 else if(k==='strike')strike(a)
}
function release(i,k){
 if(!['guard','left','right'].includes(k))return;
 if(!i&&Array.from(pointers.values()).includes(k))return;
 for(let code of held){let m=mapping(code);if(m&&m[0]===i&&m[1]===k)return}
 fighters[i].hold[k]=false
}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 let c=e.code;
 if(!solo[c]&&!['Enter','Escape','KeyM','KeyP','Slash','Digit2'].includes(c))return;
 e.preventDefault();if(e.repeat||held.has(c))return;
 wake();
 if(c==='KeyM'){soundSwitch();draw();return}
 if(c==='Escape'||c==='KeyP'||c==='Slash'){
  if(panel&&c==='Escape'&&panel!=='help'){goHome();restart()}
  else if(panel)menu('');
  else if(mode==='select')menu('help');else if(mode==='fight')menu('pause');else if(mode==='result'){goHome();restart()}
  return
 }
 if(c==='Digit2'&&mode==='select'&&!panel){menu('versus');return}
 if(panel||mode==='result'||c==='Enter'){if(c==='Enter'||c==='Space')accept();return}
 if(!solo[c])return;
 touchMode=false;
 if(mode==='select')accept();
 if(mode!=='fight')return;
 held.add(c);press(...mapping(c))
});
addEventListener('keyup',e=>{held.delete(e.code);let k=mapping(e.code);if(k)release(...k)});
function padMap(){
 let y=H-(portrait?57:43),r=portrait?23:20,inset=portrait?31:40,gap=portrait?53:56;
 return [['left',inset,y,r],['right',inset+gap,y,r],['guard',W-inset-gap,y,r],['strike',W-inset,y,r]]
}
function cursor(ev){
 let b=canvas.getBoundingClientRect();return [(ev.clientX-b.left)*W/b.width,(ev.clientY-b.top)*H/b.height]
}
function padAt(x,y){
 let p=padMap().map(([k,u,v,r])=>[k,Math.hypot(x-u,y-v),r]).sort((a,b)=>a[1]-b[1])[0];
 return p[1]<p[2]+10?p[0]:null
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button>0)return;
 e.preventDefault();wake();
 let [x,y]=cursor(e);
 if(panel){
  if(panel==='help')menu('');
  else if(y>H/2+54&&y<H/2+99){
   if(x<C)accept();else{goHome();restart()}
  }
  return
 }
 let [sx,sy,hx]=toolPos();
 if(abs(y-sy)<19&&abs(x-sx)<18){soundSwitch();draw();return}
 if(abs(y-sy)<19&&abs(x-hx)<18){
  if(mode==='fight')menu('pause');else if(mode==='select')menu('help');else if(mode==='result'){goHome();restart()}
  return
 }
 if(mode==='select'){
  if(y>menuY()-17&&y<menuY()+17&&x>C+7&&x<C+140){menu('versus');return}
  touchMode=e.pointerType!=='mouse'||!matchMedia('(pointer:fine)').matches;
  accept();return
 }
 if(mode==='result'){accept();return}
 if(mode!=='fight'||two)return;
 if(!touchMode){if(y<H-78&&e.pointerType==='mouse')return;touchMode=true;draw()}
 let k=padAt(x,y);
 if(!k)return;
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,k);press(0,k)
});
canvas.addEventListener('pointermove',e=>{
 let old=pointers.get(e.pointerId);if(!old)return;
 let k=padAt(...cursor(e));if(k===old||!k)return;
 pointers.set(e.pointerId,k);
 if(old==='guard'&&k==='strike'){
  // A single thumb can roll straight from the raised shield to Strike.
  press(0,k);release(0,old)
 }else{release(0,old);press(0,k)}
});
function lift(e){
 let k=pointers.get(e.pointerId);if(k){pointers.delete(e.pointerId);release(0,k)}
}
for(let key of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(key,lift);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function background(){
 releaseAll();if(mode==='fight'&&!panel)menu('pause')
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(spinId);background()}else restart()});
addEventListener('blur',background);
let sizeId;addEventListener('resize',()=>{clearTimeout(sizeId);sizeId=setTimeout(()=>{fit();draw();restart()},75)});
fit();resetBout();draw();restart()
