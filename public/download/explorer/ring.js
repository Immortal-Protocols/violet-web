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
  let frame, canvas, last, time=0, spin=0, pulse=0
  function paint(now) {
    cancelAnimationFrame(frame)
    if(!canvas?.isConnected || !visible || !canvas.clientWidth || document.hidden)return
    const busy=canvas.classList.contains('working')
    const motion=!calm.matches
    const dt=motion?min((now-last)/1000||0,.05):0
    last=now
    time+=dt
    spin+=dt*(busy?1.3:.25)
    pulse=motion?pulse*exp(-dt*4):0
    const w=canvas.clientWidth, scale=max(devicePixelRatio,2)
    if(canvas.width!==Math.round(w*scale))canvas.width=canvas.height=Math.round(w*scale)
    const ctx=canvas.getContext('2d')
    ctx.setTransform(scale,0,0,scale,0,0)
    ctx.clearRect(0,0,w,w)
    ctx.fillStyle=getComputedStyle(canvas).color
    const r=w*.33*(1+.028*sin(time*.82)+.011*sin(time*1.93+1.3))
    const px=max(1,w*1.45/170)*(w<48?.81:1)
    for(const g of grains){
      if(g.extra&&!busy)break
      const a=g.angle+spin*g.speed*.5
      const behind=((time*2.6-a)%tau+tau)%(tau/3)
      const near=busy?max(exp(-behind*1.25),exp(-((tau/3-behind)**2)*22)):0
      const gather=busy?1.2-.8*near:1
      const breath=.02*sin(time*1.3*g.rate+g.phase)+.008*sin(time*.6+g.phase*2)
      const radius=r*(1+g.offset*gather*(1+2.4*pulse*g.gain)+.18*pulse+breath+(busy?.016*sin(3*a-time*2.2):0))
      const size=min(px*2.6,px*g.size*(.85+.28*pulse+.45*near)*(1+.06*sin(time*1.1*g.rate+g.phase)))
      const shade=(busy?.28+.72*near:.72+.2*pulse)*(.94+.06*sin(time*.9*g.rate+g.phase*3))
      ctx.globalAlpha=min(1,shade*(g.stray?.7:1)*(1-min(.45,Math.abs(g.offset)*1.2))*(g.extra?.85:1))
      ctx.beginPath()
      ctx.arc(w/2+cos(a)*radius,w/2+sin(a)*radius,size/2,0,tau)
      ctx.fill()
    }
    if(motion)frame=requestAnimationFrame(t=>t-last>=31?paint(t):frame=requestAnimationFrame(paint))
  }
  return {
    refresh(){canvas=document.querySelector('canvas.orb');last=performance.now();paint(last)},
    nudge(){pulse=.45}
  }
})()
