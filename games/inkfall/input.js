let setMutePref=()=>{},toggleFull=()=>{};
function mute(){muted=!muted;InkAudio.setMuted(muted);setMutePref(muted);if(!muted)sound('ui')}
function activate(id) {
 keyboardIndex=-1;
 if(id==='mute'){mute();return}
 if(id==='full'){toggleFull();return}
 if(id==='start'||id==='again'){start();return}
 if(id==='replay'&&historyFrames.length){beginReplay();return}
 if(mode==='replay'){filmAction(id);return}
 if(id==='pause')pause();
 if(id==='book')showBook();
 if(id==='next'||id==='prev')bookPage=(bookPage+(id==='next'?1:2))%3;
 if(id==='close')change(returnMode);
 if(id==='resume')resume();
 if(id==='title')title();
 sound('ui',.62)
}
function findHit(x,y){
 let dx=Infinity,hit=null;
 for(let b of buttons)if(Math.abs(x-b.x)<b.w/2&&Math.abs(y-b.y)<b.h/2){
   let d=Math.abs(x-b.x)+Math.abs(y-b.y);
   if(d<dx){dx=d;hit=b}
 }
 return hit
}
function press(x,y,id=1) {
 if(pausedAway)return;
 let hit=findHit(x,y),key=hit?.id;
 if(mode==='replay'){
    if(panelUI&&!buttons.length)return;
    if(key==='scrub'){contacts.set(id,{key});seek(x)}
    else if(key)activate(key);
    else panelUI=!panelUI;
    return
 }
 if(mode!=='play'||['pause','full','mute','book'].includes(key)){
   if(key)activate(key);
   return
 }
 if(!key&&x<W*.36&&touchMode)key='pad';
 if(!key)key='light';
 if(key==='pad'&&!touchMode)key=x<hit.x?'left':'right';
 contacts.set(id,{key,x,y,up:false});
 if(key==='pad')move(x,y,id);else command(key)
}
function move(x,y,id=1) {
 let c=contacts.get(id);
 if(c?.key==='scrub'){seek(x);return}
 if(c?.key!=='pad')return;
 pad.x=clamp((x-175)/88,-1,1);pad.y=clamp((y-630)/88,-1,1);
 if(pad.y<-.65&&!c.up){command('jump');c.up=true}
 if(pad.y>-.48)c.up=false
}
function release(id=1) {
 if(contacts.get(id)?.key==='pad'){pad.x=pad.y=0}
 contacts.delete(id)
}
const KEYMAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump',KeyS:'down',ArrowDown:'down',KeyJ:'light',KeyZ:'light',KeyK:'dash',KeyX:'dash',ShiftLeft:'dash',ShiftRight:'dash',KeyL:'heavy',KeyC:'heavy',KeyI:'special',KeyV:'special',KeyE:'special'};
function inputKey(code,down=true,repeat=false,shift=false) {
 let k=KEYMAP[code];
 if(!down){keys.delete(k);return}
 if(repeat||pausedAway)return;
 if(code==='KeyM')return mute();
 if(code==='KeyF')return toggleFull();
 if(mode==='replay'){
   if(['Space','Enter'].includes(code))filmAction('roll');
   if(['Escape','KeyP','KeyR'].includes(code))filmAction('exit');
   if(code==='ArrowLeft'||code==='ArrowRight')filmAction(code==='ArrowRight'?'later':'earlier');
   if(code==='KeyH')panelUI=!panelUI;
   if(code==='KeyS'&&savePanel)savePanel();
   return
 }
 if(code==='KeyR'&&(mode==='pause'||mode==='over')&&historyFrames.length)return beginReplay();
 if(code==='KeyH'){if(mode==='guide')return activate('close');return activate('book')}
 if(mode!=='play'&&code==='Tab'){
   keyboardIndex=(keyboardIndex+(shift?-1:1)+buttons.length)%buttons.length;return
 }
 if(keyboardIndex>=0&&(code==='Space'||code==='Enter'))return activate(buttons[keyboardIndex]?.id);
 if(mode==='guide'){
   if(code==='ArrowRight')return activate('next');
   if(code==='ArrowLeft')return activate('prev');
   if(['Escape','Space','Enter','KeyP'].includes(code))return activate('close');
   return
 }
 if(mode==='play'){
   if(code==='Escape'||code==='KeyP')return pause();
   if(k){keys.add(k);command(k)}
 }else if(mode==='pause'){
   if(['Escape','Space','KeyP','Enter'].includes(code))resume();
 }else if(code==='Space'||code==='Enter'||k==='light'||code==='KeyR')start()
}
