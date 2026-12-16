import {write,ice,coal} from './moon/lettering.js'
import {paper,seed,wash,line,stroke,oval,PI,sin,cos,star} from './common.js'
import {bite} from './coal.js'

export function action(c,label,y,hover){
 c.save();c.translate(200,y)
 if(hover)c.scale(1.055,1.055)
 write(c,label,0,0,42,ice,191,.136)
 for(const d of [-1,1]){
   const x=d*(label.length*11.6+26)
   star(c,x,1,hover?5:3.7,ice)
 }
 c.restore()
}
let plate
function light(){
 const d=paper(400,800,2),r=seed(778)
 wash(d,0,0,400,800,[[0,'#a6a5a5'],[.23,'#f6f4ec'],[.48,'#dfdeda'],[.77,'#f2f0eb'],[1,'#cacaca']])
 oval(d,'#fffef8',153,279,120,120)
 for(let i=0;i<103;i++){
   const x=r()*400,y=441+r()*52,h=(r()*.66+.42)*(45+.004*(x-200)**2)
   const top=x+(r()-.5)*32
   const k='rgba(23,22,29,'+(.022+r()*.094)+')'
   stroke(d,k,x,y,top,y-h,.7+r()*2.9,.07)
   for(let j=0;j<31;j++){
     const a=j/31,u=top+(x-top)*a,v=y-h+h*a,w=(j%2?1:-1)*(2+r()*23)*a
     stroke(d,k,u,v,u+w,v+abs(w)*r()+3,r()*2,.08)
   }
 }
 wash(d,0,363,400,135,[[0,'#f3f2ec00'],[1,'#efeee9']])
 wash(d,0,498,400,302,[[0,'#efeee9'],[1,'#d7d5d1']])
 for(let j=0;j<335;j++){
   const x=r()*480-40,y=454+sin(.019*x)*5+r()**2*37
   stroke(d,'#17171a2a',x,y,x+r()*61,y+(r()-.63)*10,r()*1.53,.12)
   if(abs(x-201)>109)for(let i=0;i<4;i++)stroke(d,'#17171a6e',x,y,x+(r()-.53)*14,y-r()**4*35,1.2*r(),.09)
 }
 return bite(d,.85)
}
const abs=Math.abs
export function morning(c,tableau,art,t){
 c.drawImage(plate??=light(),0,0,400,800)
 tableau(emit=>art.east(emit,200,459,t))
 art.glow(c,208,452,t,3,0,4)
 write(c,'DAYBREAK',200,617,89,coal,308,.049)
 // An unobtrusive way home. The rest of the artwork starts a fresh walk.
 line(c,coal,1.6,36,23,24,34,34,43)
 line(c,coal,1.5,24,34,45,33)
}
