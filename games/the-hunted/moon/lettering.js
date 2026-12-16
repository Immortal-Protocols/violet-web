// The source distribution can typeset the atlas without scanned artwork.
const logo=surface(1100,810).canvas
function registerTitle(){
  const c=logo.getContext('2d')
  c.lineJoin='round'
  c.lineCap='round'
  c.strokeStyle='#f5f4f0'
  c.lineWidth=26
  for (const [, , ...path] of strokes) {
    c.beginPath()
    for(let i=0;i<path.length;i+=2)c.lineTo(path[i]-left,path[i+1]-top)
    c.stroke()
  }
}
const strokes=[
 [0,.184,245,1218,269,1394,301,1645,331,1908],
 [.215,.441,248,1239,319,1346,370,1430,393,1603,380,1710,335,1888],
 [.457,.528,405,1415,471,1430,515,1425],
 [.533,.608,423,1416,438,1672,500,1652],
 [.622,.668,425,1551,495,1537],
 [.694,.847,495,1702,548,1340,601,1697],
 [.858,.904,490,1590,582,1575],
 [.929,1.085,607,1339,616,1606,618,1767,642,1903],
 [1.112,1.272,607,1351,663,1465,686,1589,625,1782],
 [1.421,1.543,742,1343,814,1806],
 [1.545,1.625,814,1806,843,1480],
 [1.628,1.742,843,1480,877,1932],
 [1.747,1.933,877,1932,900,1502,936,1202],
 [1.953,2.008,946,1430,1079,1442],
 [2.015,2.109,966,1425,938,1668,1029,1661],
 [2.12,2.155,940,1550,1021,1546],
 [2.177,2.35,1106,1464,1042,1526,1071,1643,1036,1720,982,1801],
 [2.367,2.435,1088,1432,1279,1457],
 [2.46,2.632,1189,1458,1141,1630,1099,1926]
]

