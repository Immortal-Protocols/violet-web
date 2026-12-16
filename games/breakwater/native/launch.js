const screenCanvas=new PixelCanvas();
const soundNames=['round','fight','ko','jump','swing','charge','bolt','block','heavy','hit'];
const game=new Game(screenCanvas,{onSound:cue=>nativeSound(soundNames.indexOf(cue))});
const keyNames=['left','right','up','down','punch','kick','special'];
const nativeKeys=(key,pressed)=>game.input(keyNames[key],!!pressed);
const nativeMode=()=>game.phase==='attract'?0:game.phase==='matchover'?2:1;
globalThis.gameAPI=[
  bench=>game.start({demo:!!bench}),()=>game.step(),nativeKeys,
  paused=>paused?game.pause():game.resume(),()=>game.render(),nativeMode,()=>screenCanvas.id,()=>game.winner
];
