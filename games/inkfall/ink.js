/* The brush only works in drawing space. Identical seeds give identical cels. */
function pen(g,seed=1) {
 let state=(seed|0)||1;
 const R=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const j=a=>(R()-.5)*a*2;
 const B='#08080a',W='#fdfdfb';
 function area(p,c=B) {
   g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);
   for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
   g.closePath();g.fill();
 }
 // pressure is sampled along the actual stroke, once on each edge
 function line(p,w=1,c=B,alpha=1,fuzz=.55) {
   let a=[],b=[],u=p.length-2,L=0;
   for(let i=0;i<u;i+=2)L+=Math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]);
   if(!L)return;
   let v=0;
   for(let i=0;i<u;i+=2) {
     let x=p[i],y=p[i+1],dx=p[i+2]-x,dy=p[i+3]-y,d=Math.hypot(dx,dy)||.1,steps=Math.ceil(d/(w>4?6:10));
     for(let k=0;k<steps;k++){
       let t=k/steps,m=(v+t*d)/L;
       let z=w*(.14+.39*Math.sin((.06+.94*m)*Math.PI))*(1+j(.28));
       let X=x+dx*t+j(fuzz),Y=y+dy*t+j(fuzz),nx=dy/d*z,ny=-dx/d*z;
       a.push(X+nx,Y+ny);b.push(Y-ny,X-nx);
     }
     v+=d;
   }
   let A=g.globalAlpha;g.globalAlpha*=alpha;area(a.concat(p[u],p[u+1],b.reverse()),c);g.globalAlpha=A;
 }
 function dot(x,y,w,c=B,a=1){
   let A=g.globalAlpha;g.globalAlpha*=a;
   area([x-w*.4,y+w*.45,x-w*.52,y-w*.1,x-w*.15,y-w*.55,x+w*.51,y-w*.35,x+w*.27,y+w*.28],c);
   g.globalAlpha=A;
 }
 function shape(p,c=W,w=2.5,edge=B) {
   area(p,c);let q=p.concat(p[0],p[1],p[2],p[3]);
   line(q,w,edge,1,.86);
   for(let i=0;i<p.length;i+=2) {
     let x=q[i],y=q[i+1],dx=q[i+2]-x,dy=q[i+3]-y,d=Math.hypot(dx,dy);
     if(d<5||R()<.11)continue;
     let f=j(.27),t=1+j(.4);
     line([x+dx*f+j(3.2),y+dy*f+j(3),x+dx*t+j(3),y+dy*t+j(3.4)],w*(.45+R()*.46),edge,.5+R()*.46);
   }
 }
 function hatch(x,y,dx,dy,gapX,gapY,n,c=B,w=1,a=.8) {
   for(let i=0;i<n;i++) {
     let l=.5+R()*.85;
     line([x+j(1),y+j(2),x+dx*l+j(1.9),y+dy*l+j(2)],w*(.7+R()*.62),c,a);
     x+=gapX;y+=gapY;
   }
 }
 function at(x,y,angle,f,sx=1,sy=1){g.save();g.translate(x,y);g.rotate(angle);g.scale(sx,sy);f();g.restore()}
 function arc(x,y,rx,ry,from,to,w,c=W,a=1) {
   let p=[];for(let i=0;i<=20;i++){let t=from+(to-from)*i/20;p.push(x+rx*Math.cos(t),y+ry*Math.sin(t))}
   line(p,w,c,a,.5)
 }
 return {R,j,B,W,area,line,dot,shape,hatch,at,arc}
}
