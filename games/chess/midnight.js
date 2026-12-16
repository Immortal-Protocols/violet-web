// Midnight is a two-pass relief print. On matching squares expose a
// narrow uninked edge instead of shading or recolouring the silhouette.
const bone='#f6f1df',coal='#141311'
const cuts={
 n:['M6 58Q9 46 25 29L31 21L40 5L40 18L53 6L49 17C83 9 97 33 85 75L91 74L90 91L31 90L32 74L41 73Q51 53 43 44L31 51L24 51L13 63Q7 66 6 58Z',
 'M23 40Q28 30 39 30Q37 39 23 40ZM10 57Q11 53 16 53Q16 58 10 57Z','M29 32L32 31L33 38L30 39Z'],
 b:['M20 91L19 76L28 74Q34 63 32 57C15 35 37 16 50 5L60 14L44 41L66 20C83 36 79 51 63 58L69 74L81 74L83 90Z','M33 50Q39 41 53 43Q47 51 33 50Z','M41 43L44 42L45 50L42 51Z'],
 r:['M10 91L12 75L21 74L23 39L14 38L13 12L30 10L32 23L40 23L40 10L60 12L61 24L69 24L70 11L87 12L85 40L77 40L80 75L89 76L90 89Z','M40 80L41 66Q49 45 59 64L60 80ZM24 35L68 33L61 36L32 38Z'],
 k:['M20 91L19 74C8 61 6 35 25 36Q32 24 44 24L44 19L34 19L34 11L45 11L46 3L55 4L54 12L65 11L64 20L55 19L54 25Q70 27 76 39C95 31 90 63 77 73L80 90Z','M24 40Q37 58 39 72Q27 59 24 40M76 42Q71 60 61 72ZM34 51Q45 37 65 45Q52 57 34 51M23 75L74 73L71 76Z','M47 43L52 42L52 53L48 53Z'],
 q:['M16 88L19 75L8 18L31 40L30 11L44 33L50 5L60 32L75 11L72 40L92 19L76 75L80 90Z','M31 56Q42 41 65 50Q53 62 31 56M24 75L72 72L67 76Z','M47 47Q54 48 51 59L48 59Q44 58 47 47Z'],
 p:['M21 91L21 77L33 74Q39 64 36 58C13 41 27 18 49 16C71 14 82 43 61 57L66 73L77 75L79 89Z','M30 42Q36 31 51 34Q44 44 30 42ZM46 58L60 55L56 59Z','M38 34L41 32L42 42L39 43Z']
}
// Sample each of the six closed outlines once in drawing coordinates.
// Reading SVG geometry for every nib mark forced synchronous browser work
// during the opening transition. Keep the same nib spacing and grain.
const blocks=new Map()
function carve(shape){
 const path=new Path2D()
 let x,y,startX,startY,px,py,distance=0,need=.62
 function to(u,v){
  const dx=u-x,dy=v-y,len=Math.hypot(dx,dy)
  for(;need<=len;need+=.62){
   const a=x+dx*need/len,b=y+dy*need/len
   const n=Math.sin(distance*37.725)*.74+Math.sin(distance*.7)*.34
   path.lineTo(px-(b-py)*n,py+(a-px)*n)
   px=a;py=b;distance+=.62
  }
  need-=len;x=u;y=v
 }
 for(const cmd of shape.match(/[MLQCZ][^MLQCZ]*/g)){
  const [a,b,c,d,e,f]=cmd.slice(1).split(' ').map(Number)
  if(cmd[0]==='M'){startX=px=x=a;startY=py=y=b;continue}
  if(cmd[0]==='L'){to(a,b);continue}
  if(cmd[0]==='Z'){to(startX,startY);continue}
  const x0=x,y0=y
  for(let i=1;i<=48;i++){
   const t=i/48,k=1-t
   if(cmd[0]==='Q')to(k*k*x0+2*k*t*a+t*t*c,k*k*y0+2*k*t*b+t*t*d)
   else to(k**3*x0+3*k*k*t*a+3*k*t*t*c+t**3*e,k**3*y0+3*k*k*t*b+3*k*t*t*d+t**3*f)
  }
 }
 path.lineTo(px,py)
 path.closePath()
 return path
}
function block(kind){
 if(blocks.has(kind))return blocks.get(kind)
 const [shape,...inside]=cuts[kind],body=carve(shape)
 const result=[body,...inside.map(p=>new Path2D(p))];blocks.set(kind,result);return result
}
function fleck(c,seed,x,y,size,n,color){
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 c.fillStyle=color
 for(let k=0;k<n;k++)c.fillRect(x+r()*size,y+r()*size,r()*1.7+.35,r()*1.5+.2)
}
// Print each relief once. Keeping the fine clipped ink marks on a single
// cached bitmap avoids replaying thousands of brush marks on every restart.
const prints=new Map()
function nightStamp(piece,onBlack){
 const key=piece+Number(onBlack)
 if(prints.has(key))return prints.get(key)
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=240
 const c=sheet.getContext('2d',{willReadFrequently:true})
 const white=piece===piece.toUpperCase(),ink=white?bone:coal,paper=white?coal:bone
 const [body,hole,pupil]=block(piece.toLowerCase())
 c.scale(2.4,2.4);c.lineJoin='round'
 if(!white){c.translate(100,0);c.scale(-1,1)}
 c.fillStyle=ink;c.strokeStyle=paper
 if(white!==onBlack){c.lineWidth=9.7;c.stroke(body)}
 c.fill(body);c.save();c.clip(body)
 fleck(c,piece.charCodeAt(0),0,0,100,990,paper+'38')
 fleck(c,piece.charCodeAt(0)*17,0,0,100,157,paper+'79')
 c.strokeStyle=paper+'51';c.lineWidth=.63
 for(let i=1;i<24;i++){
  const x=(i*53)%97,y=(i*67)%99
  c.beginPath();c.moveTo(x,y);c.lineTo(x+1,y+3+i%7);c.stroke()
 }
 c.restore()
 c.fillStyle=paper;c.fill(hole)
 if(pupil){c.fillStyle=ink;c.fill(pupil)}
 prints.set(key,sheet)
 return sheet
}
export function nightPiece(piece,dark){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 canvas.width=canvas.height=240;canvas.className='ch-fig';canvas.setAttribute('aria-hidden','true')
 canvas.print=onBlack=>{
  c.clearRect(0,0,240,240)
  c.drawImage(nightStamp(piece,onBlack),0,0)
 }
 canvas.print(dark);return canvas
}
export function dusk(scene){
 const sky=document.createElement('canvas')
 sky.width=720;sky.height=1280;sky.className='night-sky'
 sky.setAttribute('aria-hidden','true');scene.prepend(sky)
 const c=sky.getContext('2d',{willReadFrequently:true})
 c.fillStyle=coal;c.fillRect(0,0,720,1280)
 fleck(c,8291,0,0,1280,38500,bone+'18')
}
export function nightBoard(canvas){
 const c=canvas.getContext('2d',{willReadFrequently:true})
 canvas.width=canvas.height=1024
 c.fillStyle=coal;c.fillRect(0,0,1024,1024)
 for(let i=0;i<64;i++){
  const x=i%8*128,y=(i>>3)*128,light=(i%8+(i>>3))%2===0
  if(light){
   const k=Math.sin(i*6.88)*1.25
   c.fillStyle=bone;c.beginPath()
   c.moveTo(x+k,y);c.lineTo(x+128,y-k);c.lineTo(x+128+k,y+128);c.lineTo(x,y+128+k);c.fill()
  }
  fleck(c,359+47*i,x,y,128,890,(light?coal:bone)+'33')
 }
}
// Lift, lean, suspension and landing are tuned to each piece's weight.
const gaits={p:[24,9,352],n:[87,19,508],b:[37,-14,430],r:[6,2,360],q:[53,-8,470],k:[14,5,486]}
export function nightMove(board,from,to,kind,held,victim,index){
 const seat=board.children[to],piece=seat.firstChild,wrap=board.parentNode
 const [lift,roll,base]=gaits[kind],dir=from%8>to%8?-1:1
 const dx=held?0:(from%8-to%8)*100,dy=held?0:((from>>3)-(to>>3))*100
 const height=victim?lift*.56+84:held?lift*.35:lift
 const duration=victim?base+188:held?base*.68:base
 const pose=(u,x,y,rot,w,h)=>({offset:u,transform:'translate('+x+'%,'+y+'%) rotate('+rot*dir+'deg) scale('+w+','+h+')'})
 seat.style.zIndex='6'
 const jump=piece.animate([
  pose(0,dx,dy,0,1,1),pose(.14,dx,dy,-roll*.55,1.12,.82),
  pose(.36,dx*.56,dy*.56-height*.85,-roll,.92,1.16),
  pose(.52,dx*.13,dy*.13-height,roll*.32,1,1.06),
  pose(.61,0,-height*.75,roll*.64,.9,1.19),
  pose(.71,0,0,0,victim?1.41:1.15,victim?.61:.84),
  pose(.83,0,victim?-12:-4,-roll*.18,.94,1.08),pose(1,0,0,0,1,1)
 ],{duration})
 jump.onfinish=jump.oncancel=()=>{if(seat.firstChild===piece)seat.style.zIndex=''}
 if(!victim)return
 const shade=nightPiece(victim,!!((index%8+(index>>3))%2))
 shade.style.cssText='position:absolute;width:12.5%;height:12.5%;left:'+index%8*12.5+'%;top:'+(index>>3)*12.5+'%;pointer-events:none;z-index:3;transform-origin:50% 85%'
 shade.classList.add('night-shade');wrap.append(shade)
 const impact=duration*.71
 const fold=shade.animate([pose(0,0,0,0,1,1),pose(.54,0,0,-11,.84,1.09),pose(.65,0,0,2,1,.94),pose(.71,0,0,0,1.54,.14),
  {...pose(.84,54*dir,-43,80,.94,.37),opacity:.9},{...pose(1,111*dir,4,182,.2,.15),opacity:0}],{duration})
 fold.onfinish=fold.oncancel=()=>shade.remove()
 wrap.animate({transform:['none','translateY(4px)','translateY(-1.6px)','none']},{delay:impact,duration:185})
 for(let i=0;i<7;i++){
  const ray=document.createElement('i');ray.className='ch-impact'
  const axis='rotate('+(-169+i*26)+'deg) translateX('
  seat.append(ray)
  const a=ray.animate([{transform:axis+'10px) scaleX(.3)',opacity:0},{transform:axis+'18px) scaleX(.85)',opacity:1,offset:.25},{transform:axis+'35px) scaleX(.25)',opacity:0}],{delay:impact-22,duration:236,fill:'both'})
  a.onfinish=a.oncancel=()=>ray.remove()
 }
}
export function ending(board,king,attacker,night,result,loss){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const hit=board.children[attacker]?.firstChild,crown=board.children[king]?.firstChild
 if(!hit||!crown||result!=='Mate')return
 // The two canvases are still the real pieces. Keep the feet grounded
 // through anticipation, lift both over the board, then stamp twice.
 const cell=board.children[attacker],target=board.children[king],wrap=board.parentElement
 const dx=king%8-attacker%8,dy=(king>>3)-(attacker>>3)
 const dir=king%8<4?-1:1
 const path=[
  // time, horizontal progress, height in squares, width, height, roll
  [0,0,0,1,1,0],[150,0,0,1.26,.62,-11],[225,.06,.70,.85,1.29,6],
  [420,.32,1.65,1.12,1.1,10],[515,.52,1.78,1.18,1.12,6],
  [663,.87,1.26,.96,1.27,-4],[730,1,.9,.82,1.26,0],
  [810,1,.16,1.39,.61,0],[875,1,.16,1.26,.78,0],
  [960,1,.74,.84,1.3,-5],[1100,1,1.2,1.06,1.08,-7],
  [1220,1,1.02,1.08,1,0],[1325,1,.15,.91,1.25,0],
  [1375,1,0,1.46,.55,0],[1450,1,0,1.25,.78,0],
  [1550,.91,.53,.87,1.22,7],[1700,.47,1.06,1,1,-7],
  [1890,0,0,1.18,.82,3],[2010,0,0,1,1,0]
 ]
 const delay=night?725:345
 cell.style.zIndex=8;target.style.zIndex=7
 hit.style.filter='drop-shadow(0 0 1px #fff) drop-shadow(0 1px 1px #000)'
 const anim=hit.animate(path.map(([ms,u,h,w,v,r])=>({
  offset:ms/2010,transform:'translate('+dx*u*100+'%,'+(dy*u-h)*100+'%) rotate('+r+'deg) scale('+w+','+v+')'
 })),{delay,duration:2010})
 anim.onfinish=anim.oncancel=()=>{cell.style.zIndex=target.style.zIndex=hit.style.filter=''}
 const crushed=[[0,1,1,0],[480,.89,1.14,-8],[640,1,.95,6],[730,1,1,0],[810,1.54,.18,0],[900,1.45,.21,0],[1100,1.29,.44,4],[1290,1.32,.42,0],[1375,1.75,.055,0],[1450,1.49,.059,0]]
 const frames=crushed.map(([ms,w,h,a])=>({offset:ms/2010,transform:'scale('+w+','+h+') rotate('+a+'deg)',opacity:1}))
 frames.push({offset:.81,transform:'translate('+dir*140+'%,-80%) rotate(140deg) scale(1,.38)',opacity:1},
  {offset:1,transform:'translate('+dir*560+'%,180%) rotate(510deg) scale(1,.41)',opacity:0})
 crown.animate(frames,{delay,duration:2010,fill:'forwards'})
 const shock=ms=>{
  wrap.animate({transform:['none','translateY(5px)','translateY(-2px)','translateY(1px)','none']},{duration:207,delay:delay+ms})
  for(let j=0;j<9;j++){
   const ray=document.createElement('i')
   ray.className='ch-impact'
   const angle=-160+j*18
   const v='rotate('+angle+'deg) translateX('
   target.append(ray)
   const flash=ray.animate([{transform:v+'14px) scaleX(.2)',opacity:0},{transform:v+'25px) scaleX(1)',opacity:1,offset:.32},{transform:v+'49px) scaleX(.34)',opacity:0}],{delay:delay+ms-45,duration:305,fill:'both'})
   flash.onfinish=flash.oncancel=()=>ray.remove()
  }
 }
 shock(810);shock(1375)


}
export function nightSound(){
 let ac
 function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  ac??=new Audio()
  if(ac.state==='suspended')ac.resume()
 }
 function play(kind){
  if(!ac||ac.state!=='running')return
  const tones={step:[102,206],take:[73,77,146],check:[92,98,184],win:[82,123,164,207],lose:[123,116,61]}[kind]
  tones.forEach((hz,i)=>{
   const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+i*(kind==='step'?.014:.115)
   o.type=i?'sine':'triangle';o.frequency.setValueAtTime(hz*1.04,s);o.frequency.exponentialRampToValueAtTime(hz,s+.042)
   g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.06,s+.009);g.gain.exponentialRampToValueAtTime(.0001,s+(kind==='step'?.33:1.5))
   o.connect(g).connect(window.violetSound ? window.violetSound.output(ac) : ac.destination);o.start(s);o.stop(s+1.6)
  })
 }
 return {unlock,play,stop(){ac?.suspend()}}
}
