(()=>{
  'use strict';
  const byId=id=>document.getElementById(id);
  const canvas=byId('arena');
  let audio,master,bank,track,trackIndex=-1,muted=false;
  const clips=new Map();
  const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
  const adjust=[-1,-1,-1,-1,2,4,6,8];
  const isInk=!!window.WWVariant;
  const inkCfgApi=isInk?window.WWInkConfig:null;
  const MASTER_GAIN=isInk?0.88:0.76;
  const SFX_MUTE_KEY='ink_sfx_muted',MUSIC_MUTE_KEY='ink_music_muted';
  let sfxMuted=false,musicMuted=false;
  let inkMasterVol=MASTER_GAIN,inkSfxVol=1.0,inkMusicVol=0.85;
  if(isInk){
    try{
      const audioCfg=inkCfgApi?.get?.('audio');
      if(audioCfg){
        if(Number.isFinite(audioCfg.master))inkMasterVol=Math.max(0,Math.min(1,audioCfg.master));
        if(Number.isFinite(audioCfg.sfx))inkSfxVol=Math.max(0,Math.min(1,audioCfg.sfx));
        if(Number.isFinite(audioCfg.music))inkMusicVol=Math.max(0,Math.min(1,audioCfg.music));
        sfxMuted=!!audioCfg.sfxMuted;
        musicMuted=!!audioCfg.musicMuted;
      }else{
        sfxMuted=localStorage.getItem(SFX_MUTE_KEY)==='1';
        musicMuted=localStorage.getItem(MUSIC_MUTE_KEY)==='1';
      }
    }catch{}
  }

  // ---- STUDIO FOLEY REAL-SAMPLE AUDIO ENGINE (Ink Circuit v2 — 44.1kHz Hollywood Audio) ----
  const foleyBank=isInk&&window.WW_SFX_BANK&&window.WW_SFX_BANK.clips?window.WW_SFX_BANK:null;
  const foleyEntries=foleyBank?Object.entries(foleyBank.clips):[];
  const hasFoleyBank=foleyEntries.length>0;
  const foleyGroups=new Map(),foleyRR=new Map(),foleyBuffers=new Map(),foleyDecodePromises=new Map(),foleyUriMap=new Map(foleyEntries);
  const foleyErrors=[],foleyHistory=[];
  let foleyDecodedCount=0,foleyTotalCount=foleyEntries.length,foleyReady=false,foleyReadyPromise=null;
  let foleyPlayCount=0,foleyCueCount=0,foleyLastCue='',foleyLastPlayed='',foleyLastLayers=[],foleyLastPan=0,foleyLastRate=1;
  let lastKoBoomTime=-10;
  let sfxBus=null,bgmBus=null,bgmDuckGain=null,warmEQ=null,masterComp=null;
  let bgmSource=null,bgmBuffer=null,bgmPhaseGain=0,bgmDuckCount=0;
  for(const [id] of foleyEntries){
    const m=id.match(/^(.+)_(\d+)$/);
    if(m){
      const base=m[1];
      if(!foleyGroups.has(base))foleyGroups.set(base,[]);
      foleyGroups.get(base).push(id);
    }
  }
  for(const [base,list] of foleyGroups){
    list.sort((a,b)=>(Number(a.slice(base.length+1))||0)-(Number(b.slice(base.length+1))||0));
  }
  function dataUriToArrayBuffer(uri){
    const comma=uri.indexOf(',');
    const b64=comma>=0?uri.slice(comma+1):uri;
    const bin=atob(b64),len=bin.length,bytes=new Uint8Array(len);
    for(let i=0;i<len;i++)bytes[i]=bin.charCodeAt(i);
    return bytes.buffer;
  }
  function decodeAudioBuf(ctx,ab){
    return new Promise((resolve,reject)=>{
      let settled=false;
      const ok=buf=>{if(!settled){settled=true;resolve(buf);}};
      const fail=err=>{if(!settled){settled=true;reject(err);}};
      try{
        const p=ctx.decodeAudioData(ab,ok,fail);
        if(p&&typeof p.then==='function')p.then(ok,fail);
      }catch(err){fail(err);}
    });
  }
  function decodeSingleFoley(id){
    if(!audio)return Promise.resolve(null);
    const existingBuf=foleyBuffers.get(id);
    if(existingBuf)return Promise.resolve(existingBuf);
    const existingJob=foleyDecodePromises.get(id);
    if(existingJob)return existingJob;
    const uri=foleyUriMap.get(id);
    if(!uri)return Promise.resolve(null);
    const job=Promise.resolve().then(()=>decodeAudioBuf(audio,dataUriToArrayBuffer(uri))).then(buf=>{
      foleyBuffers.set(id,buf);
      foleyDecodedCount++;
      if(id==='bgm_main'||(!bgmBuffer&&id.startsWith('bgm_'))){
        bgmBuffer=buf;
        syncInkBgm();
      }
      return buf;
    }).catch(err=>{
      foleyErrors.push({id,error:String(err&&err.message?err.message:err)});
      return null;
    });
    foleyDecodePromises.set(id,job);
    return job;
  }
  function decodeFoleyBank(){
    if(!hasFoleyBank||!audio||foleyReadyPromise)return foleyReadyPromise;
    const prio=id=>id.startsWith('ui_')||id==='sketch_flip'||id==='ring_bell'?0:id.startsWith('bgm')?2:1;
    const ordered=foleyEntries.slice().sort((a,b)=>prio(a[0])-prio(b[0]));
    // Decode in small macrotask-yielded batches (6 SFX clips / 1 BGM clip per tick) so frame 0 NEVER stalls!
    foleyReadyPromise=new Promise(resolve=>{
      const jobs=[];
      let cursor=0;
      const pump=()=>{
        let count=0;
        while(cursor<ordered.length&&count<6){
          const id=ordered[cursor][0];
          const isBgm=id.startsWith('bgm');
          if(isBgm&&count>0)break;
          cursor++;
          jobs.push(decodeSingleFoley(id));
          count++;
          if(isBgm)break;
        }
        if(cursor<ordered.length){
          setTimeout(pump,0);
        }else{
          Promise.all(jobs).then(()=>{
            foleyReady=foleyTotalCount>0&&foleyDecodedCount===foleyTotalCount&&foleyErrors.length===0;
            syncInkBgm();
            resolve(wwAudioDiag.getStats());
          });
        }
      };
      setTimeout(pump,0);
    });
    return foleyReadyPromise;
  }
  function desiredInkBgmGain(){
    if(musicMuted||inkMusicVol<=0.001||!game||game.phase==='paused'||game.phase==='gameover')return 0;
    const scale=inkMusicVol/0.85;
    if(game.phase==='fight'||game.phase==='bonus'||game.phase==='intro')return Math.min(0.45,0.30*scale);
    if(game.phase==='attract'||game.phase==='select'||game.phase==='versus'||game.phase==='stageSelect'||game.phase==='levelSelect'||game.phase==='circuitMap')return Math.min(0.36,0.22*scale);
    return Math.min(0.32,0.19*scale);
  }
  function syncInkMasterSfxGains(){
    if(!isInk||!audio)return;
    const now=audio.currentTime;
    const targetM=Math.max(0,Math.min(1,inkMasterVol));
    const targetS=sfxMuted?0:Math.max(0,Math.min(1,inkSfxVol));
    if(master){
      if(audio.state==='running'){
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value,now);
        master.gain.linearRampToValueAtTime(targetM,now+0.01);
      }else master.gain.value=targetM;
    }
    if(sfxBus){
      if(audio.state==='running'){
        sfxBus.gain.cancelScheduledValues(now);
        sfxBus.gain.setValueAtTime(sfxBus.gain.value,now);
        sfxBus.gain.linearRampToValueAtTime(targetS,now+0.01);
      }else sfxBus.gain.value=targetS;
    }
    if(hasFoleyBank)syncInkBgm();
  }
  function syncInkBgm(){
    if(!isInk||!hasFoleyBank||!audio||!bgmBus||!bgmDuckGain||!bgmBuffer||audio.state!=='running')return;
    const target=desiredInkBgmGain();
    if(target>0&&bgmSource&&Math.abs(target-bgmPhaseGain)<=0.005)return;
    if(target<=0&&!bgmSource)return;
    const now=audio.currentTime;
    if(target>0){
      if(!bgmSource){
        const src=audio.createBufferSource();
        src.buffer=bgmBuffer;
        src.loop=true;
        src.connect(bgmDuckGain);
        bgmBus.gain.cancelScheduledValues(now);
        bgmBus.gain.setValueAtTime(0.0001,now);
        bgmBus.gain.linearRampToValueAtTime(target,now+0.12);
        src.onended=()=>{if(bgmSource===src)bgmSource=null;try{src.disconnect();}catch{}};
        src.start(now);
        bgmSource=src;
        bgmPhaseGain=target;
      }else{
        bgmBus.gain.setTargetAtTime(target,now,0.08);
        bgmPhaseGain=target;
      }
    }else if(bgmSource){
      const old=bgmSource;bgmSource=null;bgmPhaseGain=0;
      bgmBus.gain.cancelScheduledValues(now);
      bgmBus.gain.setValueAtTime(Math.max(0.0001,bgmBus.gain.value),now);
      bgmBus.gain.linearRampToValueAtTime(0.0001,now+0.05);
      try{old.stop(now+0.055);}catch{}
    }
  }
  function duckBgm(db=-7,holdMs=160){
    if(!audio||!bgmDuckGain||!bgmSource)return;
    const now=audio.currentTime;
    const minGain=Math.pow(10,db/20);
    const dur=Math.max(0.08,holdMs/1000);
    bgmDuckGain.gain.cancelScheduledValues(now);
    bgmDuckGain.gain.setValueAtTime(Math.max(0.05,bgmDuckGain.gain.value),now);
    bgmDuckGain.gain.linearRampToValueAtTime(minGain,now+0.012);
    bgmDuckGain.gain.setValueAtTime(minGain,now+0.012+dur*0.42);
    bgmDuckGain.gain.exponentialRampToValueAtTime(1.0,now+dur);
    bgmDuckCount++;
  }
  function resolveFoleyClip(nameOrList){
    const candidates=Array.isArray(nameOrList)?nameOrList:[nameOrList];
    for(const cand of candidates){
      if(!cand)continue;
      const grp=foleyGroups.get(cand);
      if(grp&&grp.length){
        const idx=foleyRR.get(cand)||0;
        foleyRR.set(cand,(idx+1)%grp.length);
        return grp[idx];
      }
      if(foleyBank&&Object.prototype.hasOwnProperty.call(foleyBank.clips,cand))return cand;
    }
    return null;
  }
  function panFromMeta(meta){
    let x=null;
    if(meta&&typeof meta.x==='number')x=meta.x;
    else if(meta&&meta.f&&typeof meta.f.x==='number')x=meta.f.x;
    else if(meta&&meta.b&&typeof meta.b.x==='number')x=meta.b.x;
    else if(meta&&meta.a&&typeof meta.a.x==='number')x=meta.a.x;
    if(x===null||!Number.isFinite(x))return 0;
    return Math.max(-0.45,Math.min(0.45,((x/384)*2-1)*0.45));
  }
  function playFoleyLayer(cue,nameOrList,opts={},layersOut=null){
    if(!audio||sfxMuted||!sfxBus||!hasFoleyBank)return null;
    const clipId=resolveFoleyClip(nameOrList);
    if(!clipId)return null;
    const gainBase=opts.gain??0.85;
    const rateBase=opts.rate??1.0;
    const spread=opts.spread??0.045;
    const gainSpread=opts.gainSpread??0.05;
    const pan=Math.max(-0.45,Math.min(0.45,opts.pan??0));
    const delayMs=Math.max(0,opts.delayMs??0);
    const finalRate=Math.max(0.55,Math.min(1.55,rateBase*(1+(Math.random()*2-1)*spread)));
    const finalGain=Math.max(0.01,Math.min(1.35,gainBase*(1+(Math.random()*2-1)*gainSpread)));
    const schedule=buf=>{
      if(!audio||sfxMuted||!sfxBus||!buf)return;
      const startTime=audio.currentTime+delayMs/1000;
      const src=audio.createBufferSource();
      src.buffer=buf;
      src.playbackRate.setValueAtTime(finalRate,startTime);
      const g=audio.createGain();
      g.gain.setValueAtTime(finalGain,startTime);
      if(audio.createStereoPanner){
        const p=audio.createStereoPanner();
        p.pan.setValueAtTime(pan,startTime);
        src.connect(g);g.connect(p);p.connect(sfxBus);
        src.onended=()=>{try{src.disconnect();g.disconnect();p.disconnect();}catch{}};
      }else{
        src.connect(g);g.connect(sfxBus);
        src.onended=()=>{try{src.disconnect();g.disconnect();}catch{}};
      }
      src.start(startTime);
      foleyPlayCount++;
      foleyLastPlayed=clipId;
      foleyLastPan=Number(pan.toFixed(3));
      foleyLastRate=Number(finalRate.toFixed(3));
      const rec={cue,clip:clipId,gain:Number(finalGain.toFixed(3)),rate:foleyLastRate,pan:foleyLastPan,delayMs:Math.round(delayMs),t:Math.round(performance.now())};
      foleyHistory.push(rec);
      if(foleyHistory.length>60)foleyHistory.shift();
      if(layersOut)layersOut.push(rec);
    };
    const buf=foleyBuffers.get(clipId);
    if(buf){schedule(buf);return clipId;}
    const pending=foleyDecodePromises.get(clipId)||decodeSingleFoley(clipId);
    if(pending){
      const queuedAt=performance.now();
      pending.then(decoded=>{if(decoded&&performance.now()-queuedAt<220)schedule(decoded);});
    }
    return clipId;
  }
  function unlock(){
    if(!audio){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      audio=new Audio({latencyHint:'interactive'});
      master=audio.createGain();master.gain.value=isInk?inkMasterVol:(muted?0:MASTER_GAIN);
      if(isInk){
        sfxBus=audio.createGain();sfxBus.gain.value=sfxMuted?0:inkSfxVol;
        bgmDuckGain=audio.createGain();bgmDuckGain.gain.value=1.0;
        bgmBus=audio.createGain();bgmBus.gain.value=0.0001;
        bgmDuckGain.connect(bgmBus);
        let tail=master;
        if(audio.createDynamicsCompressor){
          masterComp=audio.createDynamicsCompressor();
          masterComp.threshold.value=-9;masterComp.knee.value=8;masterComp.ratio.value=4.0;masterComp.attack.value=.002;masterComp.release.value=.085;
          masterComp.connect(tail);tail=masterComp;
        }
        if(audio.createBiquadFilter){
          warmEQ=audio.createBiquadFilter();
          warmEQ.type='lowshelf';warmEQ.frequency.value=85;warmEQ.gain.value=1.5;
          warmEQ.connect(tail);tail=warmEQ;
        }
        sfxBus.connect(tail);
        bgmBus.connect(tail);
        master.connect(audio.destination);
        if(hasFoleyBank)decodeFoleyBank();
      }else{
        if(audio.createDynamicsCompressor){
          const comp=audio.createDynamicsCompressor();
          comp.threshold.value=-10;comp.knee.value=12;comp.ratio.value=5;comp.attack.value=.002;comp.release.value=.085;
          master.connect(comp);comp.connect(audio.destination);
        }else{
          master.connect(audio.destination);
        }
        const rawText=byId('ww-audio')?.textContent?.trim()||'';
        if(rawText){
          const raw=atob(rawText);bank=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bank[i]=raw.charCodeAt(i);
        }
      }
    }
    if(audio.state==='suspended'){
      audio.resume().then(()=>{if(isInk&&hasFoleyBank)syncInkBgm();}).catch(()=>{});
    }else if(isInk&&hasFoleyBank){
      syncInkBgm();
    }
  }
  const wwAudioDiag={
    get ready(){return foleyReady;},
    get decodedCount(){return foleyDecodedCount;},
    get totalCount(){return foleyTotalCount;},
    get errorCount(){return foleyErrors.length;},
    get playCount(){return foleyPlayCount;},
    get lastPlayed(){return foleyLastPlayed;},
    get recent(){return foleyHistory.slice();},
    get sfxMuted(){return isInk?sfxMuted:muted;},
    get musicMuted(){return isInk?musicMuted:muted;},
    get muted(){return isInk?(sfxMuted&&musicMuted):muted;},
    get bgmPlaying(){return !!bgmSource&&!musicMuted&&audio?.state==='running';},
    get duckCount(){return bgmDuckCount;},
    get readyPromise(){return foleyReadyPromise||Promise.resolve(wwAudioDiag.getStats());},
    unlock(){unlock();return foleyReadyPromise||Promise.resolve(wwAudioDiag.getStats());},
    setSfxMuted(v){applySfxMute(!!v,true);return wwAudioDiag.getStats();},
    setMusicMuted(v){applyMusicMute(!!v,true);return wwAudioDiag.getStats();},
    setMasterVolume(v){inkMasterVol=Math.max(0,Math.min(1,Number(v)||0));syncInkMasterSfxGains();return wwAudioDiag.getStats();},
    setSfxVolume(v){inkSfxVol=Math.max(0,Math.min(1,Number(v)||0));syncInkMasterSfxGains();return wwAudioDiag.getStats();},
    setMusicVolume(v){inkMusicVol=Math.max(0,Math.min(1,Number(v)||0));syncInkMasterSfxGains();return wwAudioDiag.getStats();},
    getStats(){
      return {
        mode:isInk?(hasFoleyBank?'foley-sample':'fallback-synth'):'classic-adpcm',
        ready:foleyReady,
        contextState:audio?audio.state:'uninitialized',
        decodedCount:foleyDecodedCount,
        totalCount:foleyTotalCount,
        errorCount:foleyErrors.length,
        errors:foleyErrors.slice(),
        playCount:foleyPlayCount,
        cueCount:foleyCueCount,
        lastCue:foleyLastCue,
        lastPlayed:foleyLastPlayed,
        lastLayers:foleyLastLayers.slice(),
        lastPan:foleyLastPan,
        lastRate:foleyLastRate,
        bgmPlaying:!!bgmSource&&!musicMuted&&audio?.state==='running',
        bgmMuted:isInk?musicMuted:muted,
        sfxMuted:isInk?sfxMuted:muted,
        musicMuted:isInk?musicMuted:muted,
        muted:isInk?(sfxMuted&&musicMuted):muted,
        duckCount:bgmDuckCount,
        masterVolume:Number(inkMasterVol.toFixed(3)),
        sfxVolume:Number(inkSfxVol.toFixed(3)),
        musicVolume:Number(inkMusicVol.toFixed(3)),
        sfxGain:sfxBus?Number(sfxBus.gain.value.toFixed(3)):0,
        masterGain:master?Number(master.gain.value.toFixed(3)):0,
        clipIds:foleyEntries.map(([id])=>id),
        recent:foleyHistory.slice(-20)
      };
    }
  };
  window.WWAudio=wwAudioDiag;
  function sample(id){
    if(!bank||!WWAudioSamples[id])return null;
    if(!clips.has(id)){
      const [start,len]=WWAudioSamples[id],buffer=audio.createBuffer(1,len,12000),out=buffer.getChannelData(0);
      let value=0,index=0;
      for(let i=0;i<len;i++){
        const pair=bank[start+(i>>1)],n=i&1?pair&15:pair>>4,step=steps[index];
        const delta=(step>>3)+(n&1?step>>2:0)+(n&2?step>>1:0)+(n&4?step:0);
        value=Math.max(-32768,Math.min(32767,value+(n&8?-delta:delta)));
        index=Math.max(0,Math.min(88,index+adjust[n&7]));out[i]=value/32768;
      }
      clips.set(id,buffer);
    }
    return clips.get(id);
  }
  function play(id,loop,volume){
    if(!audio||!bank||!WWAudioSamples[id])return null;
    const source=audio.createBufferSource(),gain=audio.createGain();
    gain.gain.value=volume;source.buffer=sample(id);source.loop=loop;
    source.connect(gain);gain.connect(master);source.onended=()=>{source.disconnect();gain.disconnect()};
    source.start();return source;
  }
  let bgmTimer=null,bgmStep=0,bgmNext=0,bgmTheme='';
  const midiHz=n=>440*Math.pow(2,(n-69)/12);

  // ---- CUSTOM PROCEDURAL MULTI-TRACK WESTERN / HIP-HOP / DOJO / BOSS BGM ENGINE ----
  const BGM_TRACKS={
    title:{bpm:114,
      bass:[40,0,40,0, 43,0,45,0, 47,0,45,0, 43,0,38,0],
      riff:[52,0,55,59, 64,0,62,59, 57,0,55,52, 50,0,52,0],
      lead:[76,0,0,74, 71,0,67,0, 69,0,71,0, 64,0,0,0],
      kick:[1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
      snare:[0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0],
      hat:[1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,0],style:'western'},
    western:{bpm:136,
      bass:[40,40,0,40, 43,0,45,0, 47,47,0,45, 43,0,40,38],
      riff:[52,55,59,0, 64,0,62,59, 57,59,62,0, 59,55,52,0],
      lead:[76,0,79,76, 74,0,71,0, 72,0,74,71, 69,0,67,0],
      kick:[1,0,0,1, 0,0,1,0, 1,0,1,0, 0,0,1,0],
      snare:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
      hat:[1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],style:'western'},
    hiphop:{bpm:98,
      bass:[36,0,0,36, 0,0,39,0, 41,0,0,39, 0,36,34,0],
      riff:[60,0,0,63, 0,65,0,63, 60,0,67,0, 65,0,63,0],
      lead:[0,0,72,0, 0,75,72,0, 0,0,70,0, 67,0,0,0],
      kick:[1,0,0,0, 0,0,0,1, 1,0,1,0, 0,0,0,0],
      snare:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      hat:[1,0,1,1, 1,0,1,0, 1,1,1,0, 1,0,1,1],style:'hiphop'},
    dojo:{bpm:130,
      bass:[38,0,38,0, 45,0,38,0, 39,0,38,0, 45,0,43,0],
      riff:[62,63,67,0, 69,67,63,62, 62,67,69,70, 69,67,63,0],
      lead:[74,0,75,0, 79,0,81,79, 75,0,74,0, 69,0,0,0],
      kick:[1,0,1,0, 0,0,1,0, 1,0,0,1, 1,0,0,0],
      snare:[0,0,0,0, 1,0,0,1, 0,0,1,0, 0,0,1,0],
      hat:[1,0,1,0, 1,0,1,0, 1,0,1,0, 1,1,1,0],style:'dojo'},
    boss:{bpm:150,
      bass:[38,38,41,38, 43,38,44,43, 38,38,41,38, 45,44,43,41],
      riff:[50,0,53,57, 58,0,57,53, 50,53,57,62, 61,0,57,0],
      lead:[74,0,77,74, 81,0,80,77, 74,0,77,81, 86,0,81,0],
      kick:[1,0,1,0, 0,1,1,0, 1,0,1,0, 1,0,1,1],
      snare:[0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0],
      hat:[1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],style:'boss'},
    victory:{bpm:120,
      bass:[40,0,47,0, 44,0,47,0, 45,0,47,0, 40,0,0,0],
      riff:[64,68,71,0, 76,0,71,68, 69,73,76,0, 76,0,0,0],
      lead:[76,0,79,83, 88,0,0,0, 81,0,83,0, 88,0,0,0],
      kick:[1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
      snare:[0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,1,0],
      hat:[1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,0,0],style:'western'}
  };
  function desiredBgmTheme(){
    if(!game||game.phase==='paused'||game.phase==='gameover')return '';
    if(game.phase==='attract'||game.phase==='select'||game.phase==='versus')return 'title';
    if(game.phase==='victory'||game.phase==='ending')return 'victory';
    const opp=game.opponent||'ryu';
    if(['balrog','vega','sagat','bison'].includes(opp))return 'boss';
    if(opp==='nib')return 'dojo';
    if(['blanka','zangief','dhalsim','robber','bored'].includes(opp))return 'hiphop';
    return 'western';
  }
  function scheduleBgmStep(themeName,step,t){
    if(!audio||musicMuted||inkMusicVol<=0.001||!master)return;
    const tr=BGM_TRACKS[themeName];if(!tr)return;
    const idx=step&15,bar=(step>>4)&3;
    const bgmVol=.17*(inkMusicVol/0.85);
    // Helper for clean timed musical synth notes
    const note=(type,freq,dur,vol,filtFreq,q=1.2)=>{
      const o=audio.createOscillator(),f=audio.createBiquadFilter(),g=audio.createGain();
      o.type=type;o.frequency.setValueAtTime(freq,t);
      f.type='lowpass';f.frequency.setValueAtTime(filtFreq,t);f.frequency.exponentialRampToValueAtTime(Math.max(180,filtFreq*.28),t+dur);f.Q.value=q;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(f);f.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.02);
    };
    const drumNoise=(hp,dur,vol)=>{
      const nb=getNoise();if(!nb)return;
      const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();
      s.buffer=nb;f.type='highpass';f.frequency.setValueAtTime(hp,t);
      g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.01);
    };
    // Kick / Taiko / 808 Sub
    if(tr.kick[idx]){
      const o=audio.createOscillator(),g=audio.createGain();
      const f0=tr.style==='hiphop'?130:tr.style==='dojo'?155:120;
      const f1=tr.style==='hiphop'?34:tr.style==='dojo'?54:38;
      const d=tr.style==='hiphop'?.26:tr.style==='dojo'?.18:.13;
      o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);
      g.gain.setValueAtTime(bgmVol*1.15,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02);
    }
    // Snare / Clap / Hyoshigi Rim
    if(tr.snare[idx]){
      drumNoise(tr.style==='hiphop'?1500:tr.style==='dojo'?2400:1100,tr.style==='dojo'?.045:.095,bgmVol*.62);
      if(tr.style==='dojo')note('triangle',1180,.04,bgmVol*.42,3200);
      else note('triangle',190,.055,bgmVol*.36,800);
    }
    // Hi-Hat
    if(tr.hat[idx])drumNoise(6400,.032,bgmVol*(idx%2?.15:.26));
    // Bassline
    const bNote=tr.bass[idx];
    if(bNote){
      const shift=(bar===2&&tr.style!=='dojo')?3:(bar===3&&tr.style==='western')?5:0;
      note(tr.style==='hiphop'?'sine':'triangle',midiHz(bNote+shift),tr.style==='hiphop'?.24:.16,bgmVol*.82,tr.style==='boss'?950:520);
    }
    // Twangy Guitar / Shamisen / Hip-Hop Clav Riff
    const rNote=tr.riff[idx];
    if(rNote){
      const wave=tr.style==='dojo'?'sawtooth':tr.style==='hiphop'?'triangle':'sawtooth';
      const cut=tr.style==='dojo'?2800:tr.style==='boss'?2400:1900;
      note(wave,midiHz(rNote),.14,bgmVol*.42,cut,2.2);
    }
    // Atmospheric Whistle / Flute / Boss Brass Lead (bars 1 & 3)
    const lNote=tr.lead[idx];
    if(lNote&&(bar===1||bar===3||themeName==='victory')){
      const lWave=tr.style==='boss'?'sawtooth':tr.style==='western'?'sine':'triangle';
      note(lWave,midiHz(lNote),.26,bgmVol*.34,tr.style==='boss'?2600:1800,1.6);
    }
  }
  function tickBgm(){
    if(!isInk||!audio||audio.state!=='running')return;
    const want=desiredBgmTheme();
    if(want!==bgmTheme){bgmTheme=want;bgmStep=0;bgmNext=audio.currentTime+.04;}
    if(!bgmTheme)return;
    const tr=BGM_TRACKS[bgmTheme];if(!tr)return;
    // Dynamic comeback tempo boost when either fighter is below 30% HP!
    const lowHp=game?.phase==='fight'&&game.f?.some(f=>f.hp<(f.maxHp||220)*.30);
    const bpm=tr.bpm*(lowHp?1.12:1.0);
    const stepDur=60/bpm/4;
    if(bgmNext<audio.currentTime-.2)bgmNext=audio.currentTime+.02;
    while(bgmNext<audio.currentTime+.12){
      scheduleBgmStep(bgmTheme,bgmStep++,bgmNext);
      bgmNext+=stepDur;
    }
  }
  function music(){
    if(!audio)return;
    if(isInk){
      if(hasFoleyBank)syncInkBgm();
      else tickBgm();
      return;
    }
    const index=wwScene(game);
    if(index===trackIndex)return;
    if(track)track.stop();
    trackIndex=index;track=index<0?null:play(wwSampleNames[index],true,.50);
  }
  function phaseChanged(phase){
    document.body.dataset.phase=phase;byId('phase').textContent=phase;
    byId('pause').textContent=phase==='paused'?'Resume':'Pause';
    if(isInk&&hasFoleyBank)syncInkBgm();
  }
  // Crisp resonant solid-hardwood wooden cross impact synthesizer (layered cleanly into sfxBus for Father Ink!)
  function playWoodCrossSynth(heavy,rateMul=1,pan=0,delayMs=0,gainMul=1){
    if(!audio||sfxMuted)return;
    const outBus=sfxBus||master;
    if(!outBus)return;
    const s=audio.currentTime+Math.max(0,delayMs)/1000;
    const r=Math.max(0.7,Math.min(1.35,rateMul));
    const gScale=Math.max(0.1,Math.min(1.4,gainMul));
    const dest=audio.createStereoPanner?audio.createStereoPanner():outBus;
    if(dest!==outBus){dest.pan.setValueAtTime(Math.max(-0.45,Math.min(0.45,pan)),s);dest.connect(outBus);}
    const woodMode=(type,f0,f1,dur,vol,off=0)=>{
      const o=audio.createOscillator(),g=audio.createGain();
      o.type=type;
      o.frequency.setValueAtTime(f0*r,s+off);
      o.frequency.exponentialRampToValueAtTime(Math.max(40,f1*r),s+off+dur);
      g.gain.setValueAtTime(0.0008,s+off);
      g.gain.linearRampToValueAtTime(vol*gScale,s+off+0.0018);
      g.gain.exponentialRampToValueAtTime(0.0008,s+off+dur);
      o.connect(g);g.connect(dest);
      o.start(s+off);o.stop(s+off+dur+0.015);
      o.onended=()=>{try{o.disconnect();g.disconnect();}catch{}};
    };
    const nb=getNoise();
    if(nb){
      const src=audio.createBufferSource(),bp=audio.createBiquadFilter(),g=audio.createGain();
      src.buffer=nb;
      bp.type='bandpass';
      bp.frequency.setValueAtTime((heavy?1420:1780)*r,s);
      bp.Q.value=heavy?2.4:3.0;
      const nDur=heavy?0.032:0.020;
      g.gain.setValueAtTime((heavy?0.42:0.32)*gScale,s);
      g.gain.exponentialRampToValueAtTime(0.0008,s+nDur);
      src.connect(bp);bp.connect(g);g.connect(dest);
      src.start(s);src.stop(s+nDur+0.012);
      src.onended=()=>{try{src.disconnect();bp.disconnect();g.disconnect();}catch{}};
    }
    // Hollow oak beam fundamental knock + hardwood cavity overtone + solid timber body thump
    woodMode('triangle',heavy?305:420,heavy?225:330,heavy?0.072:0.048,heavy?0.46:0.38,0);
    woodMode('sine',heavy?670:895,heavy?510:720,heavy?0.046:0.032,heavy?0.30:0.26,0.001);
    woodMode('sine',heavy?168:215,heavy?64:95,heavy?0.095:0.055,heavy?0.44:0.28,0);
    if(dest!==outBus){setTimeout(()=>{try{dest.disconnect();}catch{}},260);}
  }
  function foleyAudio(cue,meta){
    if(!audio||sfxMuted||!sfxBus||!hasFoleyBank)return;
    const layers=[];
    const pan=panFromMeta(meta);
    const combo=Math.max(game?.f?.[0]?.combo||0,game?.f?.[1]?.combo||0);
    const multiBeat=cue.endsWith('_1')?1:cue.endsWith('_2')?2:0;
    const normCue=multiBeat?cue.slice(0,-2):cue;
    const cRate=(1+Math.min(Math.max(0,combo-1),4)*0.014)*(multiBeat===1?1.06:multiBeat===2?0.96:1);
    const add=(clip,opts={})=>playFoleyLayer(cue,clip,{pan,spread:0.045,gainSpread:0.05,...opts},layers);
    const isHeavyCue=normCue.endsWith('_heavy')||(multiBeat===2);
    const baseCue=normCue.endsWith('_heavy')?normCue.slice(0,-6):normCue;
    const atkId=meta?.a?.id||meta?.f?.id||'';
    const defId=meta?.b?.id||'';
    const moveAnim=meta?.m?.moveAnim||'';
    const hitBase=isHeavyCue?'hit_heavy':'hit_med';
    const kickBase=isHeavyCue?'kick_heavy':'kick_med';
    const addImpactGrunt=(g=0.24)=>{
      if(!['ken','blanka','dhalsim','bored'].includes(defId))add('grunt_hit',{gain:g,delayMs:18,spread:0.06});
    };

    // ---- REALISTIC AIR WHOOSHES (synced to limb extension m.start-1) ----
    if(cue==='swing'||cue==='swing_punch'){add('whoosh_light',{gain:0.44});}
    else if(cue==='swing_punch_heavy'||cue==='swing_punch_over'||cue==='swing_heavy'||cue==='swing_pan'||cue==='swing_flare'){add('whoosh_heavy',{gain:0.56});}
    else if(cue==='swing_punch_up'){add('whoosh_heavy',{gain:0.52,rate:1.05});}
    else if(cue==='swing_kick'||cue==='swing_kick_up'){add('whoosh_kick',{gain:0.52});}
    else if(cue==='swing_kick_heavy'||cue==='swing_kick_over'){add('whoosh_kick',{gain:0.62,rate:0.95});}
    else if(cue==='swing_gun'){add('whoosh_light',{gain:0.40});}
    else if(cue==='swing_alien'){add('whoosh_light',{gain:0.46,rate:1.05});add('alien_hiss',{gain:0.26,delayMs:12});}
    else if(cue==='swing_tail'||cue==='swing_whip'){add('whoosh_kick',{gain:0.54,rate:1.06});}
    else if(cue==='swing_guitar'){add('whoosh_heavy',{gain:0.48});add('guitar_strum',{gain:0.20,delayMs:14});}
    else if(cue==='swing_bone'){add('whoosh_light',{gain:0.44});add('bone_clack',{gain:0.24,delayMs:10});}
    else if(cue==='swing_purse'){add('whoosh_heavy',{gain:0.48});add('coin_jingle',{gain:0.24,delayMs:16});}
    else if(cue==='swing_robo'){add('whoosh_heavy',{gain:0.46});add('hydraulic_hiss',{gain:0.38,delayMs:10});}
    else if(cue==='swing_burnout'){add('tire_screech',{gain:0.44});add('whoosh_kick',{gain:0.36});}
    else if(cue==='swing_chop'){add('iaido_cut',{gain:0.46});add('whoosh_light',{gain:0.30});}
    else if(cue==='swing_sack'){add('whoosh_heavy',{gain:0.54});add('cash_rustle',{gain:0.28,delayMs:15});}
    else if(cue==='swing_bored'){add('whoosh_light',{gain:0.36,rate:0.92});}
    else if(cue==='swing_splash'||cue==='swing_acid'){add('whoosh_light',{gain:0.42,rate:1.04});}
    else if(cue==='swing_heel'){add('whoosh_kick',{gain:0.48,rate:1.06});}
    else if(cue==='swing_shovel'){add('whoosh_heavy',{gain:0.54,rate:0.96});add('stop_sign_clang',{gain:0.18,rate:1.18,delayMs:10});}
    else if(cue==='swing_mace'){add('whoosh_heavy',{gain:0.58,rate:0.86});add('shell_clink',{gain:0.34,rate:0.84,delayMs:12});}
    else if(cue==='swing_paper'){add('whoosh_light',{gain:0.44,rate:1.10});add('paper_debris',{gain:0.40,delayMs:8});}
    else if(cue==='swing_swatter'){add('whoosh_light',{gain:0.54,rate:1.34});add('bored_slap',{gain:0.26,rate:1.42,delayMs:8});}
    else if(cue==='swing_wood'){add('whoosh_heavy',{gain:0.48,rate:1.04});add('chopstick_clack',{gain:0.26,rate:0.72,delayMs:8});}
    else if(cue==='jetpack_thrust'){add('hydraulic_hiss',{gain:0.34,rate:0.88,spread:0.04});add('whoosh_light',{gain:0.20,rate:0.78});}

    // ---- CORE MELEE IMPACTS (+ fighter-aware held-prop realistic foley accents!) ----
    else if(cue==='hit_punch_light'){
      add('hit_light',{gain:0.72,rate:cRate});
      if(atkId==='ryu')add('mug_clink',{gain:0.28,delayMs:12});
      else if(atkId==='guile'){add('guitar_body_hit',{gain:0.72,rate:cRate*1.04});add('guitar_strum',{gain:0.24,delayMs:12});}
      else if(atkId==='robber'){add('sack_thud',{gain:0.64,rate:cRate*1.04});add('cash_rustle',{gain:0.62,delayMs:8});}
      else if(atkId==='chunli'){add('bag_thump',{gain:0.62,rate:cRate*1.04});add('coin_jingle',{gain:0.30,delayMs:14});}
      else if(atkId==='ken')add('bone_rattle',{gain:0.64,delayMs:6});
      else if(atkId==='dhalsim'){add('robo_metal_hit',{gain:0.62,delayMs:4});add('hydraulic_hiss',{gain:0.32,delayMs:14});}
      else if(atkId==='nib')add('chopstick_clack',{gain:0.68,delayMs:8});
      else if(atkId==='honda')add('rifle_butt',{gain:0.56,delayMs:8});
      else if(atkId==='neo'||atkId==='janitor'){add('robo_metal_hit',{gain:0.54,delayMs:6});add('hydraulic_hiss',{gain:0.28,delayMs:14});}
      else if(atkId==='bolt')add('rifle_butt',{gain:0.58,delayMs:8});
      else if(atkId==='bubba'){add('stop_sign_clang',{gain:0.58,rate:1.12,delayMs:6});add('skid_dirt',{gain:0.30,delayMs:14});}
      else if(atkId==='roller'){add('robo_metal_hit',{gain:0.44,rate:1.22,delayMs:4});add('coin_jingle',{gain:0.38,delayMs:10});}
      else if(atkId==='bride')add('iaido_cut',{gain:0.52,delayMs:8});
      else if(atkId==='ash'){add('robo_metal_hit',{gain:0.56,delayMs:6});add('tire_screech',{gain:0.30,delayMs:12});}
      else if(atkId==='rocky')add('bag_thump',{gain:0.62,delayMs:6});
      else if(atkId==='knight'){add('stop_sign_clang',{gain:0.66,rate:0.90,delayMs:6});add('shell_clink',{gain:0.36,delayMs:14});}
      else if(atkId==='news'){add('bored_slap',{gain:0.68,rate:1.06,delayMs:4});add('paper_debris',{gain:0.58,delayMs:10});}
      else if(atkId==='caveman'){add('ground_bounce',{gain:0.58,rate:1.12,delayMs:4});add('body_fall',{gain:0.42,delayMs:12});}
      else if(atkId==='swatter'){add('bored_slap',{gain:0.78,rate:1.30,delayMs:2});add('whoosh_light',{gain:0.44,rate:1.36,delayMs:6});}
      else if(atkId==='ronin'){add('iaido_cut',{gain:0.68,rate:1.06,delayMs:4});add('shell_clink',{gain:0.30,rate:1.22,delayMs:10});}
      else if(atkId==='axeman'){add('stop_sign_clang',{gain:0.68,rate:0.78,delayMs:4});add('ground_bounce',{gain:0.56,rate:0.92,delayMs:10});}
      else if(atkId==='priest'){add('guitar_body_hit',{gain:0.82,rate:cRate*1.12});add('chopstick_clack',{gain:0.56,rate:0.84,delayMs:4});playWoodCrossSynth(false,cRate*1.12,pan,0,0.72);}
    }
    else if(cue==='hit'||cue==='hit_punch'){
      add('hit_med',{gain:0.78,rate:cRate});
      if(atkId==='ryu')add('mug_clink',{gain:0.36,delayMs:14});
      else if(atkId==='zangief')add('soda_splash',{gain:0.38,delayMs:14});
      else if(atkId==='guile'){add('guitar_body_hit',{gain:0.84,rate:cRate});add('guitar_strum',{gain:0.36,delayMs:14});}
      else if(atkId==='robber'){add('sack_thud',{gain:0.78,rate:cRate});add('cash_rustle',{gain:0.76,delayMs:10});}
      else if(atkId==='chunli'){add('bag_thump',{gain:0.76,rate:cRate});add('coin_jingle',{gain:0.42,delayMs:16});}
      else if(atkId==='ken')add('bone_rattle',{gain:0.78,delayMs:6});
      else if(atkId==='dhalsim'){add('robo_metal_hit',{gain:0.78,delayMs:4});add('hydraulic_hiss',{gain:0.44,delayMs:16});}
      else if(atkId==='nib')add('chopstick_clack',{gain:0.78,delayMs:8});
      else if(atkId==='honda')add('rifle_butt',{gain:0.70,delayMs:8});
      else if(atkId==='bored')add('stapler_clack',{gain:0.54,delayMs:10});
      else if(atkId==='neo'||atkId==='janitor'){add('robo_metal_hit',{gain:0.70,delayMs:6});add('hydraulic_hiss',{gain:0.40,delayMs:14});}
      else if(atkId==='bolt')add('rifle_butt',{gain:0.70,delayMs:8});
      else if(atkId==='bubba'){add('stop_sign_clang',{gain:0.76,rate:1.06,delayMs:6});add('skid_dirt',{gain:0.40,delayMs:14});}
      else if(atkId==='roller'){add('robo_metal_hit',{gain:0.58,rate:1.18,delayMs:4});add('coin_jingle',{gain:0.52,delayMs:10});}
      else if(atkId==='bride')add('iaido_cut',{gain:0.70,delayMs:8});
      else if(atkId==='ash'){add('robo_metal_hit',{gain:0.74,delayMs:4});add('tire_screech',{gain:0.44,delayMs:12});}
      else if(atkId==='rocky')add('bag_thump',{gain:0.78,delayMs:6});
      else if(atkId==='knight'){add('stop_sign_clang',{gain:0.82,rate:0.86,delayMs:4});add('robo_metal_hit',{gain:0.64,delayMs:10});}
      else if(atkId==='news'){add('bored_slap',{gain:0.84,rate:1.0,delayMs:4});add('paper_debris',{gain:0.74,delayMs:10});}
      else if(atkId==='caveman'){add('ground_bounce',{gain:0.76,rate:1.02,delayMs:4});add('body_fall',{gain:0.54,delayMs:12});}
      else if(atkId==='swatter'){add('bored_slap',{gain:0.92,rate:1.26,delayMs:2});add('whoosh_light',{gain:0.52,rate:1.30,delayMs:8});}
      else if(atkId==='ronin'){add('iaido_cut',{gain:0.86,rate:1.02,delayMs:4});add('shell_clink',{gain:0.42,rate:1.18,delayMs:12});}
      else if(atkId==='axeman'){add('stop_sign_clang',{gain:0.86,rate:0.74,delayMs:4});add('ground_bounce',{gain:0.78,rate:0.86,delayMs:10});}
      else if(atkId==='priest'){add('guitar_body_hit',{gain:0.90,rate:cRate});add('gavel_stamp',{gain:0.82,rate:1.08,delayMs:4});playWoodCrossSynth(false,cRate,pan,0,0.84);}
    }
    else if(cue==='heavy'||cue==='hit_punch_heavy'){
      add('hit_heavy',{gain:0.86,rate:cRate});
      if(atkId==='ryu')add('stop_sign_clang',{gain:0.56,delayMs:10});
      else if(moveAnim==='slump_bottle_overhead'||atkId==='zangief')add('bottle_smash',{gain:moveAnim==='slump_bottle_overhead'?0.92:0.54,delayMs:12});
      else if(atkId==='guile'){add('guitar_smash',{gain:0.94,rate:cRate});add('guitar_strum',{gain:0.36,delayMs:24});}
      else if(atkId==='robber'){add('sack_thud',{gain:0.92,rate:cRate});add('cash_rustle',{gain:0.86,delayMs:10});}
      else if(atkId==='chunli'){add('bag_thump',{gain:0.90,rate:cRate});add('coin_jingle',{gain:0.54,delayMs:18});}
      else if(atkId==='ken')add('bone_rattle',{gain:0.88,delayMs:6});
      else if(atkId==='dhalsim'){add('robo_metal_hit',{gain:0.90,delayMs:4});add('hydraulic_hiss',{gain:0.54,delayMs:16});}
      else if(atkId==='nib'){add('chopstick_clack',{gain:0.84,delayMs:8});add('iaido_cut',{gain:0.58,delayMs:14});}
      else if(atkId==='honda')add('rifle_butt',{gain:0.84,delayMs:8});
      else if(atkId==='bored')add('chair_smash',{gain:0.82,delayMs:6});
      else if(atkId==='neo'||atkId==='janitor'){add('robo_metal_hit',{gain:0.86,delayMs:6});add('hydraulic_hiss',{gain:0.52,delayMs:14});}
      else if(atkId==='bolt')add('gun_shot',{gain:0.86,delayMs:6});
      else if(atkId==='bubba'){add('stop_sign_clang',{gain:0.94,rate:0.96,delayMs:4});add('skid_dirt',{gain:0.56,delayMs:16});}
      else if(atkId==='roller'){add('robo_metal_hit',{gain:0.72,rate:1.15,delayMs:4});add('coin_jingle',{gain:0.72,delayMs:10});add('ring_bell',{gain:0.52,delayMs:18});}
      else if(atkId==='bride')add('iaido_cut',{gain:0.88,delayMs:8});
      else if(atkId==='ash'){add('robo_metal_hit',{gain:0.88,delayMs:4});add('tire_screech',{gain:0.56,delayMs:12});}
      else if(atkId==='rocky'){add('bag_thump',{gain:0.92,delayMs:4});add('body_fall',{gain:0.44,delayMs:16});}
      else if(atkId==='knight'){add('stop_sign_clang',{gain:0.96,rate:0.80,delayMs:4});add('robo_metal_hit',{gain:0.86,delayMs:10});}
      else if(atkId==='news'){add('bored_slap',{gain:0.96,rate:0.92,delayMs:4});add('paper_debris',{gain:0.90,delayMs:10});}
      else if(atkId==='caveman'){add('ground_bounce',{gain:0.96,rate:0.88,delayMs:4});add('body_fall',{gain:0.76,delayMs:14});}
      else if(atkId==='swatter'){add('bored_slap',{gain:1.0,rate:1.22,delayMs:2});add('gavel_stamp',{gain:0.72,rate:1.24,delayMs:10});}
      else if(atkId==='ronin'){add('iaido_cut',{gain:0.98,rate:0.96,delayMs:4});add('parry',{gain:0.54,rate:1.14,delayMs:12});}
      else if(atkId==='axeman'){add('ground_bounce',{gain:0.98,rate:0.76,delayMs:4});add('stop_sign_clang',{gain:0.90,rate:0.70,delayMs:8});add('body_fall',{gain:0.80,delayMs:16});}
      else if(atkId==='monkey'){add('bag_thump',{gain:0.94,rate:1.16,delayMs:4});add('tail_whip',{gain:0.72,rate:1.12,delayMs:12});}
      else if(atkId==='ninja'){add('iaido_cut',{gain:0.96,rate:1.22,delayMs:2});add('iaido_cut',{gain:0.76,rate:1.34,delayMs:14});}
      else if(atkId==='paladin'){add('iaido_cut',{gain:0.98,rate:0.82,delayMs:4});add('stop_sign_clang',{gain:0.86,rate:0.78,delayMs:10});add('ground_bounce',{gain:0.76,rate:0.84,delayMs:16});}
      else if(atkId==='priest'){add('gavel_stamp',{gain:0.96,rate:0.90,delayMs:2});add('chair_smash',{gain:0.80,rate:0.94,delayMs:6});add('guitar_body_hit',{gain:0.86,rate:0.88,delayMs:4});playWoodCrossSynth(true,cRate*0.92,pan,0,0.96);}
      else if(atkId==='shaolin'){add('bone_clack',{gain:0.96,rate:0.96,delayMs:2});add('whoosh_heavy',{gain:0.82,rate:1.18,delayMs:8});add('hit_heavy',{gain:0.80,rate:1.06,delayMs:14});}
      else if(atkId==='kaze'){add('iaido_cut',{gain:0.98,rate:1.30,delayMs:2});add('iaido_cut',{gain:0.90,rate:1.44,delayMs:14});add('parry',{gain:0.62,rate:1.22,delayMs:24});}
      else if(atkId==='batter'){add('gavel_stamp',{gain:0.98,rate:1.36,delayMs:2});add('ring_bell',{gain:0.78,rate:1.38,delayMs:6,pan:0});}
      else if(atkId==='buster'){add('iaido_cut',{gain:0.98,rate:0.78,delayMs:4});add('stop_sign_clang',{gain:0.90,rate:0.74,delayMs:10});add('ground_bounce',{gain:0.84,rate:0.82,delayMs:16});}
      else if(atkId==='aegis'){add('stop_sign_clang',{gain:0.96,rate:0.86,delayMs:2});add('parry',{gain:0.82,rate:0.96,delayMs:10});}
      else if(atkId==='lancer'){add('iaido_cut',{gain:0.96,rate:0.92,delayMs:3});add('parry',{gain:0.74,rate:1.08,delayMs:12});}
      else if(atkId==='noir'){add('hit_heavy',{gain:0.98,rate:0.86,delayMs:2});add('body_fall',{gain:0.84,rate:0.90,delayMs:10});}
      else if(atkId==='sniper'){add('gun_shot',{gain:0.98,rate:1.12,delayMs:0});add('shell_clink',{gain:0.62,delayMs:130});}
      else if(atkId==='kingpin'){add('ground_bounce',{gain:1.0,rate:0.72,delayMs:2});add('ko_boom',{gain:0.82,rate:0.84,delayMs:10});}
      else if(atkId==='whip'){add('tail_whip',{gain:0.98,rate:1.18,delayMs:2});add('stop_sign_clang',{gain:0.74,rate:1.26,delayMs:10});}
      else if(atkId==='breacher'){add('gun_shot',{gain:0.98,rate:0.84,delayMs:2});add('stop_sign_clang',{gain:0.80,rate:0.86,delayMs:12});}
      else if(atkId==='demoman'){add('ko_boom',{gain:0.94,rate:1.08,delayMs:4});add('gun_shot',{gain:0.84,rate:0.82,delayMs:10});}
      else if(atkId==='recon'){add('iaido_cut',{gain:0.94,rate:1.26,delayMs:2});add('taser_zap',{gain:0.68,rate:1.24,delayMs:10});}
      else if(atkId==='elektra'){add('iaido_cut',{gain:0.98,rate:1.34,delayMs:2});add('parry',{gain:0.78,rate:1.30,delayMs:12});}
      else if(atkId==='samus'){add('taser_zap',{gain:0.94,rate:0.92,delayMs:2});add('ko_boom',{gain:0.78,rate:1.14,delayMs:10});}
      else if(atkId==='yogamom'){add('ring_bell',{gain:0.72,rate:1.44,delayMs:4});add('hit_heavy',{gain:0.84,rate:1.06,delayMs:8});}
      addImpactGrunt(0.24);
      duckBgm(-9,190);
    }
    else if(cue==='hit_kick_light'){add('kick_med',{gain:0.74,rate:cRate*1.04});}
    else if(cue==='hit_kick'){add('kick_med',{gain:0.88,rate:cRate});}
    else if(cue==='hit_kick_heavy'){add('kick_heavy',{gain:0.98,rate:cRate});addImpactGrunt(0.26);duckBgm(-9,190);}
    else if(cue==='blowout'){add('hit_heavy',{gain:0.98,rate:0.96});add('body_fall',{gain:0.62,delayMs:18});addImpactGrunt(0.28);duckBgm(-9.5,210);}

    // ---- PER-FIGHTER LAYERED REALISTIC FOLEY (base impact + staggered signature +10..25ms) ----
    // The Cop (ryu)
    else if(cue==='coffee_splash'){add('hit_light',{gain:0.72,rate:cRate});add('coffee_splash',{gain:0.86,delayMs:12});add('mug_clink',{gain:0.42,delayMs:22});}
    else if(cue==='taser'){add('hit_med',{gain:0.74,rate:cRate});add('taser_zap',{gain:0.94,delayMs:10});duckBgm(-9,190);}
    // Sgt. Brass (honda)
    else if(normCue==='rifle_shot'){add(multiBeat===1?'hit_med':'hit_heavy',{gain:multiBeat===1?0.58:0.68,rate:cRate});add('gun_shot',{gain:multiBeat===1?0.88:0.98,delayMs:0});if(multiBeat!==1){add('shell_clink',{gain:0.64,delayMs:140,pan:Math.max(-0.45,Math.min(0.45,pan+0.06))});duckBgm(-9,200);}}
    else if(cue==='mg_super'){add('hit_med',{gain:0.54,rate:cRate});add(['gun_auto','gun_shot'],{gain:0.98,delayMs:0});add('shell_clink',{gain:0.58,delayMs:145,pan:Math.max(-0.45,Math.min(0.45,pan+0.06))});duckBgm(-9,210);}
    else if(baseCue==='rifle_crack'){add(hitBase,{gain:isHeavyCue?0.84:0.72,rate:cRate});add('gun_shot',{gain:isHeavyCue?0.96:0.84,delayMs:8});add('shell_clink',{gain:0.56,delayMs:140,pan:Math.max(-0.45,Math.min(0.45,pan+0.06))});if(isHeavyCue)duckBgm(-9,190);}
    else if(normCue==='rifle_butt'){add(multiBeat===1?'hit_med':'hit_heavy',{gain:multiBeat===1?0.76:0.88,rate:cRate});add('rifle_butt',{gain:multiBeat===1?0.78:0.90,delayMs:12});if(multiBeat!==1)duckBgm(-9,190);}
    else if(cue==='brass_clink'){add('hit_light',{gain:0.72,rate:cRate});add('shell_clink',{gain:0.72,delayMs:14});}
    // Xeno (blanka)
    else if(normCue==='alien_pounce'){add(multiBeat===1?'hit_med':'hit_heavy',{gain:multiBeat===1?0.74:0.86,rate:cRate});add('alien_claw',{gain:multiBeat===1?0.76:0.88,delayMs:12});add('alien_hiss',{gain:multiBeat===1?0.48:0.62,delayMs:24});if(multiBeat!==1)duckBgm(-9,190);}
    else if(cue==='alien_stab'){add('hit_heavy',{gain:0.88,rate:cRate});add('tail_whip',{gain:0.88,delayMs:10});add('alien_claw',{gain:0.70,delayMs:22});duckBgm(-9,190);}
    else if(cue==='alien_ram'){add('hit_heavy',{gain:0.90,rate:cRate});add('alien_hiss',{gain:0.64,delayMs:18});duckBgm(-9,190);}
    else if(baseCue==='alien_claw_hit'){add(hitBase,{gain:isHeavyCue?0.88:0.76,rate:cRate});add('alien_claw',{gain:isHeavyCue?0.90:0.80,delayMs:12});if(isHeavyCue){add('alien_hiss',{gain:0.54,delayMs:24});duckBgm(-9,190);}}
    else if(baseCue==='tail_whip'){add(kickBase,{gain:isHeavyCue?0.88:0.76,rate:cRate});add('tail_whip',{gain:isHeavyCue?0.92:0.82,delayMs:12});if(isHeavyCue)duckBgm(-9,190);}
    else if(cue==='alien_ambush'){add('hit_heavy',{gain:0.84,rate:cRate});add('alien_claw',{gain:0.88,delayMs:10});add('alien_hiss',{gain:0.68,delayMs:22});duckBgm(-9,190);}
    // El Mariachi (guile) — real acoustic guitar wood-body crash, open-string ring & floor drop!
    else if(baseCue==='guitar'){
      if(multiBeat===1){add('guitar_body_hit',{gain:0.92,rate:cRate});add('guitar_strum',{gain:0.46,delayMs:14});}
      else if(isHeavyCue){add('guitar_smash',{gain:0.98,rate:cRate});add('hit_heavy',{gain:0.44,rate:cRate});add('guitar_strum',{gain:0.42,delayMs:28});duckBgm(-9,190);}
      else{add('guitar_body_hit',{gain:0.90,rate:cRate});add('guitar_strum',{gain:0.56,delayMs:16});}
    }
    else if(cue==='guitar_ground'){add('guitar_ground',{gain:0.96,rate:1.0});duckBgm(-7,150);}
    else if(normCue==='heel_whip'){add(multiBeat===1?'kick_med':'kick_heavy',{gain:multiBeat===1?0.78:0.90,rate:cRate});add('tail_whip',{gain:multiBeat===1?0.46:0.58,delayMs:12});if(multiBeat!==1)duckBgm(-9,190);}
    // Bones (ken) — real rattling dry bones + hollow skull pop!
    else if(baseCue==='bone'){add(hitBase,{gain:isHeavyCue?0.74:0.64,rate:cRate});add('bone_rattle',{gain:isHeavyCue?0.96:0.84,delayMs:6});add('bone_clack',{gain:0.62,delayMs:18});if(isHeavyCue)duckBgm(-9,190);}
    else if(cue==='bone_ground'){add('bone_rattle',{gain:0.88,rate:0.96});add('bone_clack',{gain:0.52,delayMs:16});}
    else if(cue==='skull_pop'){add('hit_heavy',{gain:0.78,rate:cRate});add('skull_pop',{gain:0.90,delayMs:8});add('bone_rattle',{gain:0.72,delayMs:20});duckBgm(-9,190);}
    else if(cue==='jaw_chatter'){add('hit_light',{gain:0.68,rate:cRate});add('bone_rattle',{gain:0.76,delayMs:10});}
    else if(cue==='bone_avalanche'){add('hit_med',{gain:0.70,rate:cRate});add('bone_rattle',{gain:0.94,delayMs:8});add('skull_pop',{gain:0.62,delayMs:22});duckBgm(-9,190);}
    // Granny Pearl (chunli) — real stuffed paper grocery bag crumple, crusty baguette & coin jingle!
    else if(baseCue==='coins'){
      if(moveAnim==='granny_baguette_lob'||meta?.projKind==='baguette'){add('baguette_hit',{gain:0.96,rate:cRate});}
      else{add(hitBase,{gain:isHeavyCue?0.68:0.58,rate:cRate});add('bag_thump',{gain:isHeavyCue?0.98:0.88,delayMs:0});add('coin_jingle',{gain:isHeavyCue?0.76:0.64,delayMs:20});if(isHeavyCue)duckBgm(-9,190);}
    }
    else if(cue==='baguette_hit'){add('baguette_hit',{gain:0.96,rate:cRate});add('hit_med',{gain:0.46,rate:cRate});}
    else if(cue==='baguette_ground'){add('baguette_hit',{gain:0.78,rate:0.92});}
    else if(cue==='grocery_bag_ground'){add('grocery_bag_ground',{gain:0.96,rate:1.0});duckBgm(-7,150);}
    // The Slump (zangief) — real shattering glass bottle + soda splash!
    else if(cue==='soda_splash'){add('hit_light',{gain:0.62,rate:cRate});add('soda_splash',{gain:0.90,delayMs:10});}
    else if(cue==='glass'){add('hit_heavy',{gain:0.66,rate:cRate});add('bottle_smash',{gain:0.98,delayMs:0});add('soda_splash',{gain:0.50,delayMs:26});duckBgm(-9.5,200);}
    else if(cue==='bottle_ground'){add('bottle_smash',{gain:0.94,rate:0.98});duckBgm(-8,160);}
    else if(cue==='stomp_heavy'){add('kick_heavy',{gain:0.92,rate:cRate});add('body_fall',{gain:0.60,delayMs:16});duckBgm(-9,190);}
    // Prof. Hawk (dhalsim) — real solid steel robo-fist clang + crisp pneumatic hydraulic piston!
    else if(baseCue==='robofist'||cue==='robo_slam'){const h=isHeavyCue||cue==='robo_slam';add(h?'hit_heavy':'hit_med',{gain:h?0.70:0.60,rate:cRate});add('robo_metal_hit',{gain:h?0.96:0.86,delayMs:4});add('hydraulic_hiss',{gain:0.64,delayMs:18});if(h)duckBgm(-9,190);}
    else if(cue==='robo_ground'){add('robo_metal_hit',{gain:0.94,rate:0.90});add('hydraulic_hiss',{gain:0.62,delayMs:16});}
    else if(normCue==='tire_burnout'||normCue==='tire_bounce'){add(multiBeat===1?'kick_med':'kick_heavy',{gain:multiBeat===1?0.76:0.88,rate:cRate});add('tire_screech',{gain:multiBeat===1?0.70:0.84,delayMs:10});add('robo_metal_hit',{gain:0.46,delayMs:20});if(multiBeat!==1)duckBgm(-9,190);}
    // Master Hashi (nib)
    else if(baseCue==='chopstick'){add(hitBase,{gain:isHeavyCue?0.84:0.74,rate:cRate});add('chopstick_clack',{gain:isHeavyCue?0.94:0.86,delayMs:10});if(isHeavyCue){add('iaido_cut',{gain:0.74,delayMs:16});duckBgm(-9,190);}}
    else if(cue==='hashiSwear'){add('chopstick_clack',{gain:0.38,delayMs:16,rate:1.05});}
    // Bored Guy (bored) — real wooden office chair crash, steel filing cabinet slam, courtroom judge gavel/stamp & office stapler!
    else if(normCue==='bored_slap'){
      if(moveAnim==='bored_chair_smash'||moveAnim==='side_chain_2'){
        add('chair_smash',{gain:multiBeat===1?0.88:0.98,rate:cRate});
        add(multiBeat===1?'hit_med':'hit_heavy',{gain:multiBeat===1?0.48:0.62,rate:cRate});
        if(multiBeat!==1)duckBgm(-8,170);
      }else{add('hit_light',{gain:0.64,rate:cRate});add('bored_slap',{gain:0.90,delayMs:10});}
    }
    else if(normCue==='bored_thud'){
      if(moveAnim==='bored_cabinet_up'||moveAnim==='up_chain_2'){add('cabinet_slam',{gain:0.98,rate:cRate});add('hit_heavy',{gain:0.52,rate:cRate});duckBgm(-8,170);}
      else if(moveAnim==='office_debris'){add('stapler_clack',{gain:0.94,rate:cRate});add('paper_debris',{gain:0.72,delayMs:12});}
      else{add('hit_med',{gain:0.76,rate:cRate});add('bored_slap',{gain:0.66,delayMs:14});}
    }
    else if(cue==='bored_shin'){add('kick_med',{gain:0.74,rate:cRate});add('bored_slap',{gain:0.56,delayMs:14});}
    else if(cue==='bored_slam'){add('gavel_stamp',{gain:0.98,rate:cRate});add('hit_heavy',{gain:0.58,rate:cRate});add('bored_sigh',{gain:0.72,delayMs:28});duckBgm(-9,190);}
    else if(cue==='gavel_ground'){add('gavel_stamp',{gain:0.94,rate:0.96});}
    else if(cue==='office_debris_ground'){add('stapler_clack',{gain:0.84,rate:1.04});add('paper_debris',{gain:0.78,delayMs:10});}
    else if(cue==='bored_super'){add('gavel_stamp',{gain:0.92,rate:cRate});add('paper_debris',{gain:0.74,delayMs:16});add('bored_sigh',{gain:0.80,delayMs:28});duckBgm(-9,190);}
    // The Burglar (robber) — real stuffed heavy burlap cash sack + crisp fluttering paper banknotes!
    else if(normCue==='sack_thump'||normCue==='sack_heavy'){
      const h=(normCue==='sack_heavy')&&multiBeat!==1;
      add('sack_thud',{gain:h?0.98:0.88,rate:cRate});
      add('cash_rustle',{gain:h?0.94:0.84,delayMs:10});
      add(h?'hit_heavy':'hit_med',{gain:h?0.56:0.46,rate:cRate});
      if(h){add('coin_jingle',{gain:0.34,delayMs:24});duckBgm(-9,190);}
    }
    else if(cue==='sack_ground'){add('sack_ground',{gain:0.98,rate:1.0});add('cash_rustle',{gain:0.72,delayMs:18});duckBgm(-7,150);}
    else if(cue==='crowbar_clink'){add('hit_light',{gain:0.72,rate:cRate});add('stop_sign_clang',{gain:0.76,delayMs:10,rate:1.12});}
    else if(cue==='cash_rustle'){add('sack_thud',{gain:0.68,rate:cRate});add('cash_rustle',{gain:0.96,delayMs:10});}
    else if(cue==='heist_super'){add('sack_thud',{gain:0.92,rate:cRate});add('cash_rustle',{gain:0.90,delayMs:12});add('bank_alarm',{gain:0.66,delayMs:18});duckBgm(-9,190);}
    // Thrown arcing prop toss foley!
    else if(cue==='arc_lob'){
      const pk=meta?.projKind||'';
      if(pk==='moneybag'){add('whoosh_heavy',{gain:0.46});add('cash_rustle',{gain:0.56,delayMs:10});}
      else if(pk==='music'){add('guitar_strum',{gain:0.72});}
      else if(pk==='baguette'){add('whoosh_light',{gain:0.44});add('bag_thump',{gain:0.32,delayMs:8});}
      else if(pk==='paperclip'||pk==='staple'||pk==='red_pen'||pk==='paper_plane'){add('stapler_clack',{gain:0.58});add('paper_debris',{gain:0.44,delayMs:8});}
      else if(pk==='grenade'){add('whoosh_heavy',{gain:0.46});add('shell_clink',{gain:0.42,delayMs:8});}
      else if(pk==='roomba'){add('hydraulic_hiss',{gain:0.46});add('whoosh_light',{gain:0.36});}
      else if(pk==='coin'||pk==='chip'){add('coin_jingle',{gain:0.62});add('whoosh_light',{gain:0.34});}
      else if(pk==='card'){add('paper_debris',{gain:0.68,rate:1.22});add('whoosh_light',{gain:0.40,rate:1.25});}
      else if(pk==='dirtclod'){add('skid_dirt',{gain:0.64});add('whoosh_heavy',{gain:0.44});}
      else if(pk==='maceball'){add('whoosh_heavy',{gain:0.56,rate:0.86});add('shell_clink',{gain:0.50,rate:0.82,delayMs:8});}
      else if(pk==='newspaper'){add('paper_debris',{gain:0.74});add('whoosh_light',{gain:0.44});}
      else if(pk==='boulder'){add('whoosh_heavy',{gain:0.62,rate:0.78});add('body_fall',{gain:0.36,delayMs:12});}
      else if(pk==='buckshot'){add('gun_shot',{gain:0.94});add('shell_clink',{gain:0.54,delayMs:120});}
      else if(pk==='bubble'){add('coffee_splash',{gain:0.42,rate:1.25});add('whoosh_light',{gain:0.32});}
      else if(pk==='kunai'){add('iaido_cut',{gain:0.58});add('whoosh_light',{gain:0.38});}
      else if(pk==='flyswarm'){add('bored_slap',{gain:0.62,rate:1.34});add('whoosh_light',{gain:0.48,rate:1.32,delayMs:6});}
      else if(pk==='swordwave'){add('iaido_cut',{gain:0.78,rate:1.04});add('whoosh_light',{gain:0.42,rate:1.16,delayMs:6});}
      else if(pk==='flyingaxe'){add('whoosh_heavy',{gain:0.72,rate:0.78});add('stop_sign_clang',{gain:0.44,rate:0.74,delayMs:10});}
      else if(pk==='banana'){add('whoosh_light',{gain:0.52,rate:1.24});add('bored_slap',{gain:0.34,rate:1.30,delayMs:6});}
      else if(pk==='shuriken'){add('iaido_cut',{gain:0.68,rate:1.32});add('whoosh_light',{gain:0.46,rate:1.35,delayMs:4});}
      else if(pk==='holywave'){add('iaido_cut',{gain:0.84,rate:0.84});add('parry',{gain:0.48,rate:0.92,delayMs:10});}
      else if(pk==='holycross'){add('whoosh_heavy',{gain:0.50,rate:1.06});add('chopstick_clack',{gain:0.56,rate:0.80,delayMs:6});}
      else{add('whoosh_light',{gain:0.42});}
    }
    else if(cue==='shovel_clang'||cue==='shovel_heavy'){const h=cue==='shovel_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.84:0.72,rate:cRate});add('stop_sign_clang',{gain:h?0.96:0.82,rate:h?0.96:1.08,delayMs:4});add('skid_dirt',{gain:0.48,delayMs:16});if(h)duckBgm(-9,190);}
    else if(cue==='dirt_clod'){add('skid_dirt',{gain:0.82});add('body_fall',{gain:0.52,rate:1.18,delayMs:6});}
    else if(cue==='mace_clang'||cue==='mace_heavy'||cue==='bucket_clang'){const h=cue==='mace_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.88:0.76,rate:cRate});add('stop_sign_clang',{gain:0.96,rate:cue==='bucket_clang'?0.76:0.84,delayMs:4});add('robo_metal_hit',{gain:0.76,delayMs:10});if(h)duckBgm(-9,190);}
    else if(cue==='paper_slap'||cue==='paper_heavy'||cue==='card_flick'){const h=cue==='paper_heavy';add(h?'hit_heavy':'hit_light',{gain:h?0.78:0.62,rate:cRate});add('bored_slap',{gain:h?0.96:0.82,rate:cue==='card_flick'?1.24:0.98,delayMs:4});add('paper_debris',{gain:h?0.92:0.78,delayMs:8});if(h)duckBgm(-8,170);}
    else if(cue==='rock_smash'||cue==='cave_quake'){add('ground_bounce',{gain:0.98,rate:cue==='cave_quake'?0.80:0.92});add('hit_heavy',{gain:0.88,rate:0.88,delayMs:6});add('body_fall',{gain:0.72,delayMs:16});duckBgm(-9.5,210);}
    else if(cue==='swatter_slap'||cue==='swatter_heavy'){const h=cue==='swatter_heavy';add('bored_slap',{gain:h?1.0:0.88,rate:h?1.18:1.30});add(h?'gavel_stamp':'whoosh_light',{gain:h?0.76:0.46,rate:1.24,delayMs:6});if(h)duckBgm(-8,170);}
    else if(cue==='ronin_slash'||cue==='ronin_heavy'){const h=cue==='ronin_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.76:0.64,rate:cRate});add('iaido_cut',{gain:h?0.98:0.86,rate:h?0.96:1.06,delayMs:4});if(h){add('parry',{gain:0.52,rate:1.12,delayMs:14});duckBgm(-9,190);}}
    else if(cue==='axe_chop'||cue==='axe_heavy'){const h=cue==='axe_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.90:0.78,rate:0.88});add('stop_sign_clang',{gain:h?0.96:0.82,rate:0.72,delayMs:4});add('ground_bounce',{gain:h?0.96:0.74,rate:0.80,delayMs:10});if(h)duckBgm(-9.5,210);}
    else if(cue==='monkey_slap'||cue==='monkey_heavy'){const h=cue==='monkey_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.88:0.74,rate:1.14});add('bag_thump',{gain:h?0.94:0.82,rate:1.16,delayMs:4});if(h){add('ground_bounce',{gain:0.86,rate:1.04,delayMs:10});duckBgm(-9,190);}}
    else if(cue==='ninja_slash'||cue==='ninja_heavy'){const h=cue==='ninja_heavy';add(h?'hit_heavy':'hit_light',{gain:h?0.78:0.62,rate:1.18});add('iaido_cut',{gain:h?0.98:0.86,rate:1.24,delayMs:2});if(h){add('iaido_cut',{gain:0.74,rate:1.38,delayMs:16});duckBgm(-9,190);}}
    else if(cue==='paladin_slash'||cue==='paladin_heavy'){const h=cue==='paladin_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.90:0.76,rate:0.86});add('iaido_cut',{gain:h?0.98:0.86,rate:0.82,delayMs:4});add('stop_sign_clang',{gain:h?0.88:0.68,rate:0.76,delayMs:10});if(h){add('ground_bounce',{gain:0.84,rate:0.82,delayMs:14});duckBgm(-9.5,210);}}
    else if(normCue==='priest_smite'||normCue==='priest_heavy'){const h=(normCue==='priest_heavy'||multiBeat===2)&&multiBeat!==1;if(h){add('gavel_stamp',{gain:0.98,rate:0.88});add('chair_smash',{gain:0.84,rate:0.92,delayMs:5});add('guitar_body_hit',{gain:0.88,rate:0.86,delayMs:2});playWoodCrossSynth(true,cRate*0.90,pan,0,1.0);duckBgm(-9,200);}else{add('guitar_body_hit',{gain:0.92,rate:cRate*(multiBeat===1?1.10:1.0)});add('gavel_stamp',{gain:multiBeat===1?0.70:0.86,rate:multiBeat===1?1.16:1.06,delayMs:3});add('chopstick_clack',{gain:0.52,rate:0.82,delayMs:5});playWoodCrossSynth(false,cRate*(multiBeat===1?1.08:1.0),pan,0,0.88);}}
    else if(cue==='staff_crack'||cue==='staff_heavy'){const h=cue==='staff_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.86:0.70,rate:1.06});add('bone_clack',{gain:h?0.96:0.82,rate:h?0.92:1.12,delayMs:2});if(h){add('whoosh_heavy',{gain:0.72,rate:1.16,delayMs:8});duckBgm(-9,190);}}
    else if(cue==='kaze_slash'||cue==='kaze_heavy'){const h=cue==='kaze_heavy';add(h?'hit_heavy':'hit_light',{gain:h?0.78:0.62,rate:1.22});add('iaido_cut',{gain:h?0.98:0.86,rate:1.28,delayMs:2});if(h){add('iaido_cut',{gain:0.78,rate:1.42,delayMs:14});duckBgm(-9,190);}}
    else if(cue==='bat_crack'||cue==='bat_homerun'){const h=cue==='bat_homerun';add('gavel_stamp',{gain:h?1.0:0.88,rate:h?1.32:1.24});add(h?'ring_bell':'bone_clack',{gain:h?0.96:0.74,rate:h?1.42:1.18,delayMs:4});if(h){add('ko_boom',{gain:0.72,delayMs:12});duckBgm(-10,240);}}
    else if(cue==='buster_slash'||cue==='buster_heavy'){const h=cue==='buster_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.92:0.78,rate:0.82});add('iaido_cut',{gain:h?0.98:0.86,rate:0.78,delayMs:4});add('stop_sign_clang',{gain:h?0.88:0.66,rate:0.72,delayMs:10});if(h){add('ground_bounce',{gain:0.84,rate:0.80,delayMs:14});duckBgm(-9.5,220);}}
    else if(cue==='shield_bash'||cue==='shield_heavy'){const h=cue==='shield_heavy';add('stop_sign_clang',{gain:h?0.98:0.86,rate:h?0.82:0.94});add('parry',{gain:h?0.88:0.70,rate:0.96,delayMs:6});if(h)duckBgm(-9,190);}
    else if(cue==='lance_pierce'||cue==='lance_heavy'){const h=cue==='lance_heavy';add('iaido_cut',{gain:h?0.98:0.86,rate:0.90});add('parry',{gain:h?0.84:0.62,rate:1.08,delayMs:8});if(h)duckBgm(-9,190);}
    else if(cue==='noir_punch'||cue==='noir_heavy'){const h=cue==='noir_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.98:0.84,rate:0.86});add('body_fall',{gain:h?0.86:0.64,rate:0.90,delayMs:8});if(h)duckBgm(-9,200);}
    else if(cue==='sniper_lock'){add('ui_tick',{gain:0.68,rate:1.62,spread:0.01});add('ui_tick',{gain:0.52,rate:1.88,delayMs:55,spread:0.01});}
    else if(cue==='sniper_shot'||cue==='sniper_heavy'){const h=cue==='sniper_heavy';add('gun_shot',{gain:h?1.0:0.92,rate:h?0.92:1.12});add('iaido_cut',{gain:0.72,rate:1.38,delayMs:4});add('shell_clink',{gain:0.62,delayMs:120});if(h)duckBgm(-9.5,220);}
    else if(cue==='kingpin_slam'||cue==='kingpin_heavy'){const h=cue==='kingpin_heavy';add('ground_bounce',{gain:1.0,rate:0.72});add('hit_heavy',{gain:0.94,rate:0.80,delayMs:4});if(h){add('ko_boom',{gain:0.84,rate:0.84,delayMs:10});duckBgm(-10,240);}}
    else if(cue==='whip_crack'||cue==='whip_heavy'){const h=cue==='whip_heavy';add('tail_whip',{gain:h?1.0:0.88,rate:h?1.16:1.28});add('stop_sign_clang',{gain:h?0.78:0.58,rate:1.26,delayMs:8});if(h)duckBgm(-9,190);}
    else if(cue==='c4_plant'){add('ui_tick',{gain:0.64,rate:1.48});add('land',{gain:0.52,rate:1.18,delayMs:18});}
    else if(cue==='c4_boom'||cue==='demo_blast'){add('ko_boom',{gain:1.0,rate:0.94});add('ground_bounce',{gain:0.92,rate:0.82,delayMs:8});duckBgm(-10.5,260);}
    else if(cue==='flashbang'){add('super_flash',{gain:0.82,rate:1.38});add('ring_bell',{gain:0.76,rate:1.56,delayMs:6});duckBgm(-9,200);}
    else if(cue==='drone_zap'){add('taser_zap',{gain:0.74,rate:1.34});add('ui_tick',{gain:0.48,rate:1.52,delayMs:12});}
    else if(cue==='sai_cut'||cue==='sai_heavy'){const h=cue==='sai_heavy';add('iaido_cut',{gain:h?0.98:0.86,rate:1.34});add('parry',{gain:h?0.80:0.58,rate:1.30,delayMs:10});if(h)duckBgm(-9,190);}
    else if(cue==='samus_charge'){add('taser_zap',{gain:0.36,rate:1.18});add('super_flash',{gain:0.26,rate:1.08,delayMs:10});}
    else if(cue==='samus_shot'||cue==='samus_laser'){const h=cue==='samus_laser';add('taser_zap',{gain:h?1.0:0.90,rate:h?0.78:1.04});add('ko_boom',{gain:h?0.92:0.72,rate:1.12,delayMs:8});if(h)duckBgm(-10,260);}
    else if(cue==='morph_bomb'){add('ko_boom',{gain:0.78,rate:1.28});add('taser_zap',{gain:0.54,rate:1.22,delayMs:6});}
    else if(cue==='yoga_breath'){add('super_flash',{gain:0.54,rate:1.28});add('ring_bell',{gain:0.66,rate:1.48,delayMs:12});}
    else if(cue==='yoga_strike'||cue==='yoga_heavy'){const h=cue==='yoga_heavy';add(h?'hit_heavy':'hit_med',{gain:h?0.86:0.72,rate:1.08});add('whoosh_light',{gain:0.64,rate:1.22,delayMs:4});if(h){add('ring_bell',{gain:0.64,rate:1.44,delayMs:10});duckBgm(-8.5,180);}}

    // ---- SMASH CHARGE, JUDGE 9!, STOP SIGN, ARCING PROPS & AIR METEOR SPIKE FOLEY ----
    else if(cue==='chargeStart'){add('super_flash',{gain:0.24,rate:0.76,spread:0.02});add('whoosh_light',{gain:0.22,rate:0.82});}
    else if(cue==='chargeMax'){add('super_flash',{gain:0.44,rate:1.24,spread:0.015});add('parry',{gain:0.46,rate:1.18,delayMs:8,spread:0.015});}
    else if(cue==='chargeRelease'){add('whoosh_heavy',{gain:0.78,rate:0.94});add('hit_heavy',{gain:0.34,rate:1.12,delayMs:10});}
    else if(cue==='chargeReleaseMax'){add('whoosh_heavy',{gain:0.92,rate:0.86});add('hit_heavy',{gain:0.54,rate:0.96,delayMs:8});add('hit_ko',{gain:0.44,rate:1.14,delayMs:12});duckBgm(-8,170);}
    else if(cue==='judge_nine'){add('gavel_stamp',{gain:0.98,spread:0.015});add('hit_ko',{gain:0.94,delayMs:6,spread:0.015});add('ring_bell',{gain:0.96,delayMs:18,spread:0.015,pan:0});add('ko_boom',{gain:0.72,delayMs:10});duckBgm(-11,340);}
    else if(cue==='stop_sign'){add('stop_sign_clang',{gain:0.98,rate:cRate});add('hit_heavy',{gain:0.64,rate:cRate});duckBgm(-9,190);}
    else if(cue==='stop_sign_ground'){add('stop_sign_ground',{gain:0.96,rate:1.0});duckBgm(-7,150);}
    else if(cue==='grenade_bounce'){add('grenade_bounce',{gain:0.88,rate:1.04});}
    else if(cue==='grenade_pop'){add('ko_boom',{gain:0.82,rate:1.16});add('gun_shot',{gain:0.84,delayMs:8});add('shell_clink',{gain:0.48,delayMs:120});duckBgm(-9.5,220);}
    else if(cue==='alien_acid'){add('hit_med',{gain:0.70,rate:cRate});add('alien_hiss',{gain:0.88,rate:1.12,delayMs:8});add('soda_splash',{gain:0.62,rate:1.15,delayMs:14});}
    else if(cue==='meteor_spike'){add('hit_ko',{gain:0.86,rate:1.06});add('ground_bounce',{gain:0.92,delayMs:12});add('whoosh_heavy',{gain:0.62,rate:0.82});duckBgm(-10,240);}
    // ---- SUPER FLASH START STINGERS ----
    else if(cue==='super_ryu'){add('super_flash',{gain:0.94});add('taser_zap',{gain:0.78,delayMs:20});duckBgm(-10,260);}
    else if(cue==='super_honda'){add('super_flash',{gain:0.92});add('gun_shot',{gain:0.96,rate:0.86,delayMs:18});add('shell_clink',{gain:0.58,delayMs:148});duckBgm(-10,260);}
    else if(cue==='super_blanka'){add('super_flash',{gain:0.92});add('alien_hiss',{gain:0.90,delayMs:18});duckBgm(-10,260);}
    else if(cue==='super_guile'){add('super_flash',{gain:0.92});add('guitar_strum',{gain:0.90,delayMs:16});duckBgm(-10,260);}
    else if(cue==='super_ken'){add('super_flash',{gain:0.92});add('skull_pop',{gain:0.84,delayMs:16});add('bone_clack',{gain:0.70,delayMs:48});duckBgm(-10,260);}
    else if(cue==='super_chunli'){add('super_flash',{gain:0.92});add('bag_thump',{gain:0.82,delayMs:16});add('coin_jingle',{gain:0.86,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_zangief'){add('super_flash',{gain:0.92});add('body_fall',{gain:0.88,delayMs:16});add('ground_bounce',{gain:0.76,delayMs:26});duckBgm(-10,260);}
    else if(cue==='super_dhalsim'){add('super_flash',{gain:0.92});add('robo_metal_hit',{gain:0.86,delayMs:16});add('hydraulic_hiss',{gain:0.78,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_nib'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.90,delayMs:14});add('chopstick_clack',{gain:0.74,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_bored'){add('super_flash',{gain:0.92});add('bored_sigh',{gain:0.94,delayMs:20});duckBgm(-10,260);}
    else if(cue==='super_robber'){add('super_flash',{gain:0.92});add('bank_alarm',{gain:0.88,delayMs:18});add('cash_rustle',{gain:0.62,delayMs:36});duckBgm(-10,260);}
    else if(cue==='super_neo'){add('super_flash',{gain:0.92});add('taser_zap',{gain:0.78,delayMs:16});add('hydraulic_hiss',{gain:0.62,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_bolt'){add('super_flash',{gain:0.92});add('hydraulic_hiss',{gain:0.84,delayMs:14});add('gun_shot',{gain:0.90,rate:0.88,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_kuro'){add('super_flash',{gain:0.94});add('iaido_cut',{gain:0.82,delayMs:14});add('hit_heavy',{gain:0.72,delayMs:26});duckBgm(-10,260);}
    else if(cue==='super_roller'){add('super_flash',{gain:0.92});add('coin_jingle',{gain:0.88,delayMs:14});add('ring_bell',{gain:0.88,delayMs:26,pan:0});duckBgm(-10,260);}
    else if(cue==='super_bubba'){add('super_flash',{gain:0.92});add('stop_sign_clang',{gain:0.96,rate:0.88,delayMs:14});add('skid_dirt',{gain:0.72,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_janitor'){add('super_flash',{gain:0.92});add('hydraulic_hiss',{gain:0.88,delayMs:16});add('robo_metal_hit',{gain:0.74,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_bride'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.96,delayMs:14});duckBgm(-10,260);}
    else if(cue==='super_ash'){add('super_flash',{gain:0.92});add('tire_screech',{gain:0.76,delayMs:14});add('gun_shot',{gain:0.94,rate:0.86,delayMs:26});duckBgm(-10,260);}
    else if(cue==='super_rocky'){add('super_flash',{gain:0.92});add('ring_bell',{gain:0.92,delayMs:16,pan:0});add('bag_thump',{gain:0.84,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_knight'){add('super_flash',{gain:0.92});add('stop_sign_clang',{gain:0.96,rate:0.76,delayMs:14});add('robo_metal_hit',{gain:0.86,delayMs:26});duckBgm(-10,260);}
    else if(cue==='super_news'){add('super_flash',{gain:0.92});add('paper_debris',{gain:0.94,delayMs:14});add('bored_slap',{gain:0.88,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_caveman'){add('super_flash',{gain:0.92});add('ground_bounce',{gain:0.98,rate:0.78,delayMs:14});add('ko_boom',{gain:0.78,delayMs:26});duckBgm(-10,260);}
    else if(cue==='super_swatter'){add('super_flash',{gain:0.92});add('bored_slap',{gain:0.98,rate:1.22,delayMs:14});add('gavel_stamp',{gain:0.78,rate:1.18,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_ronin'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.98,rate:0.96,delayMs:12});add('parry',{gain:0.76,rate:1.14,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_axeman'){add('super_flash',{gain:0.92});add('ground_bounce',{gain:0.98,rate:0.74,delayMs:14});add('stop_sign_clang',{gain:0.90,rate:0.70,delayMs:22});add('ko_boom',{gain:0.76,delayMs:30});duckBgm(-10,260);}
    else if(cue==='super_monkey'){add('super_flash',{gain:0.92});add('bag_thump',{gain:0.94,rate:1.14,delayMs:14});add('ground_bounce',{gain:0.90,rate:1.04,delayMs:26});duckBgm(-10,260);}
    else if(cue==='super_ninja'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.98,rate:1.26,delayMs:10});add('iaido_cut',{gain:0.88,rate:1.38,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_paladin'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.98,rate:0.80,delayMs:12});add('parry',{gain:0.84,rate:0.92,delayMs:22});add('ground_bounce',{gain:0.88,rate:0.80,delayMs:30});duckBgm(-10,260);}
    else if(cue==='super_priest'){add('super_flash',{gain:0.92});add('gavel_stamp',{gain:0.98,rate:0.84,delayMs:12});add('chair_smash',{gain:0.86,rate:0.88,delayMs:22});add('guitar_body_hit',{gain:0.84,rate:0.82,delayMs:16});playWoodCrossSynth(true,0.85,pan,12,1.0);duckBgm(-10,260);}
    else if(cue==='super_shaolin'){add('super_flash',{gain:0.92});add('bone_clack',{gain:0.96,rate:0.94,delayMs:10});add('whoosh_heavy',{gain:0.88,rate:1.22,delayMs:20});add('hit_heavy',{gain:0.84,rate:1.0,delayMs:30});duckBgm(-10,260);}
    else if(cue==='super_kaze'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.98,rate:1.30,delayMs:10});add('iaido_cut',{gain:0.90,rate:1.44,delayMs:22});add('parry',{gain:0.72,rate:1.24,delayMs:32});duckBgm(-10,260);}
    else if(cue==='super_batter'){add('super_flash',{gain:0.92});add('gavel_stamp',{gain:0.98,rate:1.34,delayMs:12});add('ring_bell',{gain:0.96,rate:1.42,delayMs:22,pan:0});duckBgm(-10,260);}
    else if(cue==='super_buster'){add('super_flash',{gain:0.94});add('iaido_cut',{gain:0.98,rate:0.78,delayMs:12});add('stop_sign_clang',{gain:0.92,rate:0.72,delayMs:24});add('ko_boom',{gain:0.82,delayMs:34});duckBgm(-10,260);}
    else if(cue==='super_aegis'){add('super_flash',{gain:0.92});add('stop_sign_clang',{gain:0.98,rate:0.84,delayMs:12});add('parry',{gain:0.90,rate:0.96,delayMs:22});duckBgm(-10,260);}
    else if(cue==='super_lancer'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.98,rate:0.88,delayMs:12});add('parry',{gain:0.84,rate:1.06,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_noir'){add('super_flash',{gain:0.92});add('gun_shot',{gain:0.94,rate:0.88,delayMs:14});add('body_fall',{gain:0.90,delayMs:28});duckBgm(-10,260);}
    else if(cue==='super_sniper'){add('super_flash',{gain:0.92});add('ui_tick',{gain:0.82,rate:1.72,delayMs:8});add('gun_shot',{gain:1.0,rate:0.90,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_kingpin'){add('super_flash',{gain:0.94});add('ground_bounce',{gain:1.0,rate:0.70,delayMs:12});add('ko_boom',{gain:0.94,rate:0.82,delayMs:24});duckBgm(-10.5,280);}
    else if(cue==='super_whip'){add('super_flash',{gain:0.92});add('tail_whip',{gain:0.98,rate:1.14,delayMs:10});add('stop_sign_clang',{gain:0.84,rate:1.24,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super_breacher'){add('super_flash',{gain:0.92});add('gun_shot',{gain:0.98,rate:0.82,delayMs:12});add('ring_bell',{gain:0.78,rate:1.52,delayMs:22});duckBgm(-10,260);}
    else if(cue==='super_demoman'){add('super_flash',{gain:0.94});add('ko_boom',{gain:1.0,rate:0.92,delayMs:14});add('ground_bounce',{gain:0.92,delayMs:26});duckBgm(-10.5,280);}
    else if(cue==='super_recon'){add('super_flash',{gain:0.92});add('taser_zap',{gain:0.88,rate:1.28,delayMs:12});add('ko_boom',{gain:0.88,rate:1.04,delayMs:26});duckBgm(-10,260);}
    else if(cue==='super_elektra'){add('super_flash',{gain:0.92});add('iaido_cut',{gain:0.98,rate:1.34,delayMs:10});add('parry',{gain:0.88,rate:1.28,delayMs:22});duckBgm(-10,260);}
    else if(cue==='super_samus'){add('super_flash',{gain:0.94});add('taser_zap',{gain:1.0,rate:0.76,delayMs:12});add('ko_boom',{gain:0.94,rate:1.08,delayMs:24});duckBgm(-10.5,280);}
    else if(cue==='super_yogamom'){add('super_flash',{gain:0.92});add('ring_bell',{gain:0.88,rate:1.44,delayMs:12});add('whoosh_heavy',{gain:0.86,rate:1.12,delayMs:24});duckBgm(-10,260);}
    else if(cue==='super'||cue.startsWith('super_')){add('super_flash',{gain:0.94});duckBgm(-10,260);}

    // ---- DEFENSE, COUNTER-HIT, PHYSICS, LEDGE/RECOVERY/DODGE, BORED TICKETS, BLAST KO & UI ----
    else if(cue==='perfectBlock'||cue==='parry'){add('parry',{gain:0.98,spread:0.02});duckBgm(-9,190);}
    else if(cue==='counterHit'){add('hit_counter',{gain:0.96,delayMs:6});duckBgm(-9.5,210);}
    else if(cue==='ledgeGrab'){add('land',{gain:0.64,rate:1.18,spread:0.03});add('skid_dirt',{gain:0.46,rate:1.24,delayMs:8,spread:0.03});}
    else if(cue==='ledgeTrump'){add('skull_pop',{gain:0.74,rate:1.16,spread:0.03});add('whoosh_light',{gain:0.48,rate:1.22,delayMs:6});}
    else if(cue==='upRecovery'){add('whoosh_heavy',{gain:0.70,rate:1.24,spread:0.03});add('dash_whoosh',{gain:0.56,rate:1.28,delayMs:10});add('super_flash',{gain:0.24,rate:1.18,delayMs:4,spread:0.02});}
    else if(cue==='dodge'){add('dash_whoosh',{gain:0.54,rate:1.16,spread:0.03});add('whoosh_light',{gain:0.36,rate:1.20,delayMs:6});}
    else if(cue==='fastFallSpark'){add('ui_tick',{gain:0.34,rate:1.38,spread:0.02});add('whoosh_light',{gain:0.22,rate:1.32});}
    else if(cue==='takeANumberAbsorb'){add('shell_clink',{gain:0.62,rate:1.30,spread:0.02});add('ui_tick',{gain:0.56,rate:1.22,delayMs:8,spread:0.02});add('cash_rustle',{gain:0.40,rate:1.16,delayMs:14});}
    else if(cue==='takeANumberRelease'){add('ko_boom',{gain:0.90,rate:1.08,spread:0.02});add('ring_bell',{gain:0.86,delayMs:12,rate:1.06,spread:0.015,pan:0});add('cash_rustle',{gain:0.80,rate:0.88,delayMs:16});duckBgm(-10,280);}
    else if(cue==='blastKO'){
      add('ko_boom',{gain:1.0,spread:0.015});
      add('hit_ko',{gain:0.94,delayMs:8,spread:0.015});
      add('grunt_hit',{gain:0.44,rate:0.82,delayMs:16,spread:0.04});
      add('ring_bell',{gain:0.74,delayMs:42,spread:0.015,pan:0});
      duckBgm(-10,360);
    }
    else if(cue==='block'||cue==='block_1'||cue==='block_2'||cue==='block_3'){
      const r=cue==='block_2'?1.03:cue==='block_3'?1.06:1.0;
      add('block',{gain:0.84,rate:r});
    }
    else if(cue==='guardBreak'){add('guard_break',{gain:0.96});duckBgm(-9.5,220);}
    else if(cue==='coma'){add('body_fall',{gain:0.56});add('parry',{gain:0.26,rate:0.84,delayMs:20});}
    else if(cue==='throw'){add('hit_heavy',{gain:0.88});add('body_fall',{gain:0.78,delayMs:18});duckBgm(-9,190);}
    else if(cue==='groundPound'){add('ground_bounce',{gain:0.94});add('hit_heavy',{gain:0.72,delayMs:10});duckBgm(-9,200);}
    else if(cue==='groundBounce'){add('ground_bounce',{gain:0.96,spread:0.025});duckBgm(-9,200);}
    else if(cue==='wallBounce'){add('wall_bounce',{gain:meta?.koSplat?1.0:0.96,spread:0.025});duckBgm(-9.5,220);}
    else if(cue==='dash'){add('dash_whoosh',{gain:meta?.back?0.56:0.64,rate:meta?.back?1.08:0.98});}
    else if(cue==='skid'){add('skid_dirt',{gain:0.58});}
    else if(cue==='body_fall'){add('body_fall',{gain:0.80});}
    else if(cue==='land'){add('land',{gain:0.48});}
    else if(cue==='step'){add('step',{gain:0.24,spread:0.05});}
    else if(cue==='doubleJump'){add('whoosh_light',{gain:0.44,rate:1.18,spread:0.03});add('dash_whoosh',{gain:0.24,rate:1.25,delayMs:10});}
    else if(cue==='dropThrough'){add('whoosh_light',{gain:0.24,rate:0.84,spread:0.03});}
    else if(cue==='jump'||cue==='airLift'){add('whoosh_light',{gain:0.38,rate:1.05});add('land',{gain:0.22,rate:1.06});}
    else if(cue==='volley'){add('gun_shot',{gain:0.88});add('shell_clink',{gain:0.48,delayMs:135});duckBgm(-8,160);}
    else if(['hadouken','shoryuken','sonic','yoga','tiger','special','charge'].includes(cue)){add('whoosh_heavy',{gain:0.64});add('super_flash',{gain:0.34,delayMs:10});}
    else if(cue==='ko_boom'||cue==='koKillCam'||cue==='finisher'){
      if(audio.currentTime-lastKoBoomTime>0.22){
        lastKoBoomTime=audio.currentTime;
        add('ko_boom',{gain:1.0,spread:0.015});
        if(atkId==='honda'){add('gun_shot',{gain:0.78,delayMs:12});add('shell_clink',{gain:0.54,delayMs:145});}
        else if(atkId==='guile')add('guitar_smash',{gain:0.74,delayMs:14});
        else if(atkId==='chunli'){add('bag_thump',{gain:0.74,delayMs:12});add('coin_jingle',{gain:0.68,delayMs:24});}
        else if(atkId==='ken')add('skull_pop',{gain:0.74,delayMs:14});
        else if(atkId==='blanka')add('alien_hiss',{gain:0.74,delayMs:16});
        else if(atkId==='zangief')add('bottle_smash',{gain:0.78,delayMs:14});
        else if(atkId==='dhalsim')add('robo_metal_hit',{gain:0.82,delayMs:14});
        else if(atkId==='nib')add('iaido_cut',{gain:0.74,delayMs:14});
        else if(atkId==='bored')add('bored_sigh',{gain:0.86,delayMs:24});
        else if(atkId==='robber'){add('sack_thud',{gain:0.74,delayMs:12});add('cash_rustle',{gain:0.66,delayMs:24});}
        else if(atkId==='priest'){add('gavel_stamp',{gain:0.88,rate:0.86,delayMs:12});add('chair_smash',{gain:0.78,rate:0.90,delayMs:18});}
        duckBgm(-11,380);
      }
    }
    else if(cue==='ko'){
      if(audio.currentTime-lastKoBoomTime>0.40){
        add('hit_ko',{gain:0.96,spread:0.02});
        add('ring_bell',{gain:0.86,delayMs:40,spread:0.015,pan:0});
      }
      duckBgm(-10,320);
    }
    else if(cue==='fight'){add('ring_bell',{gain:0.82,spread:0.015,pan:0});}
    else if(cue==='round'){add('ui_confirm',{gain:0.56,rate:0.94,pan:0});}
    else if(cue==='win'||cue==='finish'||cue==='perfect'){
      if(meta?.winnerId==='bored'){add('bored_sigh',{gain:0.90,delayMs:45,spread:0.02});}
      else{add('ring_bell',{gain:0.62,rate:1.03,spread:0.015,pan:0});}
    }
    else if(cue==='lose'){add('body_fall',{gain:0.54,rate:0.90,pan:0});}
    else if(cue==='sketch_flip'){add('sketch_flip',{gain:0.76,spread:0.03,pan:0});}
    else if(cue==='select'){add('ui_tick',{gain:0.64,spread:0.03,pan:0});}
    else if(cue==='start'||cue==='coin'||cue==='versus'||cue==='bonus'){add('ui_confirm',{gain:0.74,spread:0.02,pan:0});}
    else{add('hit_med',{gain:0.76});}
    if(meta?.charged>=0.75&&cue!=='chargeRelease'&&cue!=='chargeReleaseMax'&&cue!=='judge_nine'){add('hit_ko',{gain:0.48,rate:1.04,delayMs:6});}
    if(meta?.bellRing&&cue!=='judge_nine'){add('ring_bell',{gain:0.86,delayMs:18,spread:0.015,pan:0});}
    if(meta?.iaidoCut&&cue!=='super_nib'){add('iaido_cut',{gain:0.96,delayMs:6});}

    foleyCueCount++;
    foleyLastCue=cue;
    foleyLastLayers=layers;
  }
  // Custom Responsive Web Audio Combat & Character Sound Synthesizer (classic fallback when WW_SFX_BANK absent)
  let noiseBuf=null;
  function getNoise(){
    if(noiseBuf||!audio)return noiseBuf;
    const len=audio.sampleRate*.28;noiseBuf=audio.createBuffer(1,len,audio.sampleRate);
    const d=noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    return noiseBuf;
  }
  function punchAudio(cue,meta){
    if(!audio||!master)return;
    if(isInk&&hasFoleyBank){foleyAudio(cue,meta);return;}
    if(isInk?sfxMuted:muted)return;
    const t=audio.currentTime;
    const tone=(type,f0,f1,dur,vol,delay=0)=>{
      const s=t+delay,o=audio.createOscillator(),g=audio.createGain();
      o.type=type;o.frequency.setValueAtTime(f0,s);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),s+dur);
      g.gain.setValueAtTime(.0008,s);g.gain.linearRampToValueAtTime(vol,s+.002);g.gain.exponentialRampToValueAtTime(.001,s+dur);
      o.connect(g);g.connect(master);o.start(s);o.stop(s+dur+.012);
    };
    const burst=(freq,q,dur,vol,delay=0,type='bandpass')=>{
      const nb=getNoise();if(!nb)return;
      const s=t+delay,src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();
      src.buffer=nb;f.type=type;f.frequency.setValueAtTime(freq,s);f.Q.value=q;
      g.gain.setValueAtTime(vol,s);g.gain.exponentialRampToValueAtTime(.001,s+dur);
      src.connect(f);f.connect(g);g.connect(master);src.start(s);src.stop(s+dur+.012);
    };
    // Crisp high-mid slap/crack transient + chest-punch sub thump so every impact locks tightly to frame 0 of hitstop!
    const impactCore=(heavy,pitchMul)=>{
      if(heavy){
        burst(3400,1.2,.024,.52,0,'highpass');
        burst(1050,.85,.095,.54);
        tone('sine',142*pitchMul,26,.175,.82);
        tone('sawtooth',245*pitchMul,54,.08,.24);
      }else{
        burst(3100,1.5,.018,.38,0,'highpass');
        burst(1480,1.25,.052,.36);
        tone('sine',175*pitchMul,42,.092,.58);
      }
    };
    const combo=Math.max(game?.f?.[0]?.combo||0,game?.f?.[1]?.combo||0);
    const multiBeat=cue.endsWith('_1')?1:cue.endsWith('_2')?2:0;
    const normCue=multiBeat?cue.slice(0,-2):cue;
    const pitch=Math.pow(1.055,Math.min(combo,10))*(multiBeat===1?1.05:multiBeat===2?0.96:1);
    const isHeavyCue=(normCue.endsWith('_heavy')||(multiBeat===2))&&multiBeat!==1;
    const baseCue=normCue.endsWith('_heavy')?normCue.slice(0,-6):normCue;
    // ---- DISTINCT PUNCH / KICK / CHARACTER SWING WHOOSHES (synced to limb extension frame!) ----
    if(cue==='swing'||cue==='swing_punch'){burst(2100,2.0,.052,.17);tone('triangle',360,165,.042,.08);}
    else if(cue==='swing_punch_heavy'){burst(1350,1.4,.085,.22);tone('triangle',320,105,.075,.14);}
    else if(cue==='swing_punch_up'){burst(1550,1.7,.085,.20);tone('triangle',260,680,.085,.13);}
    else if(cue==='swing_punch_over'){burst(920,1.35,.105,.22);tone('triangle',440,130,.10,.14);}
    else if(cue==='swing_kick'){burst(1250,1.5,.072,.20);tone('sine',230,92,.068,.11);}
    else if(cue==='swing_kick_heavy'){burst(920,1.2,.095,.24);tone('sine',240,72,.09,.15);}
    else if(cue==='swing_kick_up'){burst(1450,1.5,.095,.21);tone('sine',240,580,.095,.13);}
    else if(cue==='swing_kick_over'){burst(840,1.25,.11,.23);tone('sine',360,105,.105,.14);}
    else if(cue==='swing_pan'){burst(1450,1.6,.075,.20);tone('triangle',720,480,.065,.13);}
    else if(cue==='swing_robo'){tone('sawtooth',180,520,.075,.12);burst(1350,1.7,.065,.16);}
    else if(cue==='swing_chop'){burst(3400,2.6,.042,.19);tone('square',1240,760,.028,.09);}
    else if(cue==='swing_heel'){burst(2800,2.2,.055,.19);tone('triangle',1780,860,.042,.12);}
    else if(cue==='swing_guitar'){burst(1180,1.5,.08,.19);tone('triangle',290,210,.065,.11);tone('triangle',435,380,.05,.07,.012);}
    else if(cue==='swing_purse'){burst(1100,1.4,.082,.20);tone('sine',260,115,.07,.11);tone('sine',3200,2700,.035,.07,.018);}
    else if(cue==='swing_heavy'){burst(740,1.1,.115,.24);tone('sine',190,62,.10,.16);}
    else if(cue==='swing_flare'){burst(1700,1.7,.085,.21);tone('triangle',280,520,.08,.12);}
    else if(cue==='swing_splash'){burst(2850,1.4,.055,.21);tone('sine',520,1260,.048,.11);burst(4800,1.6,.042,.15,.01,'highpass');}
    else if(cue==='swing_whip'){burst(3650,1.8,.055,.22);tone('triangle',1680,460,.052,.14);}
    else if(cue==='swing_burnout'){tone('sawtooth',135,360,.095,.16);tone('triangle',2150,1520,.08,.11,.015);burst(1650,1.5,.09,.22);}
    else if(cue==='swing_gun'){burst(2600,1.8,.055,.19);tone('square',1120,540,.032,.10);tone('triangle',320,160,.05,.09,.01);}
    else if(cue==='swing_alien'){burst(4300,2.1,.065,.20);tone('sawtooth',860,1540,.052,.09);}
    else if(cue==='swing_acid'){burst(5200,1.5,.07,.22,0,'highpass');tone('sine',720,1360,.05,.11);}
    else if(cue==='swing_tail'){burst(3900,1.9,.068,.24);tone('triangle',1980,420,.06,.14);}
    else if(cue==='swing_bone'){burst(2450,2.4,.048,.18);tone('triangle',1520,980,.035,.11);}
    else if(cue==='swing_sack'){burst(880,1.2,.105,.23);burst(4200,1.8,.055,.13,.015,'highpass');tone('sine',210,82,.09,.14);}
    else if(cue==='swing_wood'){burst(1320,1.8,.075,.20);tone('triangle',380,220,.055,.14);tone('sine',760,540,.032,.08,.008);}
    else if(cue==='swing_bored'){burst(1080,1.6,.075,.14);tone('sine',255,185,.085,.09);}
    // ---- DISTINCT 3-TIER PUNCH / KICK IMPACT CRUNCHES ----
    else if(cue==='hit_punch_light'){burst(3400,1.8,.016,.34,0,'highpass');burst(1750,1.5,.038,.28);tone('triangle',215*pitch,62*pitch,.058,.44);}
    else if(cue==='hit'||cue==='hit_punch'){impactCore(false,pitch);tone('triangle',205*pitch,52*pitch,.078,.30);}
    else if(cue==='heavy'||cue==='hit_punch_heavy'){impactCore(true,pitch);tone('triangle',1950,880,.042,.18);}
    else if(cue==='hit_kick_light'){burst(2800,1.6,.018,.34,0,'highpass');burst(1200,1.3,.048,.30);tone('sine',165*pitch,48*pitch,.072,.48);}
    else if(cue==='hit_kick'){impactCore(false,pitch*.92);tone('triangle',235*pitch,78,.075,.24);burst(920,1.1,.068,.38);}
    else if(cue==='hit_kick_heavy'){impactCore(true,pitch*.88);tone('triangle',210*pitch,52,.12,.34);burst(760,.82,.125,.56);}
    else if(cue==='blowout'){impactCore(true,1.0);tone('sine',110,22,.28,.86);tone('sawtooth',290,68,.16,.30);burst(780,.75,.18,.58);tone('triangle',1680,620,.09,.22,.02);}
    // ---- UNIQUE CHARACTER SIGNATURE HIT SOUNDS (layered over crisp impact core, heavy variants hit harder!) ----
    else if(baseCue==='pan'){impactCore(isHeavyCue,pitch*.95);tone('triangle',820*pitch,740*pitch,isHeavyCue?.26:.20,isHeavyCue?.42:.34);tone('square',1390*pitch,1280*pitch,.16,isHeavyCue?.22:.17);burst(2450,2.3,.08,.30);}
    else if(cue==='taser'){impactCore(false,1.05);tone('sawtooth',112,96,.18,.34);tone('square',1480,460,.14,.24);burst(3600,1.6,.15,.44);tone('sawtooth',2240,860,.11,.18,.04);}
    else if(baseCue==='coins'){impactCore(isHeavyCue,pitch);tone('sine',2680,3120,.09,.25,0);tone('sine',3420,2950,.11,.23,.028);tone('triangle',4180,3600,.12,.19,.06);}
    else if(baseCue==='robofist'){impactCore(isHeavyCue,pitch*.9);tone('sawtooth',480,185,isHeavyCue?.15:.11,isHeavyCue?.36:.28);tone('square',1240,660,.08,.22);burst(1950,1.8,.08,.40);}
    else if(baseCue==='chopstick'){impactCore(isHeavyCue,pitch*1.05);tone('triangle',1460*pitch,980*pitch,.05,.34);tone('triangle',1820*pitch,1160*pitch,.05,.30,.024);}
    else if(cue==='hashiSwear'){tone('sine',128,48,.18,.42);tone('square',1620,1480,.042,.24);tone('square',1980,1820,.048,.20,.032);}
    else if(baseCue==='chain'){impactCore(isHeavyCue,pitch);tone('triangle',2850,2100,.075,isHeavyCue?.24:.19);tone('triangle',3600,2900,.075,isHeavyCue?.20:.15,.022);}
    else if(cue==='bass808'){burst(3200,1.3,.022,.44,0,'highpass');tone('sine',112,26,.34,.88);tone('triangle',160,40,.18,.38);tone('sawtooth',520,220,.12,.18);burst(850,.9,.12,.42);}
    else if(baseCue==='guitar'){impactCore(isHeavyCue,pitch*.96);tone('triangle',220*pitch,180,isHeavyCue?.24:.19,isHeavyCue?.46:.38);tone('sawtooth',277*pitch,245,.18,.24,.010);tone('triangle',330*pitch,295,.22,.26,.022);}
    else if(cue==='dynamite'){tone('sine',105,22,.36,.86);tone('sawtooth',190,36,.22,.38);burst(520,.65,.26,.72);burst(3800,2.0,.14,.28,.03);}
    else if(baseCue==='heels'){impactCore(isHeavyCue,pitch*1.04);tone('triangle',2280,1150,.05,isHeavyCue?.36:.30);tone('triangle',2820,1400,.05,isHeavyCue?.32:.26,.035);}
    else if(cue==='glass'){impactCore(true,1.0);tone('triangle',2400,980,.15,.36);tone('square',3850,1650,.12,.26,.02);tone('sine',4900,2800,.14,.22,.045);burst(4600,1.1,.22,.60);}
    // ---- SIGNATURE MOVE FUN SFX (2-hit flourishes, splashes, burnouts, whips, clangs, snaps!) ----
    else if(cue==='guitar_double_1'){burst(3100,1.6,.016,.30,0,'highpass');tone('triangle',330*pitch,295,.11,.34,0);tone('sawtooth',415*pitch,380,.10,.22,.012);tone('triangle',494*pitch,460,.12,.24,.024);}
    else if(cue==='guitar_double_2'){impactCore(true,pitch*.94);tone('triangle',196*pitch,142,.26,.50,0);tone('sawtooth',247*pitch,205,.22,.28,.010);tone('triangle',330*pitch,262,.24,.30,.022);tone('triangle',392*pitch,310,.20,.22,.034);}
    else if(cue==='pan_clap_1'){burst(3400,1.7,.016,.34,0,'highpass');tone('triangle',940*pitch,860*pitch,.12,.34);tone('square',1560*pitch,1440*pitch,.09,.19);burst(2700,2.4,.05,.24);}
    else if(cue==='pan_clap_2'){impactCore(true,pitch*.92);tone('triangle',760*pitch,690*pitch,.30,.46);tone('square',1340*pitch,1220*pitch,.22,.25,.008);tone('triangle',1980*pitch,1820*pitch,.18,.18,.018);burst(2500,2.2,.10,.36);}
    else if(cue==='tire_burnout'){impactCore(true,pitch*.90);tone('sawtooth',2150,1320,.14,.24);tone('sawtooth',1620,980,.16,.20,.022);tone('sine',128,44,.18,.52);burst(2400,1.3,.16,.46);}
    else if(cue==='tire_bounce'){impactCore(true,pitch*.92);tone('sine',108,240,.065,.54);tone('sine',230,52,.16,.62,.04);burst(820,1.0,.11,.42);}
    else if(cue==='coin_whirl_1'){burst(3200,1.6,.016,.30,0,'highpass');tone('sine',2780,3280,.075,.26,0);tone('sine',3560,3120,.08,.22,.024);burst(1600,1.5,.045,.26);}
    else if(cue==='coin_whirl_2'){impactCore(true,pitch);tone('sine',2560,3040,.095,.28,0);tone('sine',3260,2820,.105,.26,.022);tone('triangle',3980,3480,.115,.22,.046);tone('sine',4620,4100,.12,.18,.070);}
    else if(cue==='coffee_splash'){burst(4600,1.4,.055,.36,0,'highpass');burst(2900,1.2,.075,.34,.008);tone('sine',1920,1480,.055,.22);tone('triangle',240*pitch,78,.062,.36);}
    else if(cue==='soda_splash'){burst(4300,1.3,.07,.38,0,'highpass');burst(2350,1.1,.085,.34,.01);tone('sine',490,195,.06,.28);tone('triangle',195*pitch,64,.07,.40);}
    else if(cue==='heel_whip'){impactCore(true,pitch*1.04);burst(4400,1.6,.038,.44,0,'highpass');tone('triangle',2480,1080,.06,.36);tone('triangle',3120,1450,.055,.28,.024);}
    else if(cue==='hair_whip'){impactCore(false,pitch*1.02);burst(4200,1.7,.04,.42,0,'highpass');tone('triangle',1780,440,.065,.30);burst(2900,1.5,.055,.32,.012);}
    else if(cue==='slap_double_1'){burst(3900,1.8,.018,.38,0,'highpass');burst(2100,1.4,.036,.32);tone('triangle',340*pitch,110,.048,.34);}
    else if(cue==='slap_double_2'){impactCore(true,pitch*1.06);burst(4100,1.5,.028,.48,0,'highpass');tone('triangle',2400,980,.05,.26);tone('triangle',280*pitch,75,.08,.36);}
    else if(cue==='chopstick_snap_1'){burst(3600,2.2,.015,.34,0,'highpass');tone('triangle',1580*pitch,1060*pitch,.038,.36);tone('square',2140*pitch,1620*pitch,.026,.16);}
    else if(cue==='chopstick_snap_2'){impactCore(true,pitch*1.06);tone('triangle',1760*pitch,1140*pitch,.045,.38,0);tone('triangle',2280*pitch,1420*pitch,.05,.34,.022);tone('square',2680*pitch,1880*pitch,.035,.18,.032);}
    else if(cue==='zapateado_1'){burst(3400,2.0,.016,.32,0,'highpass');tone('triangle',920*pitch,520*pitch,.04,.34);tone('square',1840*pitch,1240*pitch,.03,.18);}
    else if(cue==='zapateado_2'){impactCore(true,pitch*1.02);tone('triangle',980*pitch,460*pitch,.055,.40,0);tone('triangle',1420*pitch,760*pitch,.055,.34,.026);burst(2600,1.8,.05,.32);}
    else if(cue==='robo_clap_1'){burst(3200,1.6,.018,.32,0,'highpass');tone('sawtooth',540,235,.07,.30);tone('square',1320,760,.055,.20);}
    else if(cue==='robo_clap_2'||cue==='robo_slam'){impactCore(true,pitch*.88);tone('sawtooth',390,92,.18,.42);tone('square',1480,580,.11,.28,.01);burst(2100,1.5,.11,.46);}
    else if(cue==='stomp_heavy'){impactCore(true,pitch*.84);tone('sine',112,22,.26,.86);tone('triangle',185,42,.15,.38);burst(460,.75,.18,.58);}
    // ---- SIGNATURE FIGHTER SFX (Sgt. Brass, Redesigned Xeno, Bones, Bored Guy, The Burglar!) ----
    else if(normCue==='rifle_shot'){impactCore(multiBeat!==1,pitch*1.02);burst(4300,1.1,.042,multiBeat===1?.46:.56,0,'highpass');tone('square',275,72,.065,multiBeat===1?.34:.40);tone('sine',150,30,.14,multiBeat===1?.62:.74);if(multiBeat!==1)tone('sine',4650,3750,.065,.20,.032);}
    else if(cue==='mg_super'){impactCore(false,pitch*1.04);burst(4000,1.1,.032,.48,0,'highpass');tone('square',300,88,.04,.34);tone('sine',4600,3750,.055,.18,.025);burst(1600,1.2,.05,.36);}
    else if(baseCue==='rifle_crack'){impactCore(isHeavyCue,pitch*1.02);burst(4200,1.2,.034,isHeavyCue?.54:.42,0,'highpass');tone('square',340,95,.055,isHeavyCue?.36:.28);tone('sine',3900,3200,.05,.16,.025);}
    else if(normCue==='rifle_butt'){impactCore(multiBeat!==1,pitch*.88);tone('triangle',210,72,.12,.48);tone('square',620,240,.06,.26);burst(980,1.0,.095,.46);}
    else if(cue==='brass_clink'){burst(3600,1.8,.022,.32,0,'highpass');tone('sine',4200,3500,.065,.24);tone('sine',5100,4300,.07,.18,.022);tone('triangle',220*pitch,74,.055,.36);}
    else if(normCue==='alien_pounce'){impactCore(multiBeat!==1,pitch*1.02);burst(4900,1.4,.052,.48,0,'highpass');tone('sawtooth',1460,340,.095,.34);tone('triangle',260,72,.10,.42,.01);}
    else if(cue==='alien_stab'){impactCore(true,pitch*1.06);burst(4600,1.5,.046,.50,0,'highpass');tone('triangle',2350,420,.085,.38);tone('sawtooth',1120,280,.09,.28,.015);}
    else if(cue==='alien_ram'){impactCore(true,pitch*.88);tone('sine',126,28,.19,.78);tone('triangle',420,135,.10,.36);burst(1150,1.1,.11,.46);}
    else if(baseCue==='alien_claw_hit'){impactCore(isHeavyCue,pitch*1.02);burst(4700,1.5,.04,isHeavyCue?.46:.36,0,'highpass');tone('sawtooth',1320,390,.07,isHeavyCue?.32:.24);}
    else if(baseCue==='tail_whip'){impactCore(isHeavyCue,pitch*1.03);burst(4400,1.6,.042,isHeavyCue?.48:.38,0,'highpass');tone('triangle',2100,480,.075,isHeavyCue?.36:.28);}
    else if(cue==='alien_ambush'){impactCore(true,pitch*.95);burst(5200,1.3,.06,.46,0,'highpass');tone('sawtooth',1480,320,.12,.34);tone('sine',118,32,.18,.68);}
    else if(baseCue==='bone'){impactCore(isHeavyCue,pitch*1.02);tone('triangle',1680*pitch,1120*pitch,.042,isHeavyCue?.40:.32);tone('triangle',2240*pitch,1560*pitch,.038,isHeavyCue?.30:.24,.018);burst(3200,2.4,.025,.28);}
    else if(cue==='skull_pop'){impactCore(true,pitch*1.04);tone('sine',420,1280,.085,.36);tone('triangle',1960*pitch,1340*pitch,.055,.36,.022);tone('triangle',2460*pitch,1780*pitch,.05,.28,.05);}
    else if(cue==='jaw_chatter'){burst(3500,2.6,.016,.28,0,'highpass');tone('triangle',1740,1240,.025,.30);tone('triangle',1920,1380,.025,.28,.026);tone('triangle',1680,1160,.028,.26,.052);}
    else if(cue==='bone_avalanche'){impactCore(false,pitch*1.04);tone('triangle',1580*pitch,1060*pitch,.04,.34);tone('triangle',2120*pitch,1460*pitch,.04,.30,.02);tone('triangle',2640*pitch,1840*pitch,.045,.26,.042);}
    // ---- BORED GUY DEADPAN MUNDANE SFX (flat slap, dull thud, shoe scuff, heavy sigh slam, Monday alarm!) ----
    else if(cue==='bored_slap'){impactCore(false,pitch*.95);burst(2950,1.5,.032,.36,0,'highpass');tone('triangle',310,145,.055,.30);}
    else if(cue==='bored_thud'){impactCore(true,pitch*.86);tone('sine',142,40,.13,.66);burst(920,1.0,.085,.42);}
    else if(cue==='bored_shin'){impactCore(false,pitch*.92);burst(1850,1.4,.045,.32);tone('triangle',325,115,.065,.34);}
    else if(cue==='bored_slam'){burst(960,1.1,.14,.28);tone('sine',230,110,.13,.24);impactCore(true,pitch*.84);tone('sine',122,28,.22,.80,.025);}
    else if(cue==='bored_super'){impactCore(false,pitch*.92);tone('square',880,880,.045,.22);tone('sine',145,42,.12,.60);burst(1100,1.1,.08,.34);}
    else if(normCue==='sack_thump'){impactCore(false,pitch*.90);tone('sine',135*pitch,38,.12,.64);burst(4400,1.7,.045,.22,.01,'highpass');tone('sine',3100,2700,.045,.15,.022);}
    else if(normCue==='sack_heavy'){impactCore(multiBeat!==1,pitch*.86);tone('sine',118*pitch,26,.22,.84);burst(820,.9,.12,.48);burst(4600,1.6,.065,.26,.014,'highpass');tone('sine',2900,3350,.06,.18,.025);tone('sine',3650,3150,.065,.16,.048);}
    else if(cue==='crowbar_clink'){impactCore(false,pitch*1.02);tone('square',1420*pitch,980*pitch,.06,.28);tone('triangle',2460*pitch,1980*pitch,.08,.26,.012);burst(3200,2.0,.035,.32);}
    else if(cue==='cash_rustle'){impactCore(false,pitch*.96);burst(4800,1.5,.095,.36,0,'highpass');burst(2900,1.3,.08,.28,.018);tone('sine',3250,2850,.055,.16,.03);}
    else if(cue==='heist_super'){impactCore(false,pitch*.92);tone('sine',122,34,.14,.64);tone('triangle',2180,2180,.04,.24);tone('triangle',2640,2640,.04,.22,.04);burst(4600,1.6,.055,.24,.012,'highpass');}
    else if(normCue==='priest_smite'||normCue==='priest_heavy'||cue==='super_priest'){const h=(normCue==='priest_heavy'||cue==='super_priest'||multiBeat===2)&&multiBeat!==1;playWoodCrossSynth(h,pitch*(h?0.90:1.04),0,0,h?1.15:0.95);}
    // ---- SMASH CHARGE, JUDGE 9!, STOP SIGN, GRENADE, ACID & METEOR SPIKE (FALLBACK SYNTH) ----
    else if(cue==='chargeStart'){tone('triangle',240,420,.14,.18);}
    else if(cue==='chargeMax'){tone('sine',980,1480,.10,.26);tone('triangle',1960,2480,.08,.18,.02);}
    else if(cue==='chargeRelease'||cue==='chargeReleaseMax'){burst(1100,1.2,.11,.28);tone('sine',260,82,.14,.32);}
    else if(cue==='judge_nine'){impactCore(true,1.0);tone('sine',1920,1880,.36,.44);tone('triangle',2880,2760,.28,.28,.02);tone('sine',90,22,.42,.88);}
    else if(cue==='stop_sign'){impactCore(true,1.0);tone('triangle',740,660,.24,.44);tone('square',1280,1160,.16,.24);}
    else if(cue==='grenade_pop'){tone('sine',105,24,.32,.84);burst(520,.65,.24,.68);}
    else if(cue==='alien_acid'){burst(4800,1.4,.08,.36,0,'highpass');tone('sawtooth',720,1360,.08,.22);}
    else if(cue==='meteor_spike'){impactCore(true,.9);tone('sine',110,22,.28,.86);burst(480,.75,.20,.62);}
    // ---- SUPER START CHARACTER STINGERS ----
    else if(cue==='super_ryu'){tone('sine',2750,3050,.14,.26);tone('sine',3050,2680,.16,.24,.09);tone('sine',135,34,.32,.72);}
    else if(cue==='super_honda'){tone('square',320,90,.04,.34,0);tone('square',320,90,.04,.34,.055);tone('square',320,90,.04,.34,.11);tone('sine',4500,3700,.06,.18,.08);tone('sine',130,32,.32,.72);}
    else if(cue==='super_blanka'){burst(5200,1.4,.16,.44,0,'highpass');tone('sawtooth',1680,460,.24,.34);tone('sawtooth',620,1480,.18,.24,.06);tone('sine',120,28,.36,.78);}
    else if(cue==='super_guile'){tone('sawtooth',392,392,.08,.26,0);tone('sawtooth',494,494,.08,.26,.06);tone('sawtooth',587,659,.22,.30,.12);tone('sine',140,36,.32,.70);}
    else if(cue==='super_ken'){tone('triangle',1046,1046,.05,.32,0);tone('triangle',1318,1318,.05,.32,.05);tone('triangle',1568,1568,.05,.32,.10);tone('triangle',2093,1860,.08,.34,.15);tone('sine',130,36,.30,.68);}
    else if(cue==='super_dhalsim'){tone('sawtooth',140,580,.26,.32);tone('square',280,820,.22,.18,.04);tone('sine',130,32,.32,.74);}
    else if(cue==='super_nib'){tone('square',1680,1520,.05,.30);tone('square',2120,1920,.055,.28,.06);tone('sine',130,36,.32,.74);}
    else if(cue==='super_bored'){tone('square',880,880,.055,.22,0);tone('square',880,880,.055,.22,.08);tone('square',880,880,.055,.22,.16);burst(900,1.0,.18,.24,.10);tone('sine',210,120,.22,.34,.12);}
    else if(cue==='super_robber'){tone('triangle',2200,2200,.05,.28,0);tone('triangle',2750,2750,.05,.28,.05);tone('triangle',2200,2200,.05,.28,.10);tone('triangle',2750,2750,.06,.28,.15);burst(4600,1.6,.08,.22,.04,'highpass');tone('sine',122,30,.34,.76);}
    else if(cue==='super'||cue.startsWith('super_')){tone('sine',140,36,.36,.78);tone('sawtooth',220,880,.28,.26);tone('triangle',520,1040,.22,.22);burst(1200,.8,.22,.42);}
    // ---- JUST-GUARD PARRY / COUNTER-HIT / LEDGE / RECOVERY / DODGE / BORED / BLAST KO ----
    else if(cue==='perfectBlock'||cue==='parry'){burst(5200,2.2,.02,.44,0,'highpass');tone('sine',2280,2190,.15,.36);tone('triangle',3420,3310,.14,.26,.008);tone('sine',1140,860,.07,.28);}
    else if(cue==='ledgeGrab'){tone('sine',155,68,.065,.42);burst(1450,1.4,.055,.32,.01);}
    else if(cue==='ledgeTrump'){tone('sine',320,960,.075,.36);burst(3200,1.8,.03,.28);}
    else if(cue==='upRecovery'){tone('triangle',240,880,.13,.32);burst(2400,1.5,.11,.30,.01);}
    else if(cue==='dodge'){burst(2200,1.7,.07,.26);tone('triangle',420,210,.06,.14);}
    else if(cue==='fastFallSpark'){tone('sine',1680,1220,.04,.16);burst(4200,2.2,.025,.14);}
    else if(cue==='takeANumberAbsorb'){tone('square',1480,1920,.038,.22);tone('triangle',2420,1860,.045,.18,.018);burst(4400,1.8,.04,.18,.02,'highpass');}
    else if(cue==='takeANumberRelease'){impactCore(true,1.0);tone('sine',112,24,.34,.86);tone('sine',1840,1780,.28,.34,.018);burst(3800,1.1,.18,.48,.01,'highpass');}
    else if(cue==='blastKO'){impactCore(true,.88);tone('sine',88,18,.52,.92);tone('sawtooth',220,44,.28,.36);burst(780,.7,.28,.72);tone('sine',1920,1860,.30,.32,.04);}
    else if(cue==='counterHit'){burst(4800,1.8,.024,.44,0,'highpass');tone('triangle',1880,1360,.065,.30);tone('triangle',2520,1920,.07,.24,.018);}
    else if(cue==='groundPound'){burst(3000,1.2,.025,.48,0,'highpass');tone('sine',95,22,.28,.86);tone('triangle',175,38,.18,.40);burst(460,.7,.20,.64);}
    else if(cue==='groundBounce'){tone('sine',122,36,.18,.72);tone('triangle',190,480,.14,.32);burst(780,.9,.11,.46);}
    else if(cue==='wallBounce'){burst(3200,1.3,.022,.42,0,'highpass');tone('sine',165,42,.20,.76);tone('square',320,90,.09,.26);burst(1400,1.1,.12,.52);}
    else if(cue==='doubleJump'){burst(2600,1.8,.065,.22);tone('triangle',360,760,.085,.22);}
    else if(cue==='dropThrough'){burst(1600,1.6,.045,.14);tone('triangle',280,150,.05,.10);}
    else if(cue==='airLift'){tone('triangle',280,680,.11,.26);burst(2200,1.6,.08,.20);}
    else if(cue==='block'||cue==='block_1'||cue==='block_2'||cue==='block_3'){
      const m=cue==='block_2'?1.22:cue==='block_3'?1.48:1.0;
      burst(3600,1.8,.016,.30,0,'highpass');
      tone('square',880*m,410*m,.055,.26);tone('triangle',1440*m,680*m,.06,.22);burst(2400*m,2.2,.04,.26);
    }
    else if(cue==='guardBreak'){burst(3800,1.1,.035,.55,0,'highpass');tone('sawtooth',440,85,.24,.54);tone('square',1220,240,.15,.36);burst(2800,1.0,.18,.58);}
    else if(cue==='coma'){tone('sine',1480,2280,.08,.22,0);tone('sine',2150,1520,.08,.20,.09);tone('sine',1620,2480,.09,.20,.18);}
    else if(cue==='throw'){tone('sine',110,28,.22,.70);burst(600,.8,.14,.42);}
    else if(cue==='ko'){impactCore(true,.92);tone('sine',95,22,.48,.82);tone('triangle',420,150,.30,.28);burst(500,.7,.24,.50);}
    else if(cue==='finisher'){impactCore(true,1.0);tone('sine',88,18,.55,.90);tone('triangle',2400,1100,.14,.34);tone('sawtooth',260,58,.28,.38);burst(920,.8,.26,.66);}
    else if(cue==='volley'){tone('triangle',320,70,.08,.48);burst(2200,1.1,.065,.46);}
    else if(['hadouken','shoryuken','sonic','yoga','tiger','special','charge'].includes(cue)){
      tone('sawtooth',260,560,.14,.20);burst(1800,1.4,.12,.26);
    }else if(cue==='select'||cue==='ui_tick'||cue==='sketch_flip'){tone('triangle',680,920,.045,.18);}
    else if(cue==='start'||cue==='ui_confirm'){tone('triangle',520,1040,.09,.24);tone('triangle',780,1560,.10,.16,.05);}
  }
  const SKETCH_STORAGE_KEY='ink_char_sketches';
  let savedSketches={};
  try{
    const cfgSketches=inkCfgApi?.get?.('sketches');
    if(cfgSketches&&typeof cfgSketches==='object')savedSketches={...cfgSketches};
    const raw=localStorage.getItem(SKETCH_STORAGE_KEY);
    if(raw){const parsed=JSON.parse(raw);if(parsed&&typeof parsed==='object')savedSketches={...parsed,...savedSketches};}
  }catch{}
  function persistCharSketch(id,idx){
    const v=((Number(idx)||0)%3+3)%3;
    savedSketches[id]=v;
    try{localStorage.setItem(SKETCH_STORAGE_KEY,JSON.stringify(savedSketches));}catch{}
    try{if(inkCfgApi?.setSketch&&inkCfgApi.getSketch?.(id)!==v)inkCfgApi.setSketch(id,v);}catch{}
    syncSketchButtons();
  }
  const game=window.worldWarrior=new WWGame(canvas,{onPhase:phaseChanged,onSound:(cue,meta)=>{if(!isInk)play(wwSoundName(cue,game),false,.78);punchAudio(cue,meta);},onSketch:persistCharSketch});
  if(isInk){
    for(const [id,val] of Object.entries(savedSketches)){
      const v=((Number(val)||0)%3+3)%3;
      game.charSketches[id]=v;
      window.WWScreen?.setCharSketch?.(id,v);
      window.WWArt?.setCharSketch?.(id,v);
    }
  }
  const portrait=window.matchMedia('(orientation:portrait)');
  function localPosition(el,e){
    const r=el.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    return portrait.matches?[y,1-x]:[x,y];
  }
  phaseChanged(game.phase);
  const owners=new Map(),buttons=new Map();
  document.querySelectorAll('[data-key]').forEach(el=>buttons.set(el.dataset.key,el));
  function input(key,down,owner,port=0){
    const id=port+':'+key;
    let users=owners.get(id);
    if(down){
      if(!users){users=new Set();owners.set(id,users)}
      if(users.has(owner))return;
      users.add(owner);if(users.size!==1)return;
      if(key==='start'&&game.credits===0&&['attract','continue'].includes(game.phase)){
        game.key('coin',true,port);game.key('coin',false,port);
      }
    }else{
      if(!users||!users.delete(owner)||users.size)return;
      owners.delete(id);
    }
    if(!port)buttons.get(key)?.classList.toggle('on',down);
    game.key(key,down,port);
  }
  function pulse(key,port=0){input(key,true,'pulse',port);input(key,false,'pulse',port)}
  const buttonTouches=new Map();
  function setTouchButton(pointer,key){
    const previous=buttonTouches.get(pointer);
    if(key===previous)return;
    if(previous)input(previous,false,pointer);
    buttonTouches.set(pointer,key);
    if(key)input(key,true,pointer);
  }
  function setKbdMode(on){
    const has=document.body.classList.contains('kbd-mode');
    if(on!==has)document.body.classList.toggle('kbd-mode',on);
    if(on)document.body.classList.remove('touch-mode');
  }
  function setTouchMode(on){
    const has=document.body.classList.contains('touch-mode');
    if(!!on!==has)document.body.classList.toggle('touch-mode',!!on);
    if(on)setKbdMode(false);
  }
  buttons.forEach((el,key)=>{
    el.onpointerdown=e=>{
      e.preventDefault();
      // Fire attack input IMMEDIATELY on pointerdown (zero debounce/delay before unlock or DOM style updates!)
      setTouchButton(e.pointerId,key);
      if(e.pointerType==='touch'||el.classList.contains('attack')||el.classList.contains('ink-btn'))setTouchMode(true);
      else setKbdMode(false);
      try{el.setPointerCapture(e.pointerId);}catch{}
      unlock();
    };
    el.onpointermove=e=>{
      if(key==='start'||!buttonTouches.has(e.pointerId))return;
      const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('.attack,.ink-btn');
      setTouchButton(e.pointerId,next?.dataset.key||null);
    };
    const releaseBtn=e=>{
      if(!buttonTouches.has(e.pointerId))return;
      setTouchButton(e.pointerId,null);buttonTouches.delete(e.pointerId);
    };
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=releaseBtn;
    el.addEventListener('touchcancel',e=>{
      for(const [pid,k] of Array.from(buttonTouches)){
        if(k===key||!(e&&e.touches&&e.touches.length)){setTouchButton(pid,null);buttonTouches.delete(pid);}
      }
    },{passive:true});
    el.onclick=e=>{if(e.detail===0){unlock();pulse(key)}};
  });
  canvas.onpointerdown=e=>{
    e.preventDefault();unlock();
    const [u,v]=localPosition(canvas,e);
    const [x,y]=window.WWScreen?.screenToWorld?window.WWScreen.screenToWorld(u,v):[u*384,v*224];
    if(isInk){
      if(game.mode==='training'&&(game.phase==='fight'||game.phase==='paused')&&window.WWInkTraining?.hitTestQuickBar){
        const hit=window.WWInkTraining.hitTestQuickBar(x,y,game);
        if(hit){punchAudio('select');game.render();return;}
      }
      if(window.WWInkUI?.handleTap&&window.WWInkUI.handleTap(game,x,y)){
        if(game.phase==='select')syncSketchButtons();
        game.render();
        return;
      }
    }
    if(game.phase==='attract'||game.phase==='continue'){pulse('start');return}
    game.tap(x,y);
  };
  canvas.onpointermove=e=>{
    if(!isInk||!window.WWInkUI?.handleHover)return;
    const [u,v]=localPosition(canvas,e);
    const [x,y]=window.WWScreen?.screenToWorld?window.WWScreen.screenToWorld(u,v):[u*384,v*224];
    const over=window.WWInkUI.handleHover(game,x,y);
    canvas.style.cursor=over?'pointer':'default';
  };
  canvas.onpointerleave=()=>{if(isInk&&window.WWInkUI?.handleHover){window.WWInkUI.handleHover(game,NaN,NaN);canvas.style.cursor='default';}};
  const pad=byId('pad'),shaft=pad.querySelector('.shaft'),dirs=['left','right','up','down'];
  let stick=null,lastDirs=[false,false,false,false],padRect=null,padTravel=0,lastShaftX=0,lastShaftY=0;
  window.addEventListener('resize',()=>{padRect=null;},{passive:true});
  function moveSample(e,updateVisual){
    if(stick!==e.pointerId)return;
    const r=padRect||(padRect=pad.getBoundingClientRect());
    const rawX=(e.clientX-r.left)/Math.max(1,r.width),rawY=(e.clientY-r.top)/Math.max(1,r.height);
    const u=portrait.matches?rawY:rawX,v=portrait.matches?(1-rawX):rawY;
    const x=u*2-1,y=v*2-1;
    const size=Math.hypot(x,y),reach=size>1?size:1;
    if(updateVisual){
      const sx=Math.round(x/reach*padTravel),sy=Math.round(y/reach*padTravel);
      if(sx!==lastShaftX||sy!==lastShaftY){
        lastShaftX=sx;lastShaftY=sy;
        shaft.style.transform='translate('+sx+'px,'+sy+'px)';
      }
    }
    const threshold=Math.max(.19,size*.36);
    const n0=x<-threshold,n1=x>threshold,n2=y<-threshold,n3=y>threshold;
    const next=[n0,n1,n2,n3];
    let prevCount=0,prevCard=-1,nextCount=0,nextCard=-1;
    for(let i=0;i<4;i++){
      if(lastDirs[i]){prevCount++;prevCard=i;}
      if(next[i]){nextCount++;nextCard=i;}
    }
    // Bridge fast circular sweeps between perpendicular cardinals through their diagonal.
    const bridge=prevCount===1&&nextCount===1&&((prevCard>>1)!==(nextCard>>1));
    if(bridge){
      for(let i=0;i<4;i++)if(next[i])input(dirs[i],true,'stick');
      for(let i=0;i<4;i++)if(!next[i])input(dirs[i],false,'stick');
    }else{
      for(let i=0;i<4;i++)if(!next[i])input(dirs[i],false,'stick');
      for(let i=0;i<4;i++)if(next[i])input(dirs[i],true,'stick');
    }
    lastDirs=next;
  }
  function releaseStick(){
    if(stick===null)return;
    for(let i=0;i<4;i++)input(dirs[i],false,'stick');
    stick=null;lastDirs=[false,false,false,false];padRect=null;lastShaftX=0;lastShaftY=0;shaft.style.transform='';
  }
  pad.onpointerdown=e=>{
    e.preventDefault();
    if(stick!==null)return;
    stick=e.pointerId;lastDirs=[false,false,false,false];
    padRect=pad.getBoundingClientRect();
    padTravel=(pad.clientWidth-shaft.clientWidth)*.47;
    try{pad.setPointerCapture(stick);}catch{}
    moveSample(e,true);
    setTouchMode(true);
    unlock();
  };
  pad.onpointermove=e=>{
    if(stick!==e.pointerId)return;
    const coalesced=e.getCoalescedEvents?.();
    if(coalesced&&coalesced.length>1){
      for(let i=0;i<coalesced.length-1;i++)moveSample(coalesced[i],false);
      moveSample(coalesced[coalesced.length-1],true);
    }else{
      moveSample(e,true);
    }
  };
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
    if(stick!==e.pointerId)return;
    releaseStick();
  };
  pad.addEventListener('touchcancel',releaseStick,{passive:true});
  const keyboard={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',KeyU:'lp',KeyI:'mp',KeyO:'hp',KeyJ:'lk',KeyK:'mk',KeyL:'hk',KeyZ:'lp',KeyX:'mp',KeyC:'hp',KeyV:'lk',KeyB:'mk',KeyN:'hk',Space:'mp',Digit5:'coin',Digit1:'start',Enter:'start',KeyP:'pause',Escape:'pause'};
  function clear(){
    for(const [id,users] of owners){
      const [port,key]=id.split(':');for(const source of Array.from(users))input(key,false,source,Number(port));
    }
    if(typeof activeInkKeys!=='undefined')activeInkKeys.clear();
    if(typeof gpPrev!=='undefined'){gpPrev[0].clear();gpPrev[1].clear();}
    buttonTouches.clear();stick=null;lastDirs=[false,false,false,false];padRect=null;lastShaftX=0;lastShaftY=0;shaft.style.transform='';game.releaseAll();
  }
  const manual=byId('manual');let manualPaused=false;
  const settingsModal=byId('settingsModal');let settingsPaused=false;
  byId('moves').onclick=()=>{byId('menu').open=false;clear();let before=game.phase;game.pause();manualPaused=before!=='paused'&&game.phase==='paused';manual.showModal()};
  manual.onclose=()=>{if(manualPaused)game.resume();manualPaused=false};
  byId('close').onclick=()=>manual.close();
  byId('pause').onclick=()=>{unlock();pulse('pause');byId('menu').open=false};
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')setTouchMode(true);if(!byId('menu').contains(e.target))byId('menu').open=false},true);
  const muteBtn=byId('mute'),musicMuteBtn=byId('musicMute');
  let syncingInkConfig=false;
  function applySfxMute(next,persist=false){
    if(isInk){
      sfxMuted=!!next;
      if(persist){
        try{localStorage.setItem(SFX_MUTE_KEY,sfxMuted?'1':'0');}catch{}
        if(!syncingInkConfig&&inkCfgApi?.set&&inkCfgApi.get('audio.sfxMuted')!==sfxMuted){
          inkCfgApi.set('audio.sfxMuted',sfxMuted);
        }
      }
      const targetSfx=sfxMuted?0:Math.max(0,Math.min(1,inkSfxVol));
      if(sfxBus&&audio&&audio.state==='running'){
        const now=audio.currentTime;
        sfxBus.gain.cancelScheduledValues(now);
        sfxBus.gain.setValueAtTime(sfxBus.gain.value,now);
        sfxBus.gain.linearRampToValueAtTime(targetSfx,now+0.008);
      }else if(sfxBus){
        sfxBus.gain.value=targetSfx;
      }
      if(muteBtn){
        muteBtn.textContent=sfxMuted?'SFX: Off':'SFX: On';
        muteBtn.setAttribute('aria-pressed',String(sfxMuted));
      }
      return;
    }
    muted=!!next;
    const targetVol=muted?0:MASTER_GAIN;
    if(master&&audio&&audio.state==='running'){
      const now=audio.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value,now);
      master.gain.linearRampToValueAtTime(targetVol,now+0.008);
    }else if(master){
      master.gain.value=targetVol;
    }
    if(muteBtn){
      muteBtn.textContent=muted?'Sound off':'Sound on';
      muteBtn.setAttribute('aria-pressed',String(muted));
    }
  }
  function applyMusicMute(next,persist=false){
    if(!isInk)return;
    musicMuted=!!next;
    if(persist){
      try{localStorage.setItem(MUSIC_MUTE_KEY,musicMuted?'1':'0');}catch{}
      if(!syncingInkConfig&&inkCfgApi?.set&&inkCfgApi.get('audio.musicMuted')!==musicMuted){
        inkCfgApi.set('audio.musicMuted',musicMuted);
      }
    }
    if(hasFoleyBank)syncInkBgm();
    if(musicMuteBtn){
      musicMuteBtn.textContent=musicMuted?'Music: Off':'Music: On';
      musicMuteBtn.setAttribute('aria-pressed',String(musicMuted));
    }
  }
  applySfxMute(isInk?sfxMuted:muted,false);
  if(isInk)applyMusicMute(musicMuted,false);
  // Keep the mix balance when the global switch silences just one active channel.
  let previousChannels;
  window.violetSound?.bind(
    ()=>isInk?!(sfxMuted&&musicMuted):!muted,
    ()=>{
      if(!isInk){applySfxMute(!muted,true);return}
      const off=sfxMuted&&musicMuted;
      if(!off)previousChannels=[sfxMuted,musicMuted];
      const [s,m]=off?(previousChannels||[false,false]):[true,true];
      applySfxMute(s,true);
      applyMusicMute(m,true);
    }
  );
  muteBtn.onclick=()=>{
    unlock();
    applySfxMute(isInk?!sfxMuted:!muted,true);
  };
  if(musicMuteBtn){
    musicMuteBtn.onclick=()=>{
      unlock();
      applyMusicMute(!musicMuted,true);
    };
  }
  byId('full').onclick=async()=>{byId('menu').open=false;try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
  // 3 Selectable Hit-Marker Variants in Settings ('comic' | 'cross' | 'minimal', persisted via localStorage + WWInkConfig)
  const IMPACT_STYLES=['comic','cross','minimal'];
  function applyImpactStyle(raw,persist=false){
    const style=IMPACT_STYLES.includes(raw)?raw:'comic';
    if(persist){
      try{localStorage.setItem('ink_impact_style',style);}catch{}
      if(isInk&&!syncingInkConfig&&inkCfgApi?.set&&inkCfgApi.get('visuals.impactStyle')!==style){
        inkCfgApi.set('visuals.impactStyle',style);
      }
    }
    window.WWScreen?.setImpactStyle?.(style);
    window.WWArt?.setImpactStyle?.(style);
    const row=byId('impactStyleRow');
    const btns=row?row.querySelectorAll('[data-impact]'):document.querySelectorAll('[data-impact]');
    btns.forEach(btn=>{
      const on=btn.dataset.impact===style;
      btn.classList.toggle('active',on);
      btn.classList.toggle('on',on);
      btn.setAttribute('aria-pressed',String(on));
    });
    return style;
  }
  let savedImpact='comic';
  try{savedImpact=(isInk&&inkCfgApi?.get?.('visuals.impactStyle'))||localStorage.getItem('ink_impact_style')||'comic';}catch{}
  applyImpactStyle(savedImpact,false);
  (byId('impactStyleRow')||document).querySelectorAll('[data-impact]').forEach(btn=>{
    btn.addEventListener('click',e=>{
      e.stopPropagation();
      unlock();
      applyImpactStyle(btn.dataset.impact,true);
      punchAudio('select');
    });
  });

  // ---- FULL 5-TAB HAND-DRAWN INK SETTINGS MODAL & LIVE WWINKCONFIG SYNC ----
  const REMAP_ACTIONS=[
    ['left','Left'],
    ['right','Right'],
    ['up','Up / Jump'],
    ['down','Down / Block'],
    ['mp','Punch'],
    ['mk','Kick'],
    ['dodge','Dodge / Roll'],
    ['special','Special'],
    ['pause','Pause']
  ];
  let remapPort=0;
  let captureTarget=null;
  const activeInkKeys=new Map();

  function parseCfgValue(raw){
    if(raw==='true')return true;
    if(raw==='false')return false;
    const n=Number(raw);
    if(raw!==''&&Number.isFinite(n))return n;
    return raw;
  }
  function renderRemapGrid(){
    const grid=byId('remapGrid');
    if(!grid||!inkCfgApi)return;
    const status=byId('remapStatus');
    grid.innerHTML='';
    for(const [action,label] of REMAP_ACTIONS){
      const row=document.createElement('div');
      row.className='remap-row';
      const nameEl=document.createElement('span');
      nameEl.className='remap-act';
      nameEl.textContent=label;
      const slots=document.createElement('div');
      slots.className='remap-slots';
      const bindings=inkCfgApi.getBindings(remapPort,action);
      for(let slot=0;slot<2;slot++){
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='remap-key';
        const isCap=!!(captureTarget&&captureTarget.port===remapPort&&captureTarget.action===action&&captureTarget.slot===slot);
        if(isCap){
          btn.classList.add('capturing');
          btn.textContent='PRESS ANY KEY...';
        }else{
          const code=bindings[slot];
          btn.textContent=code?inkCfgApi.getKeyLabel(code):(slot===0?'—':'+');
        }
        btn.onclick=()=>{
          unlock();
          captureTarget={port:remapPort,action,slot};
          if(status)status.textContent=`Listening for P${remapPort+1} ${label} (slot ${slot+1}) — press any key or ESC to cancel...`;
          renderRemapGrid();
        };
        slots.appendChild(btn);
      }
      row.appendChild(nameEl);
      row.appendChild(slots);
      grid.appendChild(row);
    }
    const p1Btn=byId('remapPortP1'),p2Btn=byId('remapPortP2');
    if(p1Btn){p1Btn.classList.toggle('active',remapPort===0);p1Btn.setAttribute('aria-pressed',String(remapPort===0));}
    if(p2Btn){p2Btn.classList.toggle('active',remapPort===1);p2Btn.setAttribute('aria-pressed',String(remapPort===1));}
  }
  function syncSettingsModalFromConfig(){
    if(!isInk||!inkCfgApi||!settingsModal)return;
    const cfg=inkCfgApi.get();
    if(!cfg)return;
    const mSlider=byId('setMasterVol'),mVal=byId('setMasterVolVal');
    if(mSlider){const v=Math.round((cfg.audio?.master??0.88)*100);mSlider.value=String(v);if(mVal)mVal.textContent=v+'%';}
    const sSlider=byId('setSfxVol'),sVal=byId('setSfxVolVal');
    if(sSlider){const v=Math.round((cfg.audio?.sfx??1)*100);sSlider.value=String(v);if(sVal)sVal.textContent=v+'%';}
    const bSlider=byId('setMusicVol'),bVal=byId('setMusicVolVal');
    if(bSlider){const v=Math.round((cfg.audio?.music??0.85)*100);bSlider.value=String(v);if(bVal)bVal.textContent=v+'%';}
    const dzSlider=byId('setGamepadDeadzone'),dzVal=byId('setGamepadDeadzoneVal');
    if(dzSlider){
      const dz=cfg.controls?.gamepadDeadzone??0.32;
      dzSlider.value=String(Math.round(dz*100));
      if(dzVal)dzVal.textContent=dz.toFixed(2);
    }
    const zSlider=byId('setCamZoom'),zVal=byId('setCamZoomVal');
    if(zSlider){
      const zs=Math.round((cfg.visuals?.cameraZoomScale??1.0)*100);
      zSlider.value=String(zs);
      if(zVal)zVal.textContent=zs+'%';
    }
    const qzReset=byId('camZoomReset');
    if(qzReset){
      const zs=Math.round((cfg.visuals?.cameraZoomScale??1.0)*100);
      qzReset.textContent=zs+'%';
    }
    settingsModal.querySelectorAll('[data-cfg][data-val]').forEach(btn=>{
      const cur=inkCfgApi.get(btn.dataset.cfg);
      const want=parseCfgValue(btn.dataset.val);
      const on=cur===want;
      btn.classList.toggle('active',on);
      btn.setAttribute('aria-pressed',String(on));
    });
    renderRemapGrid();
  }
  function applyInkConfigToRuntime(cfg){
    if(!isInk||!cfg)return;
    syncingInkConfig=true;
    try{
      if(cfg.audio){
        inkMasterVol=Math.max(0,Math.min(1,Number(cfg.audio.master??MASTER_GAIN)));
        inkSfxVol=Math.max(0,Math.min(1,Number(cfg.audio.sfx??1)));
        inkMusicVol=Math.max(0,Math.min(1,Number(cfg.audio.music??0.85)));
        applySfxMute(!!cfg.audio.sfxMuted,false);
        applyMusicMute(!!cfg.audio.musicMuted,false);
        syncInkMasterSfxGains();
      }
      if(cfg.visuals){
        applyImpactStyle(cfg.visuals.impactStyle||'comic',false);
        const qzReset=byId('camZoomReset');
        if(qzReset)qzReset.textContent=Math.round((cfg.visuals.cameraZoomScale??1.0)*100)+'%';
        if(window.WWBuntstift?.setMode&&window.WWBuntstift.getMode?.()!==cfg.visuals.artMode){
          window.WWBuntstift.setMode(cfg.visuals.artMode);
        }
        window.WWInkStages?.invalidateCache?.();
      }
      if(cfg.gameplay&&game){
        if(cfg.gameplay.difficulty)game.difficulty=cfg.gameplay.difficulty;
        if(cfg.gameplay.ruleset)game.ruleset=cfg.gameplay.ruleset;
        if(Number.isFinite(cfg.gameplay.roundsToWin))game.roundsToWin=cfg.gameplay.roundsToWin;
        if(Number.isFinite(cfg.gameplay.stockCount))game.stockCount=cfg.gameplay.stockCount;
        if(typeof cfg.gameplay.ringOutEnabled==='boolean')game.ringOutEnabled=cfg.gameplay.ringOutEnabled;
        if(typeof cfg.gameplay.puristCircuit==='boolean')game.puristCircuit=cfg.gameplay.puristCircuit;
      }
    }finally{
      syncingInkConfig=false;
    }
    if(settingsModal?.open)syncSettingsModalFromConfig();
    if(game)game.render();
  }
  function openSettingsModal(){
    if(!isInk||!settingsModal)return;
    const menuEl=byId('menu');
    if(menuEl)menuEl.open=false;
    clear();
    captureTarget=null;
    const before=game.phase;
    game.pause();
    settingsPaused=before!=='paused'&&game.phase==='paused';
    syncSettingsModalFromConfig();
    if(!settingsModal.open)settingsModal.showModal();
  }
  function closeSettingsModal(){
    if(!settingsModal)return;
    captureTarget=null;
    if(settingsModal.open)settingsModal.close();
  }
  if(isInk&&settingsModal){
    settingsModal.addEventListener('cancel',e=>{
      if(captureTarget){
        e.preventDefault();
        captureTarget=null;
        const st=byId('remapStatus');
        if(st)st.textContent='Remap cancelled.';
        renderRemapGrid();
      }
    });
    settingsModal.onclose=()=>{
      captureTarget=null;
      if(settingsPaused)game.resume();
      settingsPaused=false;
      game.render();
    };
    const settingsBtn=byId('settingsBtn');
    if(settingsBtn)settingsBtn.onclick=()=>{unlock();openSettingsModal();};
    const settingsClose=byId('settingsClose');
    if(settingsClose)settingsClose.onclick=()=>closeSettingsModal();
    window.WWInkUI?.setSettingsHandler?.(openSettingsModal,closeSettingsModal);

    // 5-Tab Switcher
    const tabBtns=settingsModal.querySelectorAll('.set-tab[data-tab]');
    const panels=settingsModal.querySelectorAll('.set-panel[data-panel]');
    tabBtns.forEach(tab=>{
      tab.onclick=()=>{
        unlock();
        captureTarget=null;
        const target=tab.dataset.tab;
        tabBtns.forEach(t=>{const on=t.dataset.tab===target;t.classList.toggle('active',on);t.setAttribute('aria-selected',String(on));});
        panels.forEach(p=>p.classList.toggle('active',p.dataset.panel===target));
        if(target==='controls')renderRemapGrid();
        punchAudio('select');
      };
    });

    // Audio & Deadzone Range Sliders
    const bindSlider=(id,valId,path,fmt)=>{
      const el=byId(id),out=byId(valId);
      if(!el)return;
      el.oninput=()=>{
        unlock();
        const raw=Number(el.value)/100;
        if(out)out.textContent=fmt(raw);
        inkCfgApi?.set?.(path,raw);
      };
    };
    bindSlider('setMasterVol','setMasterVolVal','audio.master',v=>Math.round(v*100)+'%');
    bindSlider('setSfxVol','setSfxVolVal','audio.sfx',v=>Math.round(v*100)+'%');
    bindSlider('setMusicVol','setMusicVolVal','audio.music',v=>Math.round(v*100)+'%');
    bindSlider('setGamepadDeadzone','setGamepadDeadzoneVal','controls.gamepadDeadzone',v=>v.toFixed(2));
    bindSlider('setCamZoom','setCamZoomVal','visuals.cameraZoomScale',v=>Math.round(v*100)+'%');

    function nudgeCameraZoom(delta,reset=false){
      if(!inkCfgApi)return;
      if(reset){
        inkCfgApi.set('visuals.cameraZoom','close');
        inkCfgApi.set('visuals.cameraZoomScale',1.0);
      }else{
        const cur=Number(inkCfgApi.get('visuals.cameraZoomScale')??1.0);
        const next=Math.round(Math.max(0.75,Math.min(1.35,cur+delta))*20)/20;
        inkCfgApi.set('visuals.cameraZoomScale',next);
      }
      const preset=String(inkCfgApi.get('visuals.cameraZoom')||'close').toUpperCase();
      const pct=Math.round((Number(inkCfgApi.get('visuals.cameraZoomScale')??1.0))*100);
      const qzReset=byId('camZoomReset');
      if(qzReset)qzReset.textContent=pct+'%';
      window.WWScreen?.onEvent?.('cameraZoomToast',{label:`CAM ${preset} ${pct}%`});
      punchAudio('select');
      game.render();
    }
    const camZoomOut=byId('camZoomOut'),camZoomReset=byId('camZoomReset'),camZoomIn=byId('camZoomIn');
    if(camZoomOut)camZoomOut.onclick=e=>{e.stopPropagation();unlock();nudgeCameraZoom(-0.10,false);};
    if(camZoomReset)camZoomReset.onclick=e=>{e.stopPropagation();unlock();nudgeCameraZoom(0,true);};
    if(camZoomIn)camZoomIn.onclick=e=>{e.stopPropagation();unlock();nudgeCameraZoom(0.10,false);};
    window._inkNudgeCameraZoom=nudgeCameraZoom;

    // Pill Buttons
    settingsModal.querySelectorAll('[data-cfg][data-val]').forEach(btn=>{
      btn.onclick=()=>{
        unlock();
        const path=btn.dataset.cfg;
        const val=parseCfgValue(btn.dataset.val);
        inkCfgApi?.set?.(path,val);
        if(path==='gameplay.stockCount')inkCfgApi?.set?.('gameplay.roundsToWin',val);
        punchAudio('select');
      };
    });

    // Controls Port Switcher & Reset Buttons
    settingsModal.querySelectorAll('[data-remap-port]').forEach(btn=>{
      btn.onclick=()=>{
        unlock();
        captureTarget=null;
        remapPort=Number(btn.dataset.remapPort)||0;
        renderRemapGrid();
        punchAudio('select');
      };
    });
    const resetCtrlBtn=byId('resetControlsBtn');
    if(resetCtrlBtn)resetCtrlBtn.onclick=()=>{
      unlock();
      captureTarget=null;
      inkCfgApi?.resetSection?.('controls');
      const st=byId('remapStatus');
      if(st)st.textContent='Controls restored to Ink Circuit defaults (J/K Strike · Up+K Up-Strike, I/L Kick · Up+L Saving Recovery, Dash+K/L Dash Attack, Shift Dodge, H/E Special).';
      renderRemapGrid();
      punchAudio('select');
    };
    const resetAllBtn=byId('resetAllSettingsBtn');
    if(resetAllBtn)resetAllBtn.onclick=()=>{
      unlock();
      captureTarget=null;
      inkCfgApi?.resetSection?.('all');
      syncSettingsModalFromConfig();
      punchAudio('select');
    };

    if(inkCfgApi?.subscribe){
      inkCfgApi.subscribe(nextCfg=>applyInkConfigToRuntime(nextCfg));
      applyInkConfigToRuntime(inkCfgApi.get());
    }
  }
  function currentSelectCharId(){
    const list=WWGame.roster||[];
    const idx=game.selectP2?game.p2Selected:game.selected;
    return list[idx]||list[0]||'ryu';
  }
  function syncSketchButtons(){
    const btns=document.querySelectorAll('[data-sketch]');
    if(!btns.length)return;
    const cur=game.getCharSketch(currentSelectCharId());
    btns.forEach(btn=>{
      const on=Number(btn.dataset.sketch)===cur;
      btn.classList.toggle('active',on);
      btn.classList.toggle('on',on);
      btn.setAttribute('aria-pressed',String(on));
    });
  }
  document.querySelectorAll('[data-sketch]').forEach(btn=>{
    btn.addEventListener('click',e=>{
      e.stopPropagation();
      unlock();
      game.setCharSketch(currentSelectCharId(),Number(btn.dataset.sketch)||0);
      punchAudio('sketch_flip');
    });
  });
  syncSketchButtons();
  window.addEventListener('keydown',e=>{
    document.body.classList.remove('touch-mode');
    if(isInk&&settingsModal?.open){
      if(captureTarget&&inkCfgApi){
        e.preventDefault();e.stopPropagation();
        if(e.repeat)return;
        const st=byId('remapStatus');
        if(e.code==='Escape'){
          captureTarget=null;
          if(st)st.textContent='Remap cancelled.';
          renderRemapGrid();
          return;
        }
        const res=inkCfgApi.bindKey(captureTarget.port,captureTarget.action,e.code,captureTarget.slot);
        if(st&&res){
          const lbl=inkCfgApi.getKeyLabel(e.code);
          st.textContent=res.movedFrom
            ? `Bound ${lbl} to P${captureTarget.port+1} ${captureTarget.action.toUpperCase()} (swapped from P${res.movedFrom.port+1} ${res.movedFrom.action.toUpperCase()}).`
            : `Bound ${lbl} to P${captureTarget.port+1} ${captureTarget.action.toUpperCase()}.`;
        }
        captureTarget=null;
        renderRemapGrid();
        punchAudio('select');
      }
      return;
    }
    if(manual.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(isInk){
      // Live Camera Zoom Hotkeys: '+'/'=' zoom in, '-' zoom out, '0' reset to default CLOSE 100%!
      if((e.code==='Equal'||e.code==='Minus'||e.code==='Digit0')&&(game.phase==='fight'||game.phase==='intro'||game.phase==='roundover')){
        e.preventDefault();if(e.repeat)return;
        setKbdMode(true);unlock();
        if(e.code==='Equal')window._inkNudgeCameraZoom?.(0.10,false);
        else if(e.code==='Minus')window._inkNudgeCameraZoom?.(-0.10,false);
        else window._inkNudgeCameraZoom?.(0,true);
        return;
      }
      // Training Mode instant shortcuts (R Reset, F5/F6 Save/Load State, Period Frame-Step)
      if(game.mode==='training'&&(game.phase==='fight'||game.phase==='intro')){
        if(e.code==='KeyR'){
          e.preventDefault();if(e.repeat)return;
          setKbdMode(true);unlock();
          window.WWInkTraining?.reset?.(game);
          punchAudio('select');
          game.render();
          return;
        }
        if(e.code==='F5'){
          e.preventDefault();if(e.repeat)return;
          setKbdMode(true);unlock();
          window.WWInkTraining?.saveState?.(game);
          punchAudio('start');
          game.render();
          return;
        }
        if(e.code==='F6'){
          e.preventDefault();if(e.repeat)return;
          setKbdMode(true);unlock();
          window.WWInkTraining?.loadState?.(game);
          punchAudio('select');
          game.render();
          return;
        }
        if(e.code==='Period'){
          e.preventDefault();if(e.repeat)return;
          setKbdMode(true);unlock();
          window.WWInkTraining?.requestSingleStep?.();
          punchAudio('select');
          game.render();
          return;
        }
      }
      if(game.phase==='select'){
        if(e.code==='Digit1'||e.code==='Digit2'||e.code==='Digit3'){
          e.preventDefault();if(e.repeat)return;
          setKbdMode(true);unlock();
          game.setCharSketch(currentSelectCharId(),Number(e.code.slice(5))-1);
          punchAudio('sketch_flip');
          game.render();
          return;
        }
        if(e.code==='Tab'){
          e.preventDefault();if(e.repeat)return;
          setKbdMode(true);unlock();
          game.cycleCharSketch(currentSelectCharId(),1);
          punchAudio('sketch_flip');
          game.render();
          return;
        }
      }
      if(window.WWInkUI?.handleKey&&!e.repeat&&window.WWInkUI.handleKey(game,e.code)){
        e.preventDefault();
        setKbdMode(true);unlock();
        if(game.phase==='select')syncSketchButtons();
        game.render();
        return;
      }
      const resolved=inkCfgApi?.resolveKey?.(e.code);
      if(resolved){
        e.preventDefault();if(e.repeat)return;
        activeInkKeys.set(e.code,resolved);
        input(resolved.action,true,e.code,resolved.port);
        setKbdMode(true);
        unlock();
        if(game.phase==='select')syncSketchButtons();
        return;
      }
      if(inkCfgApi)return;
    }
    const key=keyboard[e.code];if(!key)return;e.preventDefault();if(e.repeat)return;
    // Register input immediately before audio unlock / DOM class toggles for zero input latency!
    input(key,true,e.code);
    setKbdMode(true);
    unlock();
    if(isInk&&game.phase==='select')syncSketchButtons();
  });
  window.addEventListener('keyup',e=>{
    if(isInk){
      const prev=activeInkKeys.get(e.code);
      if(prev){
        activeInkKeys.delete(e.code);
        input(prev.action,false,e.code,prev.port);
        return;
      }
      const resolved=inkCfgApi?.resolveKey?.(e.code);
      if(resolved){input(resolved.action,false,e.code,resolved.port);return;}
      if(inkCfgApi)return;
    }
    if(keyboard[e.code])input(keyboard[e.code],false,e.code);
  });
  const padKeys=['lk','mk','lp','mp','hp','hk',null,null,'coin','start',null,null,'up','down','left','right'];
  let gamepadActive=false;
  const gpSets=[new Set(),new Set()];
  const gpPrev=[new Set(),new Set()];
  window.addEventListener('gamepadconnected',()=>{gamepadActive=true;});
  function gamepads(){
    const pads=navigator.getGamepads?.();if(!pads)return;
    const hasAny=!!(pads[0]||pads[1]);
    if(!hasAny&&!gamepadActive)return;
    const map=(isInk&&inkCfgApi?.getGamepadMap)?inkCfgApi.getGamepadMap():padKeys;
    const dz=(isInk&&inkCfgApi?.get)?(Number(inkCfgApi.get('controls.gamepadDeadzone'))||0.32):0.35;
    for(let slot=0;slot<2;slot++){
      const p=pads[slot],source=slot?'gamepad1':'gamepad0';
      const active=gpSets[slot],prev=gpPrev[slot];
      active.clear();
      if(p){
        for(let i=0;i<map.length;i++){
          const key=map[i];
          if(key&&p.buttons[i]?.pressed)active.add(key);
        }
        const x=p.axes[0]||0,y=p.axes[1]||0;
        if(x<-dz)active.add('left');if(x>dz)active.add('right');
        if(y<-dz)active.add('up');if(y>dz)active.add('down');
      }
      if(isInk){
        for(const key of prev)if(!active.has(key))input(key,false,source,slot);
        for(const key of active)input(key,true,source,slot);
        prev.clear();
        for(const key of active)prev.add(key);
      }else{
        for(let i=0;i<padKeys.length;i++){
          const key=padKeys[i];
          if(key)input(key,active.has(key),source,slot);
        }
      }
    }
    if(!hasAny)gamepadActive=false;
  }
  const frame=isInk?(1000/60):(1000/59.629403);
  let last=0,acc=0,trainingRenderTick=0,lastTrainingRecTick=-1;
  function tick(now){
    let dt=last?(now-last):frame;
    last=now;
    if(dt<0)dt=0;
    else if(dt>frame*4)dt=frame*4;
    if(isInk){
      // Snap cleanly onto 60Hz & 120Hz vsync intervals to eliminate 0-step/2-step beat-frequency micro-stutter!
      if(dt>=15.0&&dt<=18.4)dt=frame;
      else if(dt>=7.4&&dt<=9.2)dt=frame*0.5;
    }
    acc=Math.min(frame*(isInk?3:5),acc+dt);
    if(!manual.open&&!settingsModal?.open)gamepads();
    let dirty=false,stepsRun=0;
    const maxSteps=isInk?2:5;
    while(acc>=frame-0.01&&stepsRun<maxSteps){
      if(isInk&&game.mode==='training'&&game.phase==='fight'&&window.WWInkTraining?.shouldStepFrame){
        trainingRenderTick++;
        if(window.WWInkTraining.shouldStepFrame(trainingRenderTick)){
          game.step();
          if(game.f?.[0]?.keys&&game.tick!==lastTrainingRecTick){
            const head=window.WWInkTraining.getState?.()?.inputHistory?.[0]?.[0];
            if(!head||head.lastTick!==game.tick){
              window.WWInkTraining.recordInput?.(0,game.f[0].keys,game.tick);
            }
            lastTrainingRecTick=game.tick;
          }
          dirty=true;
        }
      }else{
        game.step();
        dirty=true;
      }
      acc=Math.max(0,acc-frame);
      stepsRun++;
    }
    if(stepsRun>=maxSteps&&acc>=frame)acc=0;
    if(dirty){
      game.render();
    }
    music();requestAnimationFrame(tick);
  }
  function suspend(){clear();game.pause();last=0;acc=0;if(audio)audio.suspend().catch(()=>{})}
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  game.render();requestAnimationFrame(tick);
})();
