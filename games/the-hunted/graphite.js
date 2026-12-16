import {seed,paper,clamp,ease,line,stroke,oval,fill,sin,cos,PI,abs,hypot,min,max} from './common.js'

// A dry graphite pencil laid sideways. Edges of the same sheet meet, so
// travelling past a repeat never exposes the edge of a square wash.
function rubbing(r,n){
 const patch=Float32Array.from({length:n*n},()=>r()-.5)
 return (u,v)=>{
   const x=u*n,y=v*n,i=x|0,j=y|0,a=ease(x-i),b=ease(y-j)
   const row=j*n,below=(j+1)%n*n,right=(i+1)%n
   return (1-b)*((1-a)*patch[row+i]+a*patch[row+right])+b*((1-a)*patch[below+i]+a*patch[below+right])
 }
}
export function chalkSoil(tile){
 const c=tile.getContext('2d'),s=tile.width,im=c.getImageData(0,0,s,s),src=im.data.slice()
 const r=seed(9843),large=rubbing(r,6),small=rubbing(r,28)
 // Blend the original game print across opposite margins in both axes.
 for(let j=0;j<s;j++)for(let i=0;i<s;i++){
    const u=i/s,v=j/s,fu=ease(min(i,s-i)/32),fv=ease(min(j,s-j)/32)
    const p=4*(j*s+i),x=(i+s/2)%s,y=(j+s/2)%s
    const dust=large(u,v)*22+small(u,v)*8+(r()-.5)*23
    for(let d=0;d<3;d++){
      const a=src[p+d]*fu+src[(j*s+x)*4+d]*(1-fu)
      const b=src[(y*s+i)*4+d]*fu+src[(y*s+x)*4+d]*(1-fu)
      im.data[p+d]=a*fv+b*(1-fv)+dust
    }
 }
 c.putImageData(im,0,0)
 return tile
}

// A soft irregular edge only. The tooth of the paper lives on the ground.
export function lampWash(){
 const n=592,c=paper(n,n),im=c.createImageData(n,n)
 const r=seed(713),broad=rubbing(r,10)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i/n,v=j/n,x=2*u-1,y=2*v-1
   const a=Math.atan2(y,x)
   const tooth=broad(u,v)*.019
   const d=hypot(x,y)*(1+.017*sin(7*a)+.016*cos(a*3-.32)+tooth)
   const core=1-ease((d-.23)/.35)
   const halo=1-ease((d-.28)/.62)
   const halo2=1-ease((d-.09)/.87)
   const value=core*.67+halo*.23+halo2*.10
   const p=4*(j*n+i)
   im.data[p]=im.data[p+1]=im.data[p+2]=255
   im.data[p+3]=255*value
 }
 c.putImageData(im,0,0)
 return c.canvas
}

// Light strikes the base of each pine. The dark central stroke is
// broken along the length with hatching, rather than a solid triangle.
export function cast(c,x,y,lx,ly,scale,post=false){
 const u=x-lx,v=y-ly,d=hypot(u,v)
 if(d>306||d<.1)return
 c.save()
 c.translate(x,y);c.rotate(Math.atan2(v,u))
 c.scale(scale,scale)
 const l=post?60:88+min(75,d*.81),w=post?3:8
 c.globalAlpha*=.75*(1-ease((d-114)/192))*ease(d/19)
 stroke(c,'#13111732',0,0,l,0,w*1.04,w*2.1)
 stroke(c,'#100d125c',0,0,l*.66,.6,w,w*.38)
 for(let j=-6;j<=6;j++){
   const m=sin(j*241+x*.3),r=w*j/6
   stroke(c,j%3?'#02030747':'#06040772',m*4,r,l*(.65+.27*m),r*2.09+3*m,.87+.48*m,.04)
 }
 c.restore()
}

