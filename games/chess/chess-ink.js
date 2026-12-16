// Single-colour stamps. A few off-axis curves give each of the six
// pieces a recognisable silhouette even on a 20px mobile square.
const cuts={
 p:['M41 148 Q38 128 65 118 L69 93 C37 82 46 44 68 42 C54 13 111 8 100 42 C134 48 124 88 100 91 L107 118 Q127 124 129 146 Q88 150 41 148 Z','M64 95 Q78 99 104 94 M77 65 L77 70 M97 63 L97 68'],
 // Cut the diagonal into the mitre itself, so it reads even at phone size.
 b:['M25 151 Q27 135 35 131 L45 130 Q66 109 65 92 L52 92 L49 81 L61 79 C30 56 67 26 84 8 Q97 18 104 29 L79 61 L115 40 Q132 63 107 78 L119 77 L117 90 L103 92 Q104 111 126 129 L135 130 Q142 137 143 150 Q86 155 25 151Z','M58 79 Q85 83 111 77 M62 92 L105 91 M42 131 Q78 127 126 130 M76 104 Q74 114 68 119'],
 r:['M32 148 L31 128 L43 127 Q57 90 50 53 L36 51 L31 15 L54 15 L56 33 L74 31 L73 13 L94 12 L96 32 L115 30 L115 13 L137 12 L135 52 L120 54 Q114 89 129 126 L141 127 L140 148 Q92 151 32 148Z','M49 54 Q80 57 121 53 M43 128 Q82 124 127 127 M75 94 Q73 73 83 72 Q95 70 93 93 Z'],
 q:['M36 142 Q35 104 22 43 L61 87 L68 28 L90 81 L107 23 L117 83 L145 32 Q136 91 134 138 Q79 145 36 142Z','M39 123 Q83 117 132 121 M69 102 Q83 111 97 100','M21 40 L21 38 M68 26 L68 25 M107 21 L107 20 M145 32 L145 30'],
 k:['M42 148 L43 126 C20 97 12 54 52 64 C54 40 99 34 111 60 C155 43 145 98 124 123 L127 144 Q86 144 42 148Z','M44 127 Q90 123 125 124 M52 64 Q67 93 71 124 M111 60 Q100 91 96 123','M80 46 Q80 31 78 13 M63 30 L95 27'],
 n:['M38 150 Q55 121 59 91 L34 106 Q18 99 16 84 Q28 64 51 45 L48 18 L66 34 L77 30 L82 10 L98 34 C131 43 148 106 148 149 Q91 151 38 150Z',
 'M98 34 Q119 74 130 148 M110 58 L124 56 M117 77 L134 74 M121 97 L141 94 M124 116 L144 113 M129 135 L147 132 M27 91 L39 89']
}
const ink='#100f14',page='#faf9f5'
const cache=new Map()
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function stamp(type,outline){
 const id=type+Number(outline)
 if(cache.has(id))return cache.get(id)
 const p=type.toLowerCase(),white=p!==type,face=white?page:ink,cut=white?ink:page
 const [shape,detail,top]=cuts[p],rand=random(p.charCodeAt(0)*733)
 const stamp=document.createElement('canvas')
 stamp.width=stamp.height=204
 const c=stamp.getContext('2d')
 c.scale(1.2,1.2)
 c.lineCap='round';c.lineJoin='round'
 // The same nib makes the contour and the nicks in the ink. Each
 // exposure is deterministic so the silhouette stays put during a drag.
 const nib=(path,jitter)=>new Path2D(path.replace(/\d+/g,x=>(Number(x)+jitter*(rand()-.5)).toFixed(2)))
 const outer=nib(shape,2.5)
 c.fillStyle=white?'#f9f7ed':ink;c.fill(outer)
 c.strokeStyle=outline?cut:face;c.lineWidth=outline?6.8:2.9;c.stroke(outer)
 c.globalAlpha=.85;c.lineWidth=outline?3:2;c.stroke(nib(shape,6.2));c.globalAlpha=1
 if(detail){
  c.strokeStyle=cut;c.lineWidth=p==='p'?7.3:5.3;c.stroke(nib(detail,2.2))
 }
 if(top){
  c.strokeStyle=outline?cut:face;c.lineWidth=p==='q'?14:7.8;c.stroke(nib(top,2))
 }
 if(p==='n'){
  c.fillStyle=cut;c.beginPath();c.ellipse(75,59,6.5,7.2,.3,0,6.29);c.fill()
 }
 c.clip(outer);c.fillStyle=cut
 for(let i=0;i<395;i++){
  c.globalAlpha=rand()**4*.29
  c.fillRect(rand()*170,rand()*170,.35+rand()*1.7,.5+rand()*1.64)
 }
 cache.set(id,stamp)
 return stamp
}
export function figure(piece,dark=false){
 const canvas=document.createElement('canvas')
 canvas.className='ch-fig'
 canvas.width=canvas.height=204
 canvas.setAttribute('aria-hidden','true')
 const ctx=canvas.getContext('2d')
 const white=piece===piece.toUpperCase()
 canvas.print=onDark=>{
  ctx.clearRect(0,0,204,204)
  ctx.drawImage(stamp(piece,white!==onDark),0,0)
 }
 canvas.print(dark)
 return canvas
}
export function printBoard(canvas){
 // Print a single sheet so neighbouring squares share a boundary.
 const c=canvas.getContext('2d'),rand=random(1341)
 const n=170
 canvas.width=canvas.height=n*8
 c.fillStyle=page;c.fillRect(0,0,n*8,n*8)
 c.fillStyle=ink
 const grid=Array.from({length:9},(_,y)=>Array.from({length:9},(_,x)=>[x*n+(x%8?rand()*4-2:0),y*n+(y%8?rand()*4-2:0)]))
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  if(!((x+y)%2))continue
  const corners=[grid[y][x],grid[y][x+1],grid[y+1][x+1],grid[y+1][x]]
  c.beginPath()
  for(let k=0;k<4;k++){
   const [a,b]=corners[k],[d,e]=corners[(k+1)%4]
   for(let j=0;j<80;j++){
    const t=j/80,wobble=(rand()-.5)*1.42+Math.sin(t*5.6)*.59
    c.lineTo(a+(d-a)*t+(k%2?wobble:0),b+(e-b)*t+(k%2?0:wobble))
   }
  }
  c.closePath();c.fill()
 }
 // Mottled ink and occasional stray flecks of paper, generated once.
 for(let j=0;j<50700;j++){
  const x=rand()*1360,y=rand()*1360
  c.fillStyle=((x/n|0)+(y/n|0))%2?page:ink
  c.globalAlpha=(.05+.24*rand()**3)*(.72+.26*Math.sin(x*.16+y*.13))
  c.fillRect(x,y,.4+rand()*2.3,.4+rand()*2.4)
 }
}
