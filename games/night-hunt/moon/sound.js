import {times,mp3} from './samples.js'
import {clamp} from './ink.js'
let decoded
// One audio sprite recorded in the game's Rust mixer. Decode on first interaction,
// the continuous air and the field reflections are mixed separately.
export function track() {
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
        bus.connect(cap);cap.connect(window.violetSound ? window.violetSound.output(ctx) : ctx.destination)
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
  function cue(name,volume=1,pan=0,pitch=1){
    if(!on||!ctx||!decoded)return
    const stamp=epoch
    decoded.then(buffer=>{
      if(!buffer||!ctx||!on||stamp!==epoch||!times[name])return
      const priority=['damage','warning','howl','die','gulp','fail'].includes(name)
      if(!priority&&playing.size>=20)return
      const now=ctx.currentTime
      if(now-(recent[name]??-1)<.039)return
      recent[name]=now
      if(name==='damage'||name==='gulp'){
        world.gain.cancelScheduledValues(now)
        world.gain.setTargetAtTime(.48,now,.014);world.gain.setTargetAtTime(1,now+.106,.11)
      }
      let list=times[name]
      const i=((last[name]??-1)+1+Math.floor(Math.random()*Math.max(1,list.length-1)))%list.length
      last[name]=i
      const [start,duration]=list[i],s=ctx.createBufferSource(),v=ctx.createGain()
      const t=ctx.currentTime,rate=pitch*(.964+.072*Math.random()),end=t+duration/rate
      s.buffer=buffer;s.playbackRate.value=rate
      v.gain.setValueAtTime(volume,t);v.gain.setValueAtTime(volume,end-.04);v.gain.linearRampToValueAtTime(0,end)
      s.connect(v)
      const target=priority?bus:world
      if(priority||name.startsWith('fire')||name==='land')v.connect(room)
      if(ctx.createStereoPanner){
        const p=ctx.createStereoPanner();p.pan.value=clamp(pan,-.85,.85);v.connect(p);p.connect(target)
      }else v.connect(target)
      playing.add(s);s.onended=()=>playing.delete(s)
      s.start(t,start,duration)
    })
  }
  function quiet(){
    epoch++
    if(!ctx)return
    for(const s of playing)s.stop()
    playing.clear();gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.value=0;bed.gain.cancelScheduledValues(ctx.currentTime);bed.gain.value=0
    ctx.suspend().catch(()=>{})
  }
  return {cue,unlock,quiet,night(v){if(ctx&&on)bed.gain.setTargetAtTime(v,ctx.currentTime,.64)},wind(v){if(ctx&&on)gain.gain.setTargetAtTime(v,ctx.currentTime,.3)},
    enable(v){on=v;if(!v)quiet()},
    close(){quiet();ctx?.close().catch(()=>{});ctx=null}
  }
}
