import {K,W,clamp,mist,seed,line,stroke,oval,fill,scratch,PI,abs,sin,cos} from './common.js'

// A sapling is stored as a branching set of world-space joints. Projection
// varies with camera position and wind bends increase towards the tips.
export function tree(r,k){
 const bare=k%3===1,h=186+r()*62,lean=r()*37-18
 const knots=[],branches=[[],[],[],[],[],[]]
 function at(x,y,z,f=0){
   const p={x,y,z,f,dx:0,dy:0}
   knots.push(p);return p
 }
 function mark(a,b,base,tip,layer){branches[layer].push({a,b,base,tip})}
 let last=at(0,0,0)
 for(let j=0;j<8;j++){
   let ang=j*2.4,len=10+r()*19
   mark(at(0,0,15),at(cos(ang)*len,sin(ang)*len,0),3+r()*2,.1,2)
 }
 for(let i=1;i<=14;i++){
   let u=i/14,z=h*u,b=at(lean*u+4*sin(u*8+k),6*sin(u*7),z),radius=1+8*(1-u)**1.65
   mark(last,b,radius+1.34,radius,2)
   for(let j=0;j<4;j++){
     const d=(j/2-1)*radius*.77
     mark(at(last.x+d-1,last.y,last.z),at(b.x+d,b.y,b.z+6),.26+r()*.55,.06,j===1?5:3)
   }
   last=b
   if(i<4||i>13)continue
   for(let j=0;j<2;j++){
     const a=i*2.4+j*3.12,wide=(bare?45:67)*(1-u*.66)*(.76+r()*.51)
     const x=wide*cos(a),y=wide*sin(a),dz=wide*(bare?.83+r():.21-r()*.52)
     let layer=y<0?0:4
     const bend=at(b.x+x*.51,b.y+y*.54,z+dz*.39+5,1)
     const tip=at(b.x+x,b.y+y,z+dz,3)
     mark(b,bend,2.96-u*2,1.24,layer)
     mark(bend,tip,1.44,.13,layer)
     for(let p=1;p<=(bare?4:8);p++){
       const v=p/(bare?5:9),side=p%2?1:-1
       const root=at(b.x+v*x,b.y+v*y,z+v*dz+sin(v*PI)*4.5,2*v)
       const l=(1-v*.64)*wide*(.36+.36*r()),a2=a+side*(.51+r()*.96)
       const out=at(root.x+cos(a2)*l,root.y+sin(a2)*l,root.z+(bare?1:-1)*l*(.47+r()),3+v*2)
       mark(root,out,bare?.93:1.83,.07,layer)
       for(let n=0;n<(bare?1:4);n++){
         let f=.19+r()*.69,off=(r()-.5)*l*.67
         const base=at(root.x+(out.x-root.x)*f,root.y+(out.y-root.y)*f,root.z+(out.z-root.z)*f,2+v*2)
         mark(base,at(base.x+off,base.y+side*l*.22,base.z+(bare?1:-1)*(3+r()*13),4+v*3),.3+r()*.61,.02,layer===4?4:1)
       }
     }
   }
 }
 return {knots,branches,h}
}
const tones=['#28282b','#101012','#08080a','#56565a88','#09090b','#e2e2e456']
export function boughs(c,model,x,y,s,t,cam,poster){
 const {knots,branches,h}=model
 const gust=t*1.83+x*.009+y*.006,wind=sin(gust)+.53*sin(t*3.77+y*.019)
 const ripple=sin(gust*1.7+.36)*1.62+cos(t*3.19+x*.012)
 const parallax=cam?clamp((x-cam.x)*.00068,-.19,.19):0
 const pitch=cam?clamp((y-cam.y)*.00032,-.094,.094):0
 const wobble=.31*sin(Math.floor(t*7)+x)
 for(const p of knots){
    const u=p.z/h
    p.dx=p.x+parallax*(p.z+p.y)+u*u*12*wind+p.f*(.51*ripple+wind*.38)+wobble*u
    p.dy=p.y*.52-p.z*(.91-pitch)+p.f*ripple*.31
 }
 c.scale(s,s)
 for(let i=0;i<branches.length;i++){
   c.beginPath()
   for(const v of branches[i]){
     const {a,b,base,tip}=v,dx=b.dx-a.dx,dy=b.dy-a.dy
     const inv=1/(Math.sqrt(dx*dx+dy*dy)||1),l=dy*inv,m=-dx*inv
     c.moveTo(a.dx+l*base,a.dy+m*base)
     c.lineTo(b.dx+l*tip,b.dy+m*tip)
     c.lineTo(b.dx-l*tip,b.dy-m*tip)
     c.lineTo(a.dx-l*base,a.dy-m*base)
     c.closePath()
   }
   c.fillStyle=tones[i];c.fill()
 }
}
// The fallen timber has a split lip and a broken crown. The collision
// capsule below uses the same two centres as the projected end grain.
export function stump(c,z,cam,t){
 const {x,y,r,ux,uy,len}=z
 const g=seed(z.seed),a=Math.atan2(uy,ux),w=2*len
 const v=clamp((cam.x-x)*.00075,-.14,.14),jitter=.55*sin(Math.floor(t*7)+x)
 c.save();c.translate(x,y);c.rotate(a)
 scratch(c,0,1,w*1.44,13,'#13131691',41)
 c.translate(-len,-r*.62)
 const face=r*(.33+abs(uy)*.31+v)
 fill(c,K,0,-r,w,-r*.87,w+1,r*.93,0,r)
 oval(c,K,0,0,r*.48,r)
 for(let j=0;j<53;j++){
   let u=g()*2-1,h=u*r
   let col=u<-.51?'#c9c9cc':u<-.16?'#77777c':'#333337'
   stroke(c,j%3?col:K,-g()*6,h,w+2,.85*h+g()*1.6-1,1.1*g()+.22,.09)
   if(j%3===0)stroke(c,K,g()*w*.43,h+jitter,w-12*g(),h*.91,.69,.04)
 }
 for(let [u,d] of [[.26,-1],[.61,-1],[.74,1]]){
   let X=w*u,Y=d*r*.6
   stroke(c,K,X,Y,X+10,Y+d*r*1.76,3.5,1.23)
   stroke(c,K,X+6,Y+d*r,X+1+jitter,Y+d*r*2.2,1.46,.02)
   stroke(c,'#c4c4ca',X-2,Y,X+9,Y+d*r*1.83,.62,.05)
 }
 for(let i=0;i<11;i++)stroke(c,K,6,g()*r*2-r,-g()*12+jitter,g()*r*2-r,1.3,0)
 for(let j=0;j<6;j++){
   const k=1-j*.164
   c.beginPath()
   for(let i=0;i<25;i++){
     const angle=i*2*PI/24,u=k*(.93+g()*.16)
     c.lineTo(w+face*u*cos(angle)+jitter*.4,r*.96*u*sin(angle)+j*.22)
   }
   c.closePath();c.fillStyle=j%2?'#aeafb1':K;c.fill()
 }
 for(let j=0;j<5;j++)stroke(c,K,w+face*(g()*2-1),-r,w-1,r*g(),.67,.09)
 c.restore()
}
