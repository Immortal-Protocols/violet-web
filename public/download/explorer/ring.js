// Browser port of Violet Agent 1.4.12 Ring.swift. Only the idle, typing and build states run here.
const ring = (() => {
  const tau = 2 * Math.PI
  const {sin, cos, exp, min, max, imul} = Math
  const points = 90
  let seed = points * 7 + 3
  function random() {
    seed = (seed + 0x6d2b79f5) >>> 0
    let v = imul(seed ^ seed >>> 15, 1 | seed)
    v ^= v + imul(v ^ v >>> 7, 61 | v)
    return ((v ^ v >>> 14) >>> 0) / 4294967296
  }
  const spread = scale => (random()+random()+random()-1.5)*scale
  const grains = Array.from({length:Math.floor(points*3.4)}, () => {
    const stray = random()<.2
    const offset = stray ? (random()<.72?1:-.7)*(.07+random()**2*.3) : spread(.085)
    const angle = random()*tau, size=.55+random()**2*1.3
    const speed = (.35+random()*.9)*(random()<.85?1:-.5)
    const phase = random()*tau, gain=.35+random()*.9
    return {angle,offset,size,speed,phase,gain,stray,rate:.7+.9*(phase%1)}
  })
  for(let i=0;i<points*2.4;i++){
    const offset = spread(.06), phase = random()*tau
    grains.push({offset,phase,angle:random()*tau,size:.4+random()**2*.9,speed:.3+random()*.8,gain:.4+random()*.9,rate:.7+random()*.9,extra:true})
  }
  // The native engine carries its motion across the welcome and reply marks.
  // A keystroke enters at the top and travels down both sides over 40 samples.
  const history=new Float32Array(40)
  let head=0, remainder=0, level=0, eased=0, typingUntil=0
  let think=0, idle=1, joined=0, speed=.2, spin=0, time=0
  let canvas, frame, last=0
  function step(dt,busy,typing){
    time+=dt
    eased+=(level-eased)*(1-exp(-dt*(level>eased?14:4.5)))
    level*=exp(-dt*2.6)
    remainder+=dt
    while(remainder>=1/60){
      history[head]=eased
      head=(head+1)%history.length
      remainder-=1/60
    }
    const blend=1-exp(-dt*5)
    think+=(Number(busy)-think)*blend
    idle+=(Number(!busy&&!typing)-idle)*blend
    const target=Number(busy||typing)
    joined+=(target-joined)*(1-exp(-dt*(target>joined?3:2)))
    speed+=((busy?1.3:typing?.45+eased*1.2:.25)-speed)*blend
    spin+=dt*speed
  }
  function paint(now){
    if(!visible||document.hidden||!canvas?.isConnected||!canvas.clientWidth)return
    const busy=canvas.classList.contains('working'),typing=!busy&&now<typingUntil
    const w=canvas.clientWidth, motion=!calm.matches
    if(motion){
      frame=requestAnimationFrame(paint)
      if(last&&now-last<1000/(w<=44||!busy&&!typing?30:60)-1)return
      step(last?min(.05,(now-last)/1000):1/60,busy,typing)
    }
    last=now
    const pixels=Math.round(w*max(devicePixelRatio,2))
    if(canvas.width!==pixels)canvas.width=canvas.height=pixels
    const ctx=canvas.getContext('2d')
    ctx.setTransform(pixels/w,0,0,pixels/w,0,0)
    ctx.clearRect(0,0,w,w)
    ctx.fillStyle=getComputedStyle(canvas).color
    const r=w*.33*(1+.08*eased)*(1+.028*sin(time*.82)+.011*sin(time*1.93+1.3))
    const fine=w<=44?(busy||typing?.72:.8):min(1,.8+.2*(w-44)/46)
    const px=max(1,w*1.45/170)*fine
    const buckets=Array.from({length:16},()=>new Path2D())
    for(const [i,g] of grains.entries()){
      if(g.extra&&joined<.01)break
      if(g.extra&&w<48&&think<.01&&i%2)continue
      const a=g.angle+spin*g.speed*.5, x=cos(a), y=sin(a)
      const back=Math.round(Math.abs(Math.atan2(x,-y))/Math.PI*39)
      const voice=history[(head+39-back)%40]*(1-think)*(g.extra?.45:1)
      // Three comet heads, one third of a revolution apart.
      const behind=((time*2.6-a)%tau+tau)%(tau/3)
      const near=think*max(exp(-behind*1.25),exp(-((tau/3-behind)**2)*22))
      const gather=1-.6*near+.2*think*(1-near)
      const breath=.02*sin(time*1.3*g.rate+g.phase)+.008*sin(time*.6+g.phase*2)
      const radius=r*(1+g.offset*gather*(1+2.4*voice*g.gain+.5*eased)+.18*voice+breath+.016*sin(3*a-time*2.2)*think)
      const size=min(px*2.6,px*g.size*(.85+.28*voice+.45*near)*(1+.06*sin(time*1.1*g.rate+g.phase)))
      const shade=((.8+.2*voice-.08*idle)*(1-think)+.28*think+.72*near)*(.94+.06*sin(time*.9*g.rate+g.phase*3))
      const alpha=min(1,shade*(g.stray?.7:1)*(1-min(.45,Math.abs(g.offset)*1.2)))*(g.extra?joined*.85:1)
      if(alpha<=.005)continue
      const bucket=buckets[Math.floor(alpha*15.999)]
      const cx=w/2+x*radius, cy=w/2+y*radius
      bucket.moveTo(cx+size/2,cy)
      bucket.arc(cx,cy,size/2,0,tau)
    }
    buckets.forEach((path,i)=>{ctx.globalAlpha=(i+1)/16;ctx.fill(path)})
  }
  function refresh(){
    cancelAnimationFrame(frame)
    canvas=document.querySelector('canvas.orb')
    last=0
    paint(performance.now())
  }
  window.addEventListener('resize',refresh)
  document.addEventListener('visibilitychange',refresh)
  return {
    refresh,
    nudge(){
      if(calm.matches||!canvas?.closest('.start'))return
      typingUntil=performance.now()+1000
      level=max(level,.18+random()*.12)
    }
  }
})()
