function message(title,body,button){
 $('cover').hidden=false;$('ui').inert=true;
 $('headline').textContent=title;$('body').textContent=body;
 $('accept').textContent=button;$('reset').textContent=mode==='pause'?'Start over':'Back';
 $('accept').focus()
}
function dismiss(){
 $('cover').hidden=true;$('ui').inert=false;
 document.activeElement?.blur();prev=performance.now()
}
function start(){
 dismiss();unlock();mode='play';$('ui').classList.remove('ready');$('pause').hidden=false;
 $('prompt').textContent='';$('cue').textContent='';freeze=unspent=0;
 begin();refresh=true
}
function pause(){
 if(mode==='pause'){dismiss();mode='play';return}
 if(mode!=='play')return;
 mode='pause';message('Paused',instructions(),'Resume')
}
function opening(){
 dismiss();mode='ready';$('ui').classList.add('ready');$('pause').hidden=true;
 $('cue').textContent='';ready();erase()
}
function press(right){
 unlock();
 if(mode==='ready'){start();first(right)}
 else if(mode==='play')action(right?1:0)
}
$('pause').onclick=pause;
$('accept').onclick=()=>mode==='pause'?pause():start();
$('reset').onclick=opening;
$('sound').onclick=()=>{
 enabled=!enabled;
 $('sound').setAttribute('aria-label',enabled?'Mute':'Unmute');
 $('wave').setAttribute('d',enabled?'M16 9q3 3 0 6m3-9q5 6 0 12':'M16 9l6 6m-6 0 6-6');
 if(enabled){unlock();tone(440,550)}
};
window.violetSound?.bind(()=>enabled,()=>$('sound').onclick());
$('full').hidden=!document.fullscreenEnabled&&!document.webkitFullscreenEnabled;
$('full').onclick=async()=>{
 try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
 }catch{$('full').hidden=true}
};
function motionLabel(){
 const label=(motion?'Pause':'Resume')+' fog motion';
 $('motion').title=label+' (G)';
 $('motion').setAttribute('aria-label',label);
 $('still').style.display=motion?'none':'block'
}
motionLabel();
$('motion').onclick=()=>{
 motion=!motion;motionLabel();refresh=true;
 try{localStorage.setItem('fogfight.motion',motion?'1':'0')}catch{}
};
function pos(e){
 let k=min(innerWidth,innerHeight);
 return [e.clientX/k,(innerHeight-e.clientY)/k]
}
canvas.onpointerdown=e=>{
 if(e.button!==0)return;
 e.preventDefault();canvas.setPointerCapture(e.pointerId);
 const right=e.clientX>innerWidth*.5;
 if(mode==='play')press(right);
 pen={xy:pos(e),right,id:e.pointerId,waiting:mode==='ready',drag:false}
};
canvas.onpointermove=e=>{
 if(!pen||pen.id!==e.pointerId||mode==='pause'||mode==='end')return;
 const xy=pos(e);
 if(hypot(xy[0]-pen.xy[0],xy[1]-pen.xy[1])<(pen.drag?.002:.016))return;
 pen.drag=true;
 if(segments.length<8)segments.push([...pen.xy,...xy]);
 else segments[7]=[segments[7][0],segments[7][1],...xy];
 pen.xy=xy;lastStroke=clock;refresh=true
};
canvas.onpointerup=e=>{
 if(pen?.id!==e.pointerId)return;
 if(pen.waiting&&!pen.drag&&mode==='ready')press(pen.right);
 pen=null
};
canvas.onpointercancel=e=>{if(pen?.id===e.pointerId)pen=null};
// A pointer choice should not capture the next Space strike. Preserve tab focus
// for players who selected a button with their keyboard.
$('ui').addEventListener('click',event=>{
 if(event.detail>0)event.target.closest('button')?.blur()
});
onkeydown=e=>{
 if(e.repeat||e.metaKey||e.altKey||e.ctrlKey)return;
 let k=e.key.toLowerCase();
 if((k===' '||k==='enter')&&document.activeElement?.matches('button:focus-visible'))return;
 if(k==='p'||k==='escape')pause();
 else if(k==='g')$('motion').click();
 else if(k==='m')$('sound').click();
 else if(k==='f')$('full').click();
 else if([' ','arrowup','a','l','enter'].includes(k)){
  if(mode==='end'||mode==='pause')$('accept').click();
  else press(k==='l')
 }else return;
 e.preventDefault()
};
onblur=()=>{if(mode==='play')pause()};
document.onvisibilitychange=()=>{if(document.hidden&&mode==='play')pause()};
onresize=resize;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(mode==='play')pause()});
canvas.addEventListener('webglcontextrestored',setup);
function run(now){
 let delta=min(.09,max(0,(now-prev)/1000));prev=now;
 if(mode==='play'||mode==='ready'){
  clock+=delta;adapt(delta);
  if(mode==='play'){
   unspent+=delta;
   while(unspent>=1/120&&mode==='play'){
    if(freeze>0)freeze-=1/120;else tick(1/120);
    unspent-=1/120
   }
   hud()
  }
  if(mode==='play'||refresh||((motion||clock-lastStroke<3.1)&&clock-lastFrame>=1/31))draw()
 }else if(refresh)draw();
 requestAnimationFrame(run)
}
try{setup();opening();requestAnimationFrame(run)}
catch(e){console.error(e);$('cover').hidden=false;$('headline').textContent='WebGL 2 required';$('body').textContent='Open this game in a browser with hardware acceleration enabled.';$('reset').hidden=$('accept').hidden=true}