// Roadside grass grows in clumps. Their bases stay still while their tips
// move with the same gusts as the pines. Scratch marks follow the bank.
export function bank(c,x,y,side,t,number){
 const r=seed(number)
 c.save();c.translate(x,y)
 const gust=sin(t*1.83+x*.009+y*.006)+.53*sin(t*3.77+y*.019)
 for(let j=0;j<7;j++){
   const u=(r()-.34)*33*side,v=r()*19-6
   stroke(c,'#1c171c47',u,v,u+8*side+r()*17,v-3-r()*6,r()*.7+.3,0)
 }
 for(let j=0;j<2;j++){
   const u=r()*26*side-4,v=r()*15
   const h=r()*14+4
   oval(c,'#09070a35',u,v,5+r()*6,1.15,-.17)
   for(let i=-3;i<4;i++){
     const a=r()*h+3,b=u+i*.9,y=v+r()*3
     const tip=b+i*a*.24+gust*a*.18
     stroke(c,i%3?'#19171db7':'#09080b85',b,y,tip,y-a,.39+r()*.76,0)
     if(i===1)stroke(c,'#27202a90',tip,y-a,tip+1.28,y-a-4,.96,0)
   }
 }
 c.restore()
}

// The existing charcoal clumps form the underdrawing. Pull the closer
// leaves out with a split nib and pick out a few torn edges with chalk.
export function ears(index){
 const c=paper(158,112,2),r=seed(4081+index*278)
 c.translate(79,97)
 const soot='#16151a',white='#e4e1d8'
 for(let j=0;j<5;j++){
   const dx=(j-2)*19+(r()-.5)*13
   const h=33+r()*41,v=r()*9-4,lean=r()*18-9
   c.save();c.translate(dx,v)
   const dark=r()<.29?'#343439':soot
   stroke(c,'#19161a54',-11,1,16,-4,3.6,.16)
   stroke(c,dark,0,2,lean,-h,1.45,.54)
   stroke(c,'#d4d0c180',-.8,1,lean-.3,-h,.24,.12)
   for(let i=0;i<5;i++){
     const u=.13+.145*i,side=(i+j)%2?1:-1
     const x=lean*u,y=-h*u,dx=(11+12*r())*side
     const bend=10+r()*12-i,fall=2+r()*17
     c.beginPath();c.moveTo(x,y)
     c.bezierCurveTo(x+dx*.2,y-bend*.66,x+dx*.63,y-bend-5,x+dx,y-bend+fall)
     c.bezierCurveTo(x+dx*.57,y-bend+.5,x+dx*.56,y-bend+6,x,y+3)
     c.fillStyle=i===3?'#26262a':dark;c.fill()
     c.beginPath();c.moveTo(x,y+1)
     c.bezierCurveTo(x+dx*.3,y-bend*.64,x+dx*.59,y-bend-2,x+dx,y-bend+fall)
     c.strokeStyle=r()<.5?'#a8a39692':'#504f51bf';c.lineWidth=.58;c.stroke()
     if(i%2===1)stroke(c,soot,x+dx*.83,y-bend+fall*.35,x+dx*1.09,y-bend+fall+6,.86,0)
   }
   const side=j%2?-1:1
   if(h>42){
     const X=lean*.6+2*side,Y=-h*.6
     oval(c,soot,X,Y,2.36,8,side*.3)
     for(let q=0;q<4;q++){
       stroke(c,'#87847e',X+q-.6,Y-4,X+q-2.8,Y+4,.3,0)
       stroke(c,dark,X+side,Y-6,X+side+r()*5-1,Y-r()*6-9,.49,0)
     }
     stroke(c,white,X-.7,Y-5,X-1.9,Y+1,.39,0)
   }
   for(let q=-2;q<=2;q++){
     const tx=lean+q*(1+r()*1.8),ty=-h-6-r()*7
     stroke(c,soot,lean,-h+1,tx,ty,.7,0)
     stroke(c,dark,(lean+tx)*.5,(-h+ty)*.5,tx+1.68,ty,.68,.18)
   }
   c.restore()
 }
 return c.canvas
}
