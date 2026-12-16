// The handset has a landscape screen and a hardware mono output. All voices
// were synthesized from audio.js by bake.cjs, avoiding Web Audio at runtime.
globalThis.innerWidth=nativeWidth();
globalThis.innerHeight=nativeHeight();
globalThis.matchMedia=()=>({matches:false});
globalThis.InkAudio=(()=>{
  let muted=false,paused=false,active=false,playing=false,rnd=1337;
  const last=Object.create(null);
  function sync(){
    if(muted || paused) { nativeFx(-1,0,0); active=false;return; }
    if(active!==playing)nativeFx(playing?inkAtlas.cues.bed[0]:-2,1,1);
    active=playing;
  }
  return {
    unlock(){},
    setMuted(b){muted=!!b;sync()},
    pause(b){paused=!!b;sync()},
    play(name,intensity=1) {
      if(name==='start'||name==='wave'||name==='over'){playing=name!=='over';sync()}
      if(paused||muted||intensity<=0||!inkAtlas.cues[name])return;
      const [id,gap,pitch]=inkAtlas.cues[name];
      const t=typeof now==='number'?now*1000:nativeNowMs();
      if(t-(last[name]??-5000)<gap)return;
      last[name]=t;
      rnd=Math.imul(rnd,1664525)+1013904223>>>0;
      nativeFx(id,Math.min(1.32,intensity),1+pitch*(rnd/2147483648-1));
    }
  };
})();
