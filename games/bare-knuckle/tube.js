// Little 5 by 7 foundry. Each row is five switches, most significant on the left.
import {paper,sin,cos} from './common.js'
const abc={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,18,18,12],
 K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],
 O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],
 W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,6,8,16,31],3:[30,1,1,14,1,1,30],
 4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,4,8,8],
 8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
 '.':[0,0,0,0,0,6,6],'!':[4,4,4,4,4,0,4],'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0],'/':[1,1,2,4,8,16,16],
 '>':[16,8,4,2,4,8,16],'<':[1,2,4,8,4,2,1],'^':[4,14,21,4,4,4,4],':':[0,4,4,0,4,4,0], '*':[0,4,21,14,21,4,0]
}
export const snow='#fff8d8',gold='#ffd04b',dark='#0d081e',ice='#63edff',punch='#ff604b'
export function ink(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
export function text(c,s,x,y,n=2,col=snow,shade=true,align=0){
 const left=x-(s.length*6-1)*n*(align+1)*.5,top=y-n*3.5
 for(let pass=shade?1:0;pass>=0;pass--){
   c.fillStyle=pass?dark:col
   for(let k=0;k<s.length;k++){
    const g=abc[s[k]]
    if(!g)continue
    for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(g[j]&(16>>i))
      c.fillRect(Math.round(left+(k*6+i)*n),Math.round(top+(j+pass)*n),n,n)
   }
 }
}
export function diamond(c,x,y,s,color=snow){
 ink(c,x-1,y-s,2,2*s,color);ink(c,x-s*.74,y-1,Math.round(s*1.48),2,color)
 ink(c,x-3,y-3,6,6,color)
}
const candy=[['#ff5955','#9f224d'],['#ffdc46','#d66832'],['#59e596','#147780'],['#4dbeff','#4244b6'],['#ff9564','#b42d53'],['#dca1ff','#794bce']]
export function banner(c,s,x,y,n,t,index=0,colour){
 const advance=n*6.25
 for(let pass=2;pass>=0;pass--)for(let k=0;k<s.length;k++){
   const g=abc[s[k]]
   if(!g)continue
   const [face,side]=colour||candy[(k+index)%6]
   c.save();c.translate(x+(k-(s.length-1)/2)*advance,y+sin(k*2.63)*n*.38+Math.round(sin(t*3+k)*1.7))
   c.transform(1,.083*cos(k*4+index),-.09+sin(k*2.1)*.095,1,0,0)
   for(let j=0;j<7;j++)for(let i=0;i<5;i++){
     const b=16>>i,row=g[j]
     if(!(row&b))continue
     const X=(i-2.5)*n,Y=(j-3.5)*n,z=Math.ceil(n*.95),e=Math.ceil(n*.35)
     if(pass===2)ink(c,X-e-4,Y-e-4,n+e*2+z*.6+8,n+e*2+z+10,dark)
     else if(pass===1){
       ink(c,X+z*.6,Y+z,n+e,n+e,side)
       ink(c,X+z*.3,Y+z*.5,n+e,n+e,side)
     }else {
       ink(c,X,Y,n+e,n+e,face)
       if(!(g[j-1]&b))ink(c,X,Y,n+e,2,'#fff5c8cc')
       if(!(row&b*2))ink(c,X,Y,2,n+e,'#fffae08c')
       if(!(g[j+1]&b))ink(c,X,Y+n,n+e,e,'#36115040')
     }
   }
   c.restore()
 }
}
// Sample the game at arcade resolution, bend the raster at the perimeter,
// then put scanlines and a phosphor mask on the output side of the glass.
export function tube(){
 const crt=paper(480,240),mask=paper(960,480)
 const edge=mask.createRadialGradient(480,240,126,480,240,553)
 edge.addColorStop(0,'#17041a00');edge.addColorStop(.68,'#08021b20');edge.addColorStop(1,'#04010dcd')
 mask.fillStyle=edge;mask.fillRect(0,0,960,480)
 for(let i=0;i<480;i+=2)ink(mask,0,i,960,1,'#06071d39')
 for(let i=0;i<960;i+=3)ink(mask,i,0,1,480,'#527bd018')
 for(let i=0;i<2;i++){
   mask.strokeStyle=i?'#928abb24':'#080715';mask.lineWidth=i?2:13
   mask.beginPath();mask.roundRect?.(1,1,958,478,29);mask.stroke()
 }
 return {c:crt,draw(out){
    out.imageSmoothingEnabled=false
    ink(out,0,0,960,480,'#060517')
    for(let i=0;i<240;i++){
      const trim=Math.round(9*((i-120)/120)**4)
      out.drawImage(crt.canvas,0,i,480,1,trim,i*2,960-2*trim,2.12)
    }
    out.drawImage(mask.canvas,0,0)
 }}
}
