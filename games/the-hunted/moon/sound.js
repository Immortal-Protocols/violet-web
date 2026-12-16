import {times,mp3} from './samples.js'
import {clamp} from './ink.js'
let decoded
// One audio sprite recorded in the game's Rust mixer. Decode on first interaction,
// the continuous air and the field reflections are mixed separately.
import {throat} from './throat.js'
export function track() {
  let voice
  let hollow,previous=-1,lastWave=0,nextCall=9,side=-1
  let ctx,bus,air,gain,room,world,bed,on=true,epoch=0
  const last={},playing=new Set(),recent={}
  function unlock(){
    if(!on)return
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)()
        bus=ctx.createGain();bus.gain.value=.82
        const cap=ctx.createDynamicsCompressor()
        cap.threshold.value=-13;cap.ratio.value=4;cap.attack.value=.004;cap.release.value=.17
        bus.connect(cap);cap.connect(ctx.destination)
        world=ctx.createGain();world.connect(bus)
        // Two diffuse, filtered returns. Wet sends are kept below the original
        // short room response in the game samples.
        room=ctx.createGain()
        for(const [lag,lr,level] of [[.106,-.43,.081],[.183,.49,.045]]){
          const echo=ctx.createDelay(.3),tone=ctx.createBiquadFilter(),tail=ctx.createGain()
          echo.delayTime.value=lag;tone.frequency.value=1620;tail.gain.value=level
          room.connect(echo);echo.connect(tone);tone.connect(tail)
          if(ctx.createStereoPanner){const pan=ctx.createStereoPanner();pan.pan.value=lr;tail.connect(pan);pan.connect(world)}
          else tail.connect(world)
        }
        const bytes=Uint8Array.from(atob(mp3),x=>x.charCodeAt(0))
        decoded??=ctx.decodeAudioData(bytes.buffer).catch(()=>{decoded=undefined})
        // A loop of band-limited wind with slowly moving resonances in the field.
        air=ctx.createBufferSource();const b=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate)
        let noise=b.getChannelData(0)
        for(let i=0;i<noise.length;i++)noise[i]=(Math.random()-.5)
        const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=365
        const drift=ctx.createOscillator(),depth=ctx.createGain()
        drift.frequency.value=.104;depth.gain.value=185;drift.connect(depth);depth.connect(filter.frequency);drift.start()
        gain=ctx.createGain();gain.gain.value=0
        air.buffer=b;air.loop=true;air.connect(filter);filter.connect(gain);gain.connect(world);air.start()
        bed=ctx.createGain();bed.gain.value=0;bed.connect(world)
        // The same air excites three drifting resonances. Slow, unrelated
        // modulations let them pass one another without a repeating cue.
        hollow=ctx.createGain();hollow.gain.value=0;hollow.connect(world)
        for(const [hz,span,rate,amp,lr] of [[147,32,.059,.112,-.6],[293,72,.031,.063,.64],[785,210,.083,.024,-.28]]){
          const f=ctx.createBiquadFilter(),motion=ctx.createOscillator(),depth=ctx.createGain()
          f.type='bandpass';f.frequency.value=hz;f.Q.value=6
          motion.frequency.value=rate;depth.gain.value=span
          motion.connect(depth);depth.connect(f.frequency);motion.start()
          const level=ctx.createGain();level.gain.value=amp
          const swell=ctx.createOscillator(),width=ctx.createGain()
          swell.frequency.value=rate*1.83+.016;width.gain.value=amp*.69
          swell.connect(width);width.connect(level.gain);swell.start()
          air.connect(f);f.connect(level)
          if(ctx.createStereoPanner){
            const pan=ctx.createStereoPanner();pan.pan.value=lr
            level.connect(pan);pan.connect(hollow)
          }else level.connect(hollow)
          // Reflections follow the entire fade into Nightmare.
        }
        hollow.connect(room)
        voice=throat(ctx,bus,room,playing)
        for(const [freq,amp,period] of [[73.416,.011,.088],[110,.006,.062],[146.75,.004,.039]]){
          const tone=ctx.createOscillator(),swell=ctx.createOscillator(),a=ctx.createGain(),mod=ctx.createGain()
          tone.frequency.value=freq;swell.frequency.value=period;mod.gain.value=amp*.75
          swell.connect(mod);mod.connect(a.gain);a.gain.value=amp;tone.connect(a);a.connect(bed)
          swell.start();tone.start()
        }
      }
      ctx.resume().catch(()=>{})
    }catch{ /* Hosts with no Web Audio can still play. */ }
  }
  // The rotor and fire bed each occupy a single voice. A subsequent shot
  // extends the current envelope rather than restarting the same sample.
  let continuous=null
  function sustain(buffer,key,t){
    const spin=key==='rotor'
    let v=continuous
    if(!v||v.key!==key||t-v.last>.33){
      const source=ctx.createBufferSource(),gain=ctx.createGain()
      const [at,len]=times[key][0]
      source.buffer=buffer;source.loop=true
      source.loopStart=at+.01;source.loopEnd=at+len-.01
      source.playbackRate.value=spin?.58:.9
      gain.gain.value=0;source.connect(gain);gain.connect(world);gain.connect(room)
      v=continuous={key,source,gain,last:t}
      playing.add(source)
      source.onended=()=>{playing.delete(source);if(continuous===v)continuous=null}
      source.start(t,at+.01)
    }
    v.last=t
    const rate=v.source.playbackRate,amp=v.gain.gain
    for(const x of [rate,amp]){
      if(x.cancelAndHoldAtTime)x.cancelAndHoldAtTime(t)
      else x.cancelScheduledValues(t)
    }
    rate.setTargetAtTime(spin?1.18:1.04,t,spin?.115:.09)
    amp.setTargetAtTime(spin?.44:.56,t,.042)
    const release=t+(spin?.106:.128)
    rate.setTargetAtTime(spin?.34:.76,release,spin?.14:.22)
    amp.setTargetAtTime(0,release,spin?.105:.072)
    v.source.stop(t+.7)
  }
  function cue(name,volume=1,pan=0,pitch=1,kind=0){
    if(!on||!ctx||!decoded)return
    const stamp=epoch
    decoded.then(buffer=>{
      if(!buffer||!ctx||!on||stamp!==epoch)return
      if(name==='chitter'){voice?.(name,volume,pan,pitch,kind);return}
      if(!times[name])return
      const priority=['angry','damage','warning','howl','die','gulp','fail','boom'].includes(name)
      if(!priority&&playing.size>=28)return
      const now=ctx.currentTime
      const floor=name==='wet'||name==='hit'?.076:name==='case'?.074:name==='skitter'?.128:name==='trot'?.109:.039
      if(now-(recent[name]??-1)<floor)return
      recent[name]=now
      if(name==='fire6'||name==='fire7')sustain(buffer,name==='fire6'?'rotor':'roar',now)
      if(name==='damage'||name==='gulp'||name==='boom'){
        world.gain.cancelScheduledValues(now)
        world.gain.setTargetAtTime(.48,now,.014);world.gain.setTargetAtTime(1,now+.106,.11)
      }
      const list=times[name]
      // Gameplay calls share a throat with this hunter. Unseen, distant
      // voices can be any of the seven. Never play the same take twice in a row.
      const specific=kind>=3&&kind<=9&&['warning','howl','angry','die'].includes(name)
      const count=specific?list.length/7:list.length,key=specific?name+kind:name
      const previous=last[key]
      const next=previous===undefined?Math.floor(Math.random()*count):
        (previous+1+Math.floor(Math.random()*Math.max(1,count-1)))%count
      last[key]=next
      const i=(specific?(kind-3)*count:0)+next
      const [start,duration]=list[i],s=ctx.createBufferSource(),v=ctx.createGain()
      const t=ctx.currentTime,rate=pitch*(.964+.072*Math.random()),end=t+duration/rate
      s.buffer=buffer;s.playbackRate.value=rate
      const short=name==='skitter'||name==='trot'
      const level=volume*(specific?.57:short?.79:name==='fire7'?.71:1)
      v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(level,t+.001)
      v.gain.setValueAtTime(level,end-.042);v.gain.linearRampToValueAtTime(0,end)
      s.connect(v)
      if(kind>=3)voice(name==='warning'?'snarl':name==='howl'?'flareCry':name,volume,pan,pitch,kind)
      const target=priority?bus:world
      if(priority||name.startsWith('fire')||name==='land'||name==='case')v.connect(room)
      if(ctx.createStereoPanner){
        const p=ctx.createStereoPanner();p.pan.value=clamp(pan,-.85,.85);v.connect(p);p.connect(target)
      }else v.connect(target)
      playing.add(s);s.onended=()=>playing.delete(s)
      s.start(t,start,duration)
    })
  }
  let bedTarget,hollowTarget,windAt=-1
  function night(v,wave,dread,time){
    if(!ctx||!on)return
    if(time<previous){lastWave=0;nextCall=9}
    previous=time
    const t=ctx.currentTime
    // The physics runs at 120 Hz. The two sustained voices need only
    // one automation event per transition, even during catch-up ticks.
    const low=v*(dread?1.35:.84),high=dread?1:v*.31
    if(low!==bedTarget){bed.gain.setTargetAtTime(low,t,.64);bedTarget=low}
    if(high!==hollowTarget){hollow.gain.setTargetAtTime(high,t,.79);hollowTarget=high}
    // Schedule from the simulation clock. No cries while in a menu or
    // catch-up bursts after switching tabs. Leave the near field for combat.
    if(wave===20&&lastWave!==20){
      cue('howl',.42,-.21,.58)
      nextCall=time+4.5
    }else if(time>=nextCall&&v>.43){
      side*=-1
      fx('lament',.31,side*(.48+.34*Math.random()),.68+.26*Math.random())
      nextCall=time+(dread?6+Math.random()*7:15+Math.random()*13)
    }
    lastWave=wave
  }
  function quiet(){
    epoch++;continuous=null;bedTarget=hollowTarget=undefined;windAt=-1
    for(const key in recent)delete recent[key]
    if(!ctx)return
    for(const s of playing){try{s.stop()}catch{}}
    playing.clear()
    for(const a of [gain,bed,hollow]){
      a.gain.cancelScheduledValues(ctx.currentTime);a.gain.value=0
    }
    ctx.suspend().catch(()=>{})
  }
  // Layer short grains and resonant partials in the same stereo field as the original cues.
  function fx(type,vol=1,pan=0,pitch=1){
    if(!on||!ctx||!bus)return
    const t=ctx.currentTime, dst=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain()
    if(dst.pan)dst.pan.value=clamp(pan,-.96,.96)
    dst.connect(world);dst.connect(room)
    const v=(.955+.09*Math.random())*pitch
    function note(hz,end,delay,duration,level,kind,attack=.004){
      const at=t+delay,env=ctx.createGain()
      let source,input
      if(kind==='air'){
        source=ctx.createBufferSource();source.buffer=air.buffer
        input=ctx.createBiquadFilter();input.type='bandpass';input.Q.value=.86;source.connect(input)
      }else{source=input=ctx.createOscillator();source.type=kind||'sine'}
      const f=input.frequency
      f.setValueAtTime(hz*v,at);f.exponentialRampToValueAtTime(end*v,at+duration*.66)
      env.gain.value=0;env.gain.setValueAtTime(0,at)
      env.gain.linearRampToValueAtTime(level*vol,at+attack)
      env.gain.exponentialRampToValueAtTime(.00003,at+duration)
      input.connect(env);env.connect(dst)
      playing.add(source);source.onended=()=>playing.delete(source)
      if(kind==='air')source.start(at,Math.random()*2);else source.start(at)
      source.stop(at+duration+.01)
    }
    if(type==='swish'){
      note(420,2400,0,.21,.67,'air',.074)
      note(2600,110,.054,.21,.83,'air',.04)
      note(140,58,.06,.134,.11,'triangle',.02)
    }else if(type==='crack'){
      note(156,38,0,.265,.56,'sine')
      note(621,133,0,.093,.49,'air')
      note(2900,347,.012,.135,.76,'air')
      note(913,736,.014,.38,.056,'sine')
      note(1801,1480,.018,.27,.025,'sine')
    }else if(type==='rasp'){
      for(const [hz,end] of [[178,720],[182,707],[281,1290]]){
        note(hz,end,0,.37,.057,'triangle',.064)
        note(end,hz*.5,.235,.44,.058,'sine',.01)
      }
      for(let i=0;i<6;i++)note(2200,318,.04*i,.151,.55,'air')
      note(171,43,.16,.79,.2,'triangle')
    }else if(type==='lament'){
      // A low vowel, a breath above it and two voices slipping out of tune.
      for(const [f,g,d] of [[146.8,.14,0],[145,.12,.09],[220,.08,.21],[291,.06,.08],[437,.046,.15],[734,.038,.24]]){
        note(f*.945,f*1.015,d,2.37,g,'sine',.49)
        note(f*1.02,f*.78,.82+d,2.11,g*.62,'sine',.27)
      }
      note(711,1420,.11,1.3,.47,'air',.34)
      note(1360,381,.66,2.6,.41,'air',.38)
    }else if(type==='shriek'){
      // Narrow pairs diverge while the initial vowel splits, then fall together.
      const rate=.94+Math.random()*.15
      for(let i=0;i<3;i++){
        const f=[347,682,1012][i]*rate
        note(f*.46,f*1.13,.028*i,.255,.066,'sawtooth',.037)
        note(f*1.13,f*.49,.16+.017*i,.62,.053,'triangle',.03)
        note(f*1.16,f*.48,.175+.017*i,.52,.043,'sine',.04)
      }
      note(350,2330,0,.49,.84,'air',.046)
      note(1910,257,.15,.68,.65,'air',.034)
      note(125,44,.05,.73,.34,'triangle')
    }else if(type==='jump'||type==='ping'){
      note(type==='jump'?190:932,type==='jump'?740:1380,0,.16,.17,'square')
      note(745,990,.028,.152,.08,'triangle')
    }else if(type==='coinHit'){
      note(317,50,0,.17,.35,'triangle')
      note(175,47,.01,.13,.15,'square')
      note(2400,370,0,.105,.75,'air')
    }else if(type==='finish'||type==='ready'){
      const tune=type==='finish'?[523,392,330,262,523,784,1046]:[330,523,659]
      tune.forEach((hz,i)=>{note(hz,hz,i*.084,.29,.115,'square');note(hz*.5,hz*.5,i*.084,.39,.16,'triangle')})
    }else if(type==='bell'){
      for(const [f,g,l] of [[146,.105,3.5],[294,.13,3],[353,.065,1.8],[441,.039,2.7],[603,.062,1.9],[1160,.04,1.5],[1733,.028,.8]])
        note(f,f*.997,0,l,g)
      note(2100,190,0,.26,.48,'air')
    }else if(type==='glass'){
      for(let i=0;i<11;i++){
        let f=1050+Math.random()*3410
        note(f,f*.98,.02*i,.17+Math.random()*.53,.046)
      }
      note(6390,1280,0,.67,.57,'air')
    }else if(type==='snap'){
      for(let i=0;i<5;i++){
        note(1450+Math.random()*1700,369,.033*i,.125,.66,'air')
        note(300+Math.random()*130,84,.033*i,.13,.18,'triangle')
      }
    }else if(type==='whoosh')note(360,2600,0,.225,.58,'air',.075)
    else if(type==='breath')note(1250,310,0,.59,.32,'air',.14)
    else if(type==='creak'){
      note(274,67,0,1.5,.049,'triangle',.08)
      note(623,218,0,1.11,.21,'air',.22)
    }else{
      note(153,36,.009,.36,.52)
      note(1410,147,0,.21,.95,'air')
      if(type!=='pulse'){
        note(2400,795,.015,.12,.58,'air')
        note(178,57,.033,.27,.17,'triangle')
      }
    }
  }
  return {cue,fx,unlock,quiet,night,wind(v){
    if(!ctx||!on||ctx.currentTime<windAt)return
    gain.gain.setTargetAtTime(v,ctx.currentTime,.3)
    windAt=ctx.currentTime+1/30
  },
    enable(v){on=v;if(!v)quiet()},
    close(){quiet();ctx?.close().catch(()=>{});ctx=null}
  }
}
