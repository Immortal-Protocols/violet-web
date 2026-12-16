// A voice has two reeds, a turbulent air supply and three resonant cavities.
// Each take is baked once, and pitched a little differently at playback.
const {sin,cos,exp,PI,abs,max,min}=Math
const rate=22050,step=PI*2/rate
const profiles={
  flareCry: [1.17,112,.82,.68],
  snarl:    [.72,69,.64,.85],
  angry:    [.41,86,.29,1.2],
  howl:     [.94,133,.31,1.2],
  die:      [1.05,83,.35,.8],
  chitter:  [.52,0,.35,.62]
}
function formant(hz,band){
  const r=exp(-PI*band/rate),a=2*r*cos(hz*step),b=r*r
  let a1=0,a2=0
  return v=>{
    const y=v*(1-r)+a*a1-b*a2
    a2=a1;a1=y
    return y
  }
}
function record(ctx,name,take){
  const [time,base]=profiles[name],dur=time*(.92+.081*take)
  const buffer=ctx.createBuffer(1,Math.round(dur*rate),rate)
  const out=buffer.getChannelData(0),loud=name==='flareCry'
  const rough=name==='snarl'||name==='angry',fall=name==='die'
  const size=(rough?.8:1)*(.92+take*.07)
  const first=formant(size*502,105),next=formant(size*1190,184),air=formant(size*2280,330)
  let f=0,b=0,breath=0,shiver=0,peak=.01,crack=0,nextTick=.014,high=0
  for(let i=0;i<out.length;i++){
    const t=i/rate,u=t/dur,r=Math.random()*2-1
    breath+=.073*(r-breath)
    shiver+=.005*(r-shiver)
    let sample
    if(!base){
      // The mandibles twitch in an uneven, accelerating phrase.
      if(t>=nextTick){crack=.56+.44*Math.random();nextTick+=.034+(.055+.03*Math.random())*(1-u)}
      crack*=.993
      const impact=crack*(r*.42+sin(t*2112)*.33)
      sample=first(impact)*3+next(impact)*2+air(impact)*1.25+breath*.21
    }else{
      const rasp=sin(2*PI*t*(rough?28:17)+take+sin(t*21)*1.6)
      const lilt=take===0?sin(11*u)*.08:take===1?sin(16*u+.45)*.19:sin(6*u)*.11
      const arc=fall?1.46-1.17*u:rough?1.32-.61*u+.18*sin(8*u):
        .73+(loud?1.9:1.18)*(1-exp(-u*19))*((1-u)**1.18)
      const d=base*step*(arc+lilt+shiver*.83+.037*rasp)
      f+=d;b+=d*(.53+take*.043)+shiver*.035
      const valve=max(0,sin(f)+.26*sin(2*f)-.5)
      const reed=valve**2*(.91+.38*rasp)+sin(b)*.11
      const source=reed+(r-breath)*(.033+.08*u+valve*.162)
      const body=first(source),mouth=next(source),hiss=air(source)
      // A second, sliding register breaks through the low voice on attack.
      high+=d*(loud?4.7-1.34*u:3.7)+shiver*.09
      const whistle=sin(high+.83*sin(b)+.61*sin(high*1.023))*(loud?.089:.026)*sin(PI*u)
      sample=Math.tanh(5*(body*(1.6-u)+mouth*(.58+u)+hiss*.48+
        whistle+.043*sin(b+1.04*sin(f))+.12*breath))
      sample*=.85+.09*rasp+.08*sin(t*(take+6)*4)
    }
    const v=sample*min(1,t*49)*((1-u)**(base?.72:.43))*min(1,(dur-t)*21)
    out[i]=v;peak=max(peak,abs(v))
  }
  for(let i=0;i<out.length;i++)out[i]/=peak
  return buffer
}
export function throat(ctx,bus,room,playing){
  const library=new Map(),last={},takes={}
  return (name,volume,pan,pitch,kind)=>{
    if(!profiles[name])return
    const now=ctx.currentTime,[,,level,gap]=profiles[name]
    if(now-(last[name]??-3)<gap)return
    if(name==='snarl'&&now-(last.flareCry??-3)<.91)return
    last[name]=now
    const take=takes[name]=((takes[name]??0)+1+Math.floor(Math.random()*2))%3
    const key=name+take
    if(!library.has(key))library.set(key,record(ctx,name,take))
    const source=ctx.createBufferSource(),v=ctx.createGain()
    source.buffer=library.get(key)
    source.playbackRate.value=pitch*([1.03,.84,1.18,.73][kind-5]||.88)*(.935+.13*Math.random())
    v.gain.value=volume*level
    source.connect(v)
    if(ctx.createStereoPanner){
      const p=ctx.createStereoPanner();p.pan.value=pan;v.connect(p);p.connect(bus)
    }else v.connect(bus)
    v.connect(room)
    playing.add(source);source.onended=()=>playing.delete(source);source.start()
  }
}
