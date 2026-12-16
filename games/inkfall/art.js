// Paper, drags and spatters
const SKY='#757575', PAPER='#fefefd', BLACK='#060608', TAU=Math.PI*2;
function background(g,w,horizon) {
 const {j,R,line:l,area:f,hatch,b}=pen(g,17188);
 g.fillStyle=SKY;g.fillRect(-140,-100,w+280,1100);
 const ridge=[-150,horizon+5,w*.15,horizon-4,w*.34,horizon-4,w*.59,horizon,w*.84,horizon+7,w+145,horizon+5];
 f(ridge.concat([w+145,1070,-150,1070]),PAPER);
 l(ridge,3.1,BLACK,.97,.72);
 l([-50,horizon-6,w*.34,horizon-8,w*.87,horizon+10,w+70,horizon+13],1.3,BLACK,.74);
 // Broken tile seams disappearing into the horizon
 for(let i=0;i<8;i++){
   let x=i*w/6.5-85+j(65),y=horizon+17+R()*109,dx=(x-w/2)*.37;
   let p=[x,y,x+dx*.23+j(12),y+35,x+dx*.31+j(15),y+42,x+dx*.44,y+69,x+dx,850];
   l(p,1.6,BLACK,.65,.76);
   l([p[2]-j(4),p[3],p[4]+j(2),p[5],p[6]+2,p[7]],1.1,BLACK,.55);
 }
 for(let i=0;i<71;i++){
   let y=horizon+7+R()**1.8*238,x=j(w*.62)+w/2,d=R()*277+24,dy=j(7);
   l([x,y,x+d*.35,y+j(4),x+d,y+dy],R()*2+.9,BLACK,.28+R()*.5,.6)
   if(i%3===1)l([x-13,y-1,x+d*.63,y+dy-4],1.4,BLACK,.44);
 }
 for(let i=0;i<23;i++){
   const x=R()*w,y=horizon+R()*253;
   l([x,y,x+43,y+j(5),x+64,y+j(5),x+58+j(20),y+j(19)],1.5,BLACK,.49);
 }
}
function ground(g,x,y,z,k,air=0) {
 const {j,R,area:f,line:l}=pen(g,k*11+6789);
 g.save();g.translate(x,y);g.scale(z,1);g.globalAlpha*=Math.max(.16,1-air/320);
 f([-98,0,-35,-4,103,-2,144,2,27,4,-75,3],BLACK+'94');
 for(let i=0;i<15;i++){
   let d=R()*160+19,h=j(10),a=j(62);
   l([a-d,h+j(5),a,h,a+d,h+j(4)],1+R()*3,BLACK,i<7?.93:.44,.88);
 }
 g.restore();
}
// Dry, tapered ribbon with split bristles. The trajectory of each cut has its own drawing.
function sweep(g,pts,thick,seed=48,color=PAPER,tail=.92) {
 const {j,R,line:l,area:f,dot}=pen(g,seed*417+1141);
 let p=[],b=[],edge=[],ar=[];
 const [x0,y0,x1,y1,x2,y2,x3,y3]=pts;
 for(let i=0;i<=36;i++){
   let t=i/36,u=1-t;
   let x=x0*u**3+3*x1*t*u*u+3*x2*t*t*u+x3*t**3,
       y=y0*u**3+3*y1*t*u*u+3*y2*t*t*u+y3*t**3,
       dx=(x1-x0)*u*u+2*(x2-x1)*t*u+(x3-x2)*t*t,
       dy=(y1-y0)*u*u+2*(y2-y1)*t*u+(y3-y2)*t*t,
       d=Math.hypot(dx,dy)||1,rx=dy/d,ry=-dx/d;
   let w=thick*(.02+Math.pow(Math.sin(Math.PI*t),tail)*(.14+t*.88))*(1+j(.12));
   ar.push([x,y,rx,ry,w]);
   p.push(x+rx*w,y+ry*w);b.push(y-ry*w*.26,x-rx*w*.26);
   edge.push(x-rx*(w*.26+1),y-ry*(w*.26+1))
 }
 f(p.concat(b.reverse()),color);l(edge,2.9,BLACK,.85,.85);
 for(let i=0;i<15;i++){
   let start=Math.floor(R()*21),end=Math.min(36,start+5+Math.floor(R()*23)),a=[],offset=j(thick*.4)+thick*.11,h=j(1.2);
   for(let m=start;m<=end;m++){
     let [x,y,rx,ry,w]=ar[m],z=offset+w*h+j(2);
     a.push(x+rx*z,y+ry*z)
   }
   l(a,i<5?3.2:1.65,i%3?color:BLACK,.36+R()*.55);
 }
 for(let i=0;i<16;i++){
   let [x,y,rx,ry,w]=ar[Math.floor(R()*36)],a=j(thick*1.7),r=1+R()*4;
   dot(x+rx*a+j(8),y+ry*a+j(8),r,i%2?color:BLACK,.72)
 }
}
function strike(g,key,phase,seed) {
 const p=Math.max(0,phase),full=p===0,h=full?1:p===1?.74:.37;
 function sw(a,w=40,col=PAPER,t=.8){sweep(g,a,w*h,seed+p*15,col,t)}
 switch(key){
   case 'low':sw([-196,-89,100,-131,525,-85,340,-46],39);break;
   case 'up':sw([25,-21,384,-23,449,-440,4,-525],61);sw([178,-124,337,-256,321,-342,256,-399],12);break;
   case 'back':sw([351,-315,355,-125,-295,-99,-398,-262],36);sw([-330,-210,-276,-249,192,-294,320,-229],15);break;
   case 'dash':sw([-614,-95,-213,-124,100,-121,415,-159],37);sw([-401,-166,-172,-157,95,-142,326,-137],16);break;
   case 'drop':sw([-161,-466,136,-495,348,-150,363,16],62);sw([22,-318,130,-301,254,-150,296,-32],21);break;
   case 'cross':sw([-58,-411,182,-365,359,-114,443,-60],48);sw([70,-28,268,-99,306,-269,416,-375],39);break;
   case 'return':sw([140,-50,378,-105,427,-359,14,-410],46);break;
   case 'ring':sw([-387,-153,-160,-254,566,-272,402,-159],47);sw([404,-160,298,-38,-491,-58,-385,-155],53);break;
   case 'pierce':sw([-231,-139,43,-145,339,-176,566,-190],26);break;
   default:sw([-108,-354,193,-521,419,-187,386,-37],47);sw([96,-358,280,-341,377,-187,375,-137],12)
 }
}
function splat(g,x,y,seed,size,phase=0,white=true) {
 const {j,R,area:f,line:l,dot,hatch}=pen(g,877+seed*303);
 g.save();g.translate(x,y);g.scale(size,size);
 let t=phase;
 let color=white?PAPER:BLACK;
 if(t<3){
   let a=[];
   for(let i=0;i<44;i++){
     let d=i%2?17+R()*19:31+R()**2.5*113;
     let r=i*TAU/44;
     a.push(Math.cos(r)*d,Math.sin(r)*d*.73)
   }
   f(a,color);
   if(white){
     let b=[];for(let i=0;i<26;i++){let d=(i%2?9:18)+R()*7;b.push(Math.sin(i*TAU/26)*d,Math.cos(i*TAU/26)*d)}
     f(b,BLACK);
     l([-145,60,-27,10,8,-4,110,-45],7,PAPER);
   }
 }
 for(let i=0;i<67;i++){
   let r=R()*TAU,k=(R()**1.75+.05),d=28+k*(143+t*27);
   let dx=Math.cos(r),dy=Math.sin(r),xx=d*dx,yy=d*dy*.84+t*t*.98;
   let w=(2+R()**2*9)*Math.max(.12,1-t*.12),len=4+R()**2*41;
   let c=i%4===0?color:BLACK;
   if(i%3)l([xx,yy,xx+dx*len+j(3),yy+dy*len],w,c,1,.85);else dot(xx,yy,w,c)
 }
 g.restore()
}
// Cover lettering. The strokes are laid down in writing order, then dry-brushed.
function titleInk(g,x,y,scale) {
 const {j,R,area:f,line:l,dot,at}=pen(g,57341);
 g.save();g.translate(x,y);g.scale(scale,scale);g.rotate(-.087);
 function brush(x,y,X,Y,w,end,fl=0) {
   let d=Math.hypot(X-x,Y-y);
   at(x,y,Math.atan2(Y-y,X-x),()=>{
     let a=[],b=[];
     for(let i=0;i<=20;i++) {
       let t=i/20,e=(w*(1-t)+end*t)*.5,q=fl*Math.sin(Math.PI*t);
       a.push(d*t+j(i===0?7:1.6),q-e+j(2.4));b.push(q+e+j(1.7),d*t+j(i===20?7:2.2))
     }
     f([...a,...b.reverse()],BLACK);
     for(let i=0;i<29;i++) {
       let v=j(.72),start=j(10),stop=d+j(15);
       l([start,w*v,d*.41,v*(w*.59+end*.41)+fl+j(2),stop,end*v+j(1)],1+R()*3,BLACK,.48+R()*.51,1.2)
     }
     for(let i=0;i<7;i++){
       let side=j(.57),a=R()*.81,c=Math.min(1,a+R()*.42);
       l([d*a,side*(w+(end-w)*a)+fl*Math.sin(Math.PI*a),d*c,side*(w+(end-w)*c)+fl*Math.sin(Math.PI*c)],.7+R()*1.6,SKY,.73)
     }
   })
 }
 brush(46,13,-2,145,31,15,4);
 brush(90,23,47,144,29,10,1);brush(88,20,111,146,20,14,1);brush(113,128,169,-9,21,7,-2);
 brush(199,10,155,146,31,18);brush(270,16,179,87,27,11,2);brush(190,69,286,177,28,3,9);
 brush(298,23,254,146,29,16);brush(277,29,400,7,25,11,-2);brush(264,88,355,66,17,10,-3);
 brush(401,29,323,157,23,9,0);brush(406,13,409,154,26,18,4);brush(327,109,446,87,17,6,-2);
 brush(486,16,442,137,30,17,2);brush(433,138,516,125,20,9,-3);
 brush(560,23,521,134,30,18,4);brush(513,137,627,121,24,4,-1);
 // The single white cut running through the foot of the lettering
 for(let i=0;i<91;i++) {
   let x=R()*662-24,y=R()<.56?j(22)+143-13*x/600:j(28)+13;
   if(i%5)dot(x,y,1+R()**3*6,BLACK);else l([x,y,x+9,y-4],3,BLACK);
 }
 l([-27,156,242,127,437,96,641,71],4,PAPER,.9);
 l([6,164,113,152,440,112,546,98],2,PAPER,.76);
 g.restore();
}
