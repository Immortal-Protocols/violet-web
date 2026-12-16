const wwCanvas=new PixelCanvas();
const keyNames=['left','right','up','down','lp','mp','hp','lk','mk','hk','coin','start','pause'];
let wwGame=new WWGame(wwCanvas,{onSound(cue){nativeFx(wwIndex(wwSoundName(cue,wwGame)));}});
const nativePhase=()=>wwGame.phase==='attract'?0:wwGame.phase==='select'?1:wwGame.phase==='paused'?3:2;
const nativeScreens=['attract','select','versus','intro','fight','roundover','victory','bonus','continue','gameover','ending','paused'];
globalThis.gameAPI=[
 ()=>{wwGame.step();return wwScene(wwGame);},()=>wwGame.render(),(k,on)=>{
   if(k===11&&on&&!wwGame.credits&&['attract','continue'].includes(wwGame.phase)){
     wwGame.key('coin',true);wwGame.key('coin',false);
   }
   wwGame.key(keyNames[k],!!on);
 },
 nativePhase,()=>wwCanvas.id,(x,y)=>wwGame.tap(x,y),i=>wwGame.choose(WWGame.roster[i]),()=>wwGame.demoMode(),()=>nativeScreens.indexOf(wwGame.phase)
];
