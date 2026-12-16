// A bounded LRU of transparent cels. Every bitmap originates in our drawing pass.
const board=document.getElementById('game'),ctx=board.getContext('2d',{alpha:false});
const atlas=new Map();let areaUsed=0,unit=1,res=1,turn=false,dirty=true;
const tiny=navigator.maxTouchPoints>0,limit=tiny?11500000:20500000;
function bake(key,w,h,x,y,render,scale=res) {
 let p=atlas.get(key);
 if(p){atlas.delete(key);atlas.set(key,p);return p}
 p=document.createElement('canvas');p.width=Math.ceil(w*scale);p.height=Math.ceil(h*scale);
 let g=p.getContext('2d');g.scale(scale,scale);g.translate(x,y);render(g);
 areaUsed+=p.width*p.height;
 while(areaUsed>limit&&atlas.size){
   let [id,old]=atlas.entries().next().value;areaUsed-=old.width*old.height;
   old.width=old.height=1;atlas.delete(id)
 }
 atlas.set(key,p);return p
}
function place(g,p,x,y,face,z,a,b,ww,hh) {
 g.save();g.translate(x,y);g.scale(face*z,z);
 g.drawImage(p,-a,-b,ww,hh);g.restore()
}
function hero(g,x,y,face,z,name,exposure=0) {
 const p=bake('h'+name+exposure,780,632,342,575,c=>drawHero(c,name,exposure));
 place(g,p,x,y,face,z,342,575,780,632)
}
function shadow(g,x,y,face,z,pose,frame=0,kind=0,seed=1) {
 if(pose==='idle')frame-=frame%3;
 if(pose==='stagger')frame-=frame%2;
 const p=bake('s'+pose+frame+'-'+kind+'-'+seed,717,564,294,516,c=>drawShadow(c,pose,frame,kind,seed));
 place(g,p,x,y,face,z,294,516,717,564)
}
function scenery(g) {
 let p=bake('page'+W,W+100,900,50,50,c=>background(c,W,556),Math.min(1.5,res));
 g.drawImage(p,-50,-50,W+100,900)
}
function logo(g,x,y,s) {
 let p=bake('titling',770,290,66,114,c=>titleInk(c,0,0,1),1.5);
 place(g,p,x,y,1,s,66,114,770,290)
}
function resize(){
 const w=innerWidth,h=innerHeight;
 turn=w<h;
 const dw=turn?h:w,dh=turn?w:h,old=W;
 W=Math.round(clamp(dw/dh,1.48,2.58)*800);
 unit=Math.min(dw/W,dh/800);
 if(foes&&W!==old){
   for(let o of [boy,...foes,...marks,...fx])o.x*=W/old
 }
 const k=Math.min(1.86,unit*(devicePixelRatio||1),Math.sqrt(3800000/(W*800)));
 board.width=Math.round(W*k);board.height=Math.round(800*k);
 board.style.width=W*unit+'px';board.style.height=800*unit+'px';
 board.style.transform='translate(-50%,-50%)'+(turn?' rotate(90deg)':'');
 res=Math.max(.75,Math.min(k,1.3));
 for(let p of atlas.values()){p.width=p.height=1}atlas.clear();areaUsed=0;
 full=!!(document.fullscreenElement||document.webkitFullscreenElement);dirty=true;paint()
}
function paint(){
 ctx.setTransform(board.width/W,0,0,board.height/800,0,0);drawScreen(ctx);
 board.style.cursor=pointerX>=0&&findHit(pointerX,pointerY)?'pointer':'default'
}
function storage(name,value){
 try{
   let key='violet.inkfall.'+name;
   if(value!==undefined)localStorage.setItem(key,String(value));return localStorage.getItem(key)
 }catch(_){return null}
}
readBest=()=>Number(storage('best'))||0;
writeBest=n=>storage('best',n);
setMutePref=on=>storage('muted',+on);
best=readBest();muted=storage('muted')==='1';InkAudio.setMuted(muted);
window.violetSound?.bind(()=>!muted,mute);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
reduced=motion.matches;
motion.addEventListener?.('change',()=>{reduced=motion.matches;dirty=true});
touchMode=tiny||matchMedia('(pointer: coarse)').matches||window.parent!==window;
canFull=window.parent===window&&!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
toggleFull=async()=>{
 if(!canFull)return;
 try{
   if(full)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else{let el=document.documentElement;await(el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
 }catch(_){}
 resize()
};
function coords(e){
 let r=board.getBoundingClientRect();
 return turn?[(e.clientY-r.top)*W/r.height,(r.right-e.clientX)*800/r.width]:
    [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*800/r.height]
}
board.addEventListener('pointerdown',e=>{
 e.preventDefault();InkAudio.unlock();
 if(e.pointerType==='touch'&&!touchMode){touchMode=true;paint()}else if(!buttons.length)paint()
 board.setPointerCapture(e.pointerId);
 keyboardIndex=-1;pointerX=pointerY=-100;
 let [x,y]=coords(e);
 if(mode==='play'&&e.button===2){contacts.set(e.pointerId,{key:'heavy'});command('heavy')}
 else press(x,y,e.pointerId);
 dirty=true
});
board.addEventListener('pointermove',e=>{
 let [x,y]=coords(e);
 if(e.pointerType!=='touch'){pointerX=x;pointerY=y;keyboardIndex=-1}
 move(x,y,e.pointerId);dirty=true
});
for(let name of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(name,e=>{release(e.pointerId);dirty=true});
board.addEventListener('pointerleave',()=>{pointerX=pointerY=-100;dirty=true});
board.addEventListener('contextmenu',e=>e.preventDefault());
function keyEvent(e){
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(!(KEYMAP[e.code]||['KeyM','KeyH','KeyR','KeyF','KeyP','Escape','Enter','Tab'].includes(e.code)))return;
 e.preventDefault?.();
 if(e.type==='keydown'&&!e.repeat){InkAudio.unlock();pointerX=pointerY=-100}
 inputKey(e.code,e.type==='keydown',e.repeat,e.shiftKey);dirty=true
}
addEventListener('keydown',keyEvent);addEventListener('keyup',keyEvent);
let hiddenByParent=false;
function visibility(){
 pausedAway=document.hidden||hiddenByParent;
 if(pausedAway){clearInputs();pause()}
 InkAudio.pause(pausedAway||mode==='pause'||mode==='guide'||mode==='replay');dirty=true
}
addEventListener('message',e=>{
 if(parent===window||e.source!==parent||!e.data)return;
 if(e.data.type==='violet:inkfall-visibility'){hiddenByParent=!e.data.active;visibility()}

});
document.addEventListener('visibilitychange',visibility);
addEventListener('blur',()=>{clearInputs();pause();dirty=true});
addEventListener('resize',resize);document.addEventListener('fullscreenchange',resize);
let last=0,painted=-100,previous='';
function loop(time){
 let dt=last?Math.min(.1,(time-last)/1000):0;last=time;
 if(!pausedAway){
   step(dt);
   if(dirty||previous!==mode||(mode==='play'||mode==='replay'&&runningFilm)&&time-painted>1000/62||mode==='title'&&!reduced&&time-painted>=120){
     paint();painted=time;previous=mode;dirty=false
   }
 }
 requestAnimationFrame(loop)
}
if(parent===window)savePanel=()=>{
 let c=document.createElement('canvas');c.width=Math.round(W*1.6);c.height=1280;
 let g=c.getContext('2d');g.scale(1.6,1.6);replayFrame(g);border(g);
 c.toBlob(blob=>{
   if(!blob)return;
   let url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='Inkfall-'+(frameAt+1)+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
 })
};
window.Inkfall={step,paint,press,move,release,resize,pause};
resize();requestAnimationFrame(loop)