export async function loadLettering(){
  registerTitle()
  prepare()
}
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c.getContext('2d',{willReadFrequently:true})
}
let n=0x34ba091
const random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
const sat=x=>Math.max(0,Math.min(1,x))
export const ice='#f6f6f6',coal='#141315'
const atlas=new Map()
const left=208,top=1170,W=1100,H=810
function prepare(){
 const c=surface(W,H)
 c.drawImage(logo,0,0)
 const image=c.getImageData(0,0,W,H),d=image.data
 const chalk=[]
 for(let i=0;i<W*H;i++){
   const k=i*4,v=(d[k]+d[k+1]+d[k+2])/3
   const a=sat((v-49)/128)
   if(v>201&&random()<.15)chalk.push(d.slice(k,k+3))
   // Remove only the dark stock. Do not whiten the warm and cool print fringes.
   if(a>0&&a<1)for(let j=k;j<k+3;j++)d[j]=18+(d[j]-18)/Math.max(a,.34)
   d[k+3]=a*255
 }
 c.putImageData(image,0,0)
 const shapes={
   D:[229,1200,392,1240,397,1450,415,1610,405,1835,340,1922,295,1906],
   E:[394,1394,519,1400,515,1472,481,1496,503,1553,490,1612,495,1674,409,1707,411,1508],
   A:[487,1643,501,1613,492,1576,540,1320,565,1327,611,1665,603,1720,537,1703],
   W:[726,1319,770,1326,850,1440,947,1179,928,1496,913,1650,888,1962,789,1824],
   S:[977,1809,1048,1645,1019,1538,1027,1507,1103,1452,1119,1464,1078,1563,1100,1659,1026,1794],
   T:[1082,1410,1289,1435,1279,1516,1114,1940,1072,1876,1144,1478,1086,1454]
 }
 for(let [letter,pts] of Object.entries(shapes)){
   let X=pts.filter((_,i)=>i%2===0),Y=pts.filter((_,i)=>i%2)
   const x=Math.min(...X),y=Math.min(...Y),w=Math.max(...X)-x,h=Math.max(...Y)-y
   let s=surface(w,h)
   s.beginPath();for(let i=0;i<pts.length;i+=2)s.lineTo(pts[i]-x,pts[i+1]-y)
   s.clip();s.drawImage(c.canvas,left-x,top-y)
   // Open the counters at caption sizes and remove a neighbour's overhang.
   if(letter==='A'){
     s.globalCompositeOperation='destination-out'
     s.beginPath();s.moveTo(59,126);s.lineTo(70,237);s.lineTo(48,237);s.fill()
     s.clearRect(108,280,16,150)
   }
   if(letter==='S')s.clearRect(112,218,50,200)
   atlas.set(letter,s.canvas)
 }
 for(let [letter,path] of Object.entries(penwork))atlas.set(letter,cut(path,chalk))
}
// Cut companion alphabet. Pressure and texture inherit the scan, rather
// than using a fallback typeface whenever the title lacks a glyph.
const penwork={
 B:'2,0 3,35|1,1 12,4 8,14 3,16 14,21 10,29 2,35',
 C:'13,5 10,1 3,6 1,22 5,34 13,27',
 F:'2,35 3,1 14,3|1,17 10,14',
 G:'12,6 10,1 3,6 1,21 6,34 13,28 13,16 7,19',
 H:'1,1 3,34|13,0 11,35|0,19 14,15',
 I:'4,0 2,35',J:'2,1 13,2|11,2 10,27 5,34 1,24',
 K:'2,0 2,35|14,1 2,18 14,34',L:'1,0 3,34 13,30',
 M:'1,34 3,0 9,21 15,2 17,35',N:'1,35 2,1 13,32 12,0',
 O:'8,1 3,5 1,21 6,34 12,26 14,11 9,1 6,3',
 P:'2,35 2,1 13,6 11,14 2,20',
 Q:'8,1 2,9 1,23 6,33 13,24 14,10 8,1|8,22 15,35',
 R:'3,35 2,1 13,6 10,14 3,18 14,34',
 U:'1,0 2,26 7,34 12,26 14,1',V:'1,0 7,35 14,0',
 X:'0,1 14,35|13,0 1,33',Y:'0,0 7,17 14,0|7,16 5,35',Z:'1,3 14,1 1,33 14,30',
 0:'7,1 2,7 1,23 6,34 12,27 13,8 7,1',
 1:'0,8 7,1 6,35',2:'1,8 6,1 12,5 11,14 1,33 14,31',
 3:'1,4 12,1 6,16 13,22 9,31 1,34',
 4:'11,35 12,0 0,23 15,21',5:'14,2 3,1 1,15 10,13 13,24 7,33 0,29',
 6:'12,0 2,13 1,28 7,34 13,23 10,15 1,20',
 7:'0,2 13,1 4,35',8:'7,16 1,11 3,3 10,1 13,8 7,16 1,24 5,34 12,29 12,22 7,16',
 9:'3,34 12,19 12,7 7,1 1,12 3,19 13,15',
 '%':'0,34 15,0|4,2 0,6 2,11 6,7 4,2|12,24 9,31 13,33 15,27 12,24',
 '/':'1,35 11,0','-':'1,19 12,16','+':'0,18 14,16|7,9 7,27'
}
function cut(strokes,chips){
 const c=surface(184,356)
 c.scale(9,9);c.translate(2,2)
 c.lineCap='round';c.lineJoin='bevel'
 for(let path of strokes.split('|')){
   const points=path.split(' ').map(p=>p.split(',').map(Number))
   for(let i=1;i<points.length;i++){
     const [x,y]=points[i-1],[u,v]=points[i],l=Math.hypot(u-x,v-y),dx=(u-x)/l,dy=(v-y)/l
     for(let j=0;j<56;j++){
       let a=(random()-.5)*3.1,b=a*(i===points.length-1?.36:.92)+random()-.5
       let q=j<5?2.1:random()*.72,e=j<5?2:random()*.52
       c.beginPath();c.moveTo(x+dy*a-q*dx,y-dx*a-q*dy)
       c.lineTo(u+dy*b+dx*e,v-dx*b+dy*e)
       c.lineWidth=j<5?.09:.44;c.strokeStyle=j<5?'#ffffff94':'#fff';c.stroke()
     }
   }
 }
 const data=c.getImageData(0,0,184,356),d=data.data
 let lo=184,hi=0
 for(let i=0;i<d.length;i+=4)if(d[i+3]){
   let x=i/4%184,p=chips[(random()*chips.length)|0]
   lo=Math.min(lo,x);hi=Math.max(hi,x)
   d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2]
   if(random()<.028)d[i+3]*=.31
 }
 c.putImageData(data,0,0)
 const out=surface(hi-lo+1,356)
 out.drawImage(c.canvas,-lo,0)
 return out.canvas
}
const units=l=>l===' '? .32 : ('IWMT1/'.includes(l)?({I:.16,W:.64,M:.62,T:.47,1:.31,'/':.32}[l]):.455)
const cache=new Map()
export function write(c,txt,x,y,h,tint=ice,max=350,gap=.084){
 const key=[txt,h,tint,max,gap].join(';')
 let photo=cache.get(key)
 if(!photo){
   const chars=Array.from(String(txt).toUpperCase()),len=chars.reduce((a,k)=>a+units(k)+gap,-gap)
   const span=Math.min(len*h,max)
   const s=surface(Math.ceil(span*3+6),Math.ceil(h*3.48+4))
   s.translate(3,s.canvas.height*.5);s.scale(span*3/len,h*3)
   for(let i=0;i<chars.length;i++){
     const k=chars[i],w=units(k),glyph=atlas.get(k)
     if(glyph){
       const size=(k==='W'||k==='D'||k==='T'?1.127:.96)+.053*Math.sin(i*2.24+k.charCodeAt(0))
       s.drawImage(glyph,0,-size/2+.018*Math.cos(i*8),w,size)
     }
     s.translate(w+gap,0)
   }
   s.resetTransform()
   if(tint!==ice&&tint!=='#f5f4f0'){
     s.globalCompositeOperation='source-atop';s.fillStyle=tint;s.globalAlpha=.96;s.fillRect(0,0,s.canvas.width,s.canvas.height)
   }
   photo=s.canvas
   if(cache.size>180)cache.delete(cache.keys().next().value)
   cache.set(key,photo)
 }
 c.drawImage(photo,x-photo.width/6,y-photo.height/6,photo.width/3,photo.height/3)
}
