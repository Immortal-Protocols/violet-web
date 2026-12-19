// The last pencil stroke of the progress bar is the first stroke of each finish.
// Coordinates are in the clock's 355 × 173 drawing space. Times are milliseconds.
const ns = 'http://www.w3.org/2000/svg'
const mix = (a,b,u) => a+(b-a)*u
const unit = u => Math.max(0,Math.min(1,u))
const phase = (t,a,b) => unit((t-a)/(b-a))
function smooth(t,a,b) {
  const u=phase(t,a,b)
  return u*u*(3-2*u)
}
const out = (t,a,b) => 1-(1-phase(t,a,b))**3
const bump = (t,a,b,c) => smooth(t,a,b)-smooth(t,b,c)
const fade = (node,v) => node.setAttribute('opacity',unit(v))
const draw = (path,d) => path.setAttribute('d',d)
function element(host,tag,attrs={}) {
  const node=document.createElementNS(ns,tag)
  for(const key in attrs) node.setAttribute(key,attrs[key])
  host.append(node)
  return node
}
const group = parent => element(parent,'g')
const line = (parent,d,width=4) => element(parent,'path',{d,'stroke-width':width})
function pose(node,x,y,s=1,angle=0,sy=s) {
  node.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${s} ${sy})`)
}
// Draw a pen stroke forward, then pull its tail through in the same direction.
function trace(node,head,tail=0) {
  if (!node.hasAttribute('pathLength')) node.setAttribute('pathLength',1)
  const n=unit(head)-unit(tail)
  node.setAttribute('visibility',n>0.001?'visible':'hidden')
  node.setAttribute('stroke-dasharray',Math.max(0,n)+' 2')
  node.setAttribute('stroke-dashoffset',-unit(tail))
}
function glint(host,x,y,size,delay,twist=0) {
  const star=line(host,'M0 -13 Q1 -2 10 0 Q1 2 0 13 Q-1 2 -10 0 Q-2 -2 0 -13Z',2.5)
  star.setAttribute('fill','currentColor')
  return t=>{
    const time=t-delay
    const r=out(time,0,180)-smooth(time,360,750)
    pose(star,x,y,(r+.14*bump(time,70,165,270))*size,twist-25+44*smooth(time,0,750))
  }
}
// Individually placed marks with a fast tip and a slower tail.
function rays(host,strokes,start,speed=1) {
  const marks=strokes.map((d,i)=>line(host,d,3.1+(i%3)*.5))
  return t=>marks.forEach((mark,i)=>{
    const a=(t-start)*speed-(i*43%143)
    trace(mark,out(a,0,225),smooth(a,225,630))
  })
}

function swoosh(host) {
  const circle=group(host)
  const loop=line(circle,'M216 40C183 4 110 24 113 86C114 163 222 170 234 97Q237 78 230 63',4.3)
  const echo=line(circle,'M107 61C97 101 114 139 148 151M202 150Q223 140 233 123',2.1)
  const tick=group(host)
  const main=line(tick,'M140 75 Q155 90 170 115 Q208 58 266 21',8.8)
  const pencil=line(tick,'M144 78L166 113Q207 50 261 22',3.8)
  const flick=rays(host,['M80 94L48 102','M82 73L58 66','M100 39L79 23','M259 70L292 63','M262 94L306 99','M249 121L270 135'],620)
  const shine=glint(host,288,19,.82,780,10)
  const spark=glint(host,93,115,.55,1040,-9)
  const curl=line(host,'',3.8)
  return t=>{
    const pull=smooth(t,0,258), u=smooth(t,64,255)
    const x=37+179*pull, end=317-101*pull, y=144-104*u
    draw(curl,`M${x} ${y} Q${mix(172,216,pull)} ${y-2+32*bump(t,20,178,294)} ${end} ${y}`)
    fade(curl,1-smooth(t,272,332))
    const erase=smooth(t,1970,2310)
    trace(loop,smooth(t,222,703),erase)
    trace(echo,smooth(t,456,775),erase)
    // Leave a break in the enclosing line where the rising check cuts through.
    const strike=out(t,478,850)
    trace(main,strike,smooth(t,2030,2250))
    trace(pencil,smooth(t,515,840),smooth(t,1950,2220))
    const hit=bump(t,590,758,985)-.29*bump(t,965,1060,1240)
    circle.setAttribute('transform',`translate(175 86) rotate(${-6*hit}) scale(${1+.07*hit} ${1-.05*hit}) translate(-175 -86)`)
    tick.setAttribute('transform',`translate(170 112) rotate(${-5*hit}) scale(${1+.072*hit}) translate(-170 -112)`)
    flick(t); shine(t); spark(t)
  }
}

function flight(host) {
  const takeoff=line(host,'',3.7)
  // A closed flight loop. Cache the sampled pen path once so the nose,
  // banking angle and broken wake follow exactly the same curve.
  const course=line(host,'M43 144 C94 147 159 122 156 78 C153 20 71 55 107 108 C146 163 211 100 253 66',3.1)
  const distance=course.getTotalLength()
  const route=Array.from({length:201},(_,i)=>course.getPointAtLength(distance*i/200))
  const dots=Array.from({length:19},(_,i)=>{
    const a=route[i*10], b=route[i*10+3], c=route[i*10+6]
    return line(host,`M${a.x} ${a.y} Q${b.x} ${b.y} ${c.x} ${c.y}`,i%2?2.8:3.4)
  })
  course.remove()
  const speed=line(host,'M29 126Q60 130 90 119M39 113L66 112',2.5)
  const plane=group(host)
  const body=line(plane,'M-55 -41L75 -4L-49 40L-22 1Z',4.5)
  body.setAttribute('fill','var(--os-paper,#354041)')
  const fold=line(plane,'M-22 1L74 -4L-17 14L-49 40 M-17 14L-22 2',3.5)
  const etch=line(plane,'M-17 5L26 1L-13 10L10 5M-36 -27L-13 -21',2.3)
  const draft=line(plane,'M-77 -28L-49 -20M-92 -15L-55 -10M-72 20L-52 18',2.5)
  const shine=glint(host,289,110,.8,1110,12)
  const star=glint(host,179,37,.65,874,-7)
  return t=>{
    const pinch=smooth(t,0,236)
    draw(takeoff,`M39 144Q${174-130*pinch} ${142-28*bump(t,0,120,242)} ${317-273*pinch} 144`)
    fade(takeoff,1-smooth(t,197,232))
    const u=phase(t,163,1260)
    // Fast through the loop, coasting on the last stretch.
    const p=unit(u<.62 ? .72*smooth(u,0,1.24)*2 : .72+.28*(1-((1-u)/.38)**2))
    const z=200*p, n=Math.min(199,Math.floor(z))
    const from=route[n], to=route[n+1]
    const dx=to.x-from.x, dy=to.y-from.y
    const exit=smooth(t,1930,2325)
    const bank=Math.sin(Math.PI*phase(p,.18,.75))
    const zoom=.385*smooth(t,142,278)+.615*smooth(p,.63,.985)
    const angle=Math.atan2(dy,dx)*180/Math.PI+7*smooth(p,.86,1)+3*Math.sin(t/235)
    pose(plane,from.x+dx*(z-n)+130*exit,from.y+dy*(z-n)-73*exit+3*Math.sin(t/232),zoom,angle,zoom*(1-.33*bank))
    fade(plane,(1-smooth(t,2100,2310)))
    body.setAttribute('stroke-width',4.2+2.5*(1-zoom))
    fade(fold,smooth(t,187,301))
    fade(etch,smooth(p,.80,.99))
    fade(draft,bump(t,840,1110,1575)+bump(t,1900,2080,2260))
    trace(speed,smooth(t,143,344),smooth(t,315,606))
    dots.forEach((node,i)=>{
      const k=i/20
      trace(node,phase(p,k,k+.033),phase(t,1790+337*k,1880+337*k))
    })
    shine(t);star(t)
  }
}


function firstBoot(host) {
  const rim=line(host,'',4)
  const screen=group(host)
  const camera=line(screen,'M176.4 19l.6 .1',5.3)
  const home=line(screen,'M167 135Q177 135.8 187 135',3)
  const tick=line(screen,'M155.5 77 Q162 82 169 90.5 Q182 74 199 60',6.6)

  // Damped step response. Let the top edge pass its resting height once
  // and settle while the lower edge stays pinned to the progress bar.
  function rise(ms) {
    const u=Math.max(0,ms)/49
    return 1-Math.exp(-.84*u)*(Math.cos(u)+.84*Math.sin(u))
  }
  return t=>{
    const gather=smooth(t,0,206)-out(t,1840,2180)
    const collapse=smooth(t,1710,1870)
    const lift=(rise(t-146)+.026*bump(t,1590,1710,1800))*(1-collapse)
    const half=140-106*gather-26*(lift-gather)
    const height=134.5*lift
    const x=177-half, right=177+half, top=144-height
    const r=Math.min(12,height/2)
    // One continuous outline from flat line to open screen. Keep corners
    // round even on the fastest frames instead of scaling the stroke.
    draw(rim,`M${x+r} 144 Q177 ${143+1.6*lift} ${right-r} 144
      q${r} 0 ${r} ${-r} Q${right+lift} ${144-height/2} ${right} ${top+r}
      q0 ${-r} ${-r} ${-r} Q177 ${top-lift} ${x+r} ${top}
      q${-r} 0 ${-r} ${r} Q${x-lift} ${144-height/2} ${x} ${144-r}
      q0 ${r} ${r} ${r}Z`)
    screen.setAttribute('transform',`translate(0 ${144*(1-lift)}) scale(1 ${lift})`)
    const awake=smooth(t,242,330)*(1-smooth(t,1640,1750))
    fade(camera,awake)
    fade(home,awake)
    // Short downstroke, a distinct turn, then a quick upward flick.
    const ink=.31*smooth(t,380,458)+.69*out(t,464,661)
    trace(tick,ink)
    fade(tick,1-smooth(t,1560,1690))
  }
}

function bloom(host) {
  const ground=line(host,'',3.6)
  const stem=line(host,'',4)
  const leaves=[
    line(host,'M-1 0Q-16 -30 -54 -25Q-41 2 -1 0ZM-2 -1Q-13 -10 -34 -17',3.45),
    line(host,'M0 0Q22 -29 56 -26Q43 -2 0 0ZM4 -3Q17 -12 35 -17',3.45)
  ]
  const flower=group(host)
  // Two standing petals, two lateral petals and the broad lip of a violet.
  const petals=[
    ['M-5 -6C-18 -7 -42 -21 -33 -38C-30 -45 -24 -44 -20 -46C-5 -53 4 -30 -1 -9','M-7 -11Q-17 -21 -19 -30M-11 -10L-21 -18'],
    ['M1 -9C3 -28 12 -53 28 -45C47 -40 40 -18 9 -6','M6 -12Q13 -25 22 -30M12 -12L21 -19'],
    ['M-10 -4C-29 -17 -60 -16 -57 2C-60 24 -37 31 -10 5','M-15 0Q-26 1 -39 7M-13 4L-24 11'],
    ['M9 -5C29 -22 56 -19 54 1C57 20 37 27 10 5','M14 -1Q26 -2 36 3M13 4L24 8'],
    ['M-6 7C-33 22 -32 47 -10 44C1 43 3 51 17 43C32 36 23 18 6 7','M-1 15L-3 29M5 13L12 22M-7 15L-12 21']
  ].map(([edge,vein])=>{
    const petal=group(flower)
    line(petal,edge,3.9)
    line(petal,vein,2.3)
    return petal
  })
  const seed=line(flower,'M-8 1C-10 -10 6 -11 9 -3C13 8 -6 12 -8 1ZM-3 1L2 -2L1 3',3.3)
  const pollen=[
    glint(host,94,49,.92,797,9),glint(host,258,79,.68,918,-11),
    glint(host,247,21,.56,1131),glint(host,77,92,.4,1176)
  ]
  const burst=rays(host,['M126 27L109 15','M105 77L84 84','M243 46L260 39','M234 89L248 99'],759,1.1)
  return t=>{
    const end=smooth(t,2010,2320)
    const pinch=smooth(t,0,375)
    const bend=bump(t,80,218,393)
    const grow=out(t,134,757)*(1-end)
    const sway=10*bump(t,135,339,586)-7*bump(t,524,704,970)+3*Math.sin(t*.006)*grow
    const x=178+sway, y=144-87*grow+5*bump(t,674,880,1048)
    const lip=unit(out(t,600,1008)-smooth(t,1939,2214))
    const tilt=(6*Math.sin(t*.006)-6+36*(1-grow))
    const tip=x-40*lip*Math.sin(tilt*Math.PI/180)
    const joinY=y+42*lip
    draw(ground,`M${37+80*pinch} 144 Q172 ${142+22*bend} ${317-80*pinch} 144`)
    fade(ground,1-end)
    draw(stem,`M176 ${144+10*bend}C${172-sway*.48} ${144-22*grow} ${180+sway} ${joinY+19*grow} ${tip} ${joinY}`)
    fade(stem,grow*6)
    leaves.forEach((leaf,i)=>{
      const t0=t-i*94
      const a=out(t0,239,620)+.08*bump(t0,353,548,741)-smooth(t,1910+i*30,2133)
      pose(leaf,177+sway*.11,135-i*4,Math.max(0,a),(-35+35*a)*(i?1:-1)+sway*.46)
    })
    pose(flower,x,y,1,tilt)
    petals.forEach((petal,i)=>{
      const time=t-i*64
      const size=out(time,344,752)+.113*bump(time,450,606,830)-smooth(t,1795+36*i,2078+34*i)
      const a=Math.max(0,size)
      pose(petal,0,0,a*(.65+.35*a),(1-a)*(i%2?37:-37),a)
    })
    const s=out(t,305,568)-smooth(t,1990,2141)
    pose(seed,0,0,s)
    pollen.forEach(play=>play(t))
    burst(t)
  }
}


function liveWire(host) {
  const wire=line(host,'',3.9)
  const flash=group(host)
  const bolt=line(flash,'M193 14L128 95L171 89L152 158Q184 117 228 63L183 70L193 14Z',5.2)
  const hatching=line(flash,'M184 35L148 85L180 79L165 132L208 76L185 79M178 60L160 81M196 88L179 109',2.9)
  const shadow=line(flash,'M126 108L155 104M172 149L234 74M201 22L196 54',2.3)
  const current=[
    'M126 54L97 39L105 58L52 38',
    'M117 82L74 78L80 89L34 84',
    'M139 118L99 137L106 118L68 131',
    'M214 42L245 24L240 40L281 18',
    'M243 78L273 62L268 85L326 69',
    'M215 119L251 132L245 113L291 130'
  ].map((d,i)=>line(host,d,i%2?3.7:3.1))
  const charge=rays(host,['M131 36L102 8','M92 101L49 113','M207 139L222 162','M272 99L310 105','M282 47L303 35'],528)
  const flash1=glint(host,57,61,.72,995)
  const flash2=glint(host,267,103,.65,1100,12)
  return t=>{
    const lift=smooth(t,5,340)
    const unwind=smooth(t,1780,2250)
    const stretch=lift-unwind
    // A ripple travels down the live wire. Snap the peaks to sketch frames.
    const f=Math.floor(t/54)
    const a=1-smooth(t,354,605)+smooth(t,1885,2172)
    const energy=bump(t,0,320,617)+.65*bump(t,1880,2080,2280)
    const dots=['M35 '+(144-60*stretch)]
    for(let i=1;i<=24;i++){
      const envelope=Math.exp(-(((i-12)/7)**2))
      const v=energy*envelope*(35*Math.sin(i*2.1+f*1.7)+14*Math.sin(f*.84-i))
      dots.push('L'+(35+i*11.8)+' '+(144-60*stretch+v+1.25*Math.sin(i*.34)))
    }
    draw(wire,dots.join(' '))
    fade(wire,a*(1-smooth(t,2210,2350)))
    const size=out(t,266,604)+.12*bump(t,366,475,676)-.045*bump(t,676,766,940)-smooth(t,1790,2112)
    flash.setAttribute('transform',`translate(178 87) rotate(${(size-1)*12}) scale(${size} ${size*(1+.09*energy)}) translate(-178 -87)`)
    trace(bolt,phase(t,261,639),smooth(t,1770,2050))
    trace(hatching,smooth(t,480,810),smooth(t,1660,1964))
    trace(shadow,smooth(t,605,963),smooth(t,1600,1964))
    current.forEach((arc,i)=>{
      const t0=t-[69,0,108,85,12,143][i]
      const surge=out(t0,347,688)
      const kick=bump(t0,385,543,787)
      arc.setAttribute('transform',`translate(177 84) scale(${.62+.38*surge+.11*kick}) translate(-177 -84)`)
      trace(arc,surge,smooth(t0,874,1292))
    })
    charge(t);flash1(t);flash2(t)
  }
}

export const finishes=[
  {id:'swoosh',name:'Swoosh',art:swoosh,description:'A circling pen stroke and a check mark'},
  {id:'plane',name:'Paper plane',art:flight,description:'A paper plane looping into flight'},
  {id:'boot',name:'First boot',art:firstBoot,description:'A phone switching on with a hand-drawn checkmark'},
  {id:'bloom',name:'Bloom',art:bloom,description:'A violet opening, petal by petal'},
  {id:'bolt',name:'Live wire',art:liveWire,description:'An electric pulse becoming a lightning bolt'}
]
