const azure=skein('111b40 1d3272 244eab 3c70bf 7398d0'),
 crimson=skein('450e25 79152a ac1c32 d9333f f36a58'),
 malachite=skein('0d2832 144536 11644c 298468 63a082'),
 purple=skein('271634 452044 672959 954879 c27a90');
const player={name:'Violet',d:azure,mark:0};
const tourneys=[
 [{name:'Miklós',d:crimson,mark:1},{name:'Imre',d:malachite,mark:2},{name:'László',d:purple,mark:3}],
 [{name:'Bálint',d:purple,mark:3},{name:'István',d:crimson,mark:1},{name:'Mátyás',d:malachite,mark:2}]
];
function lily(x,y,k=gold){
 push(x,y);
 field(k,0,-6,2,-3,1,0,4,-3,6,-2,6,1,5,2,4,0,2,1,2,3,4,4,2,4,1,3,0,6,-1,3,-2,4,-4,4,-2,2,-2,1,-4,0,-5,2,-6,1,-6,-2,-4,-3,-1,0,-2,-3);
 cord(shine,1,0,-5,0,1);cord(amber,1,-3,2,3,2);cord(shine,1,-2,1,2,1);pop()
}
function herald(x,y,m,k=ivory){
 if(!m){lily(x,y);return}
 if(m===1){
  box(k,x-1,y-7,3,13);box(k,x-4,y-5,9,2);box(k,x-6,y-1,13,2);
  cord(gold,2,x-5,y+6,x-2,y+4,x+2,y+4,x+5,y+6)
 }else if(m===2){
  diamond(gold,x,y,6);diamond(shine,x,y,3);cord(gold,1,x-5,y-5,x+5,y+5);cord(gold,1,x-5,y+5,x+5,y-5);dot(cream,x,y)
 }else{
  seed(k,x,y,5,5);seed(wine,x,y,3,3);seed(gold,x,y,1.6);
  for(let i of [-1,1])for(let j of [-1,1])seed(gold,x+4*i,y+4*j,1.4)
 }
}
function pennant(x,y,d,m,a){
 push(x,y,1,1,a);
 field(ink,-12,-12,12,-12,11,2,8,8,0,14,-8,9,-11,2);
 field(bronze,-11,-11,11,-11,10,2,7,8,0,13,-7,8,-10,2);
 field(gold,-10,-11,11,-11,10,1,6,7,0,12,-7,6,-10,2);
 field(d[1],-9,-9,9,-9,8,2,6,6,0,10,-6,6,-8,2);
 field(d[2],-9,-9,0,-9,0,10,-6,6,-8,2);
 cord(shine,1,-10,0,-11,-11,10,-11);
 for(let i of [-1,1]){dot(cream,i*9,-9);dot(shine,i*8,3)}
 herald(0,-1,m);dot(shine,0,11);pop()
}
function limb(k,x,y,u,v,a,b){
 let l=Math.hypot(v-y,u-x)||1,dx=(v-y)/l,dy=(x-u)/l;
 field(k,x-dx*a,y-dy*a,x+dx*a,y+dy*a,u+dx*b,v+dy*b,u-dx*b,v-dy*b);
 seed(k,x,y,a);seed(k,u,v,b)
}
function helm(d,t,g,phase,portrait=false){
 // The curved steel plates are modeled with stepped rows of contrasting silks.
 field(ink,-11,9,-10,-4,-6,-10,0,-12,7,-10,10,-5,10,7,6,13,-5,13);
 field(iron,-10,9,-9,-4,-5,-9,0,-11,6,-9,9,-4,9,7,5,12,-4,12);
 field(metal,-8,0,-7,-6,-3,-9,3,-10,6,-8,8,-4,8,3);
 field(steel,-4,-2,-3,-8,2,-10,6,-8,8,-5,8,0);
 cord(mirror,2,-2,-8,2,-9,6,-7,7,-5);cord(steel,1,-8,0,-8,-4,-6,-6);
 cord(slate,2,-8,2,0,-1,10,-2);
 field(ink,-4,1,9,-2,13,2,12,8,5,14,0,12);
 field(steel,-2,2,10,0,12,2,11,8,5,12,1,11);
 field(metal,-2,2,4,2,7,10,4,12,1,11);
 cord(ink,2,0,2,10,0);cord(mirror,1,1,0,10,-2);
 cord(mirror,1,3,4,11,2,10,7);cord(iron,1,3,10,8,9,11,7);
 for(let j=3;j<11;j+=2)cord(slate,1,j,6-(j>5),j,8-(j>6));
 seed(rock,-5,2,2.2);seed(gold,-5,2,1.45);dot(shine,-5,1);cord(metal,1,-8,5,-6,9,-2,10);
 cord(mirror,1,-4,12,3,13);
 if(!portrait){
  const beam=mod(t*11+(d===azure?0:16),51)-10;
  if(beam>-6&&beam<6)cord(snow,1,round(beam)-1,-6,round(beam),-4,round(beam),-2)
 }
 // Plume on a gilt socket
 let curl=sin(t*3.4)*1.1+g*(2+1.8*sin(phase*TAU-1.4));
 if(!portrait){
  for(let j=0;j<5;j++){
   let q=[],a=j*1.4;
   for(let i=0;i<=20;i++){
    let z=i/20;
    q.push(-1-33*z+3*sin(z*5)-g*6*z-j*.92*z,
     -11-10*sin(z*PI*1.24)-2.2*sin(z*TAU*1.3)+a*(z+.3)-curl*z*2+sin(6*z-t*4+j)*z*2.4)
   }
   cord(j===0?d[0]:d[1],4.5,...q);cord([d[3],d[4],d[2],d[3],d[2]][j],2.4,...q)
  }
  cord(cream,1,-2,-13,-6,-18,-12,-20,-16,-20)
 }
 box(bronze,-3,-13,5,4);box(gold,-3,-13,4,2);dot(shine,-2,-12)
}
const [mail,mailHi,plate,trim,bladeShade,bladeLight]=skein('42465e 797e9b 9caec8 d89c45 58617a d4e5eb');
function clampJoint(x,y,u,v,a,b,bend){
 let dx=u-x,dy=v-y,d=max(.1,Math.hypot(dx,dy)),r=clamp((a*a-b*b+d*d)/(2*d),0,a);
 let l=sqrt(max(0,a*a-r*r))*bend;
 return [x+(dx*r+dy*l)/d,y+(dy*r-dx*l)/d]
}
function boot(hx,hy,x,y,rot,far){
 let [u,v]=clampJoint(hx,hy,x,y-6,18.5,18,1);
 let lo=far?slate:mail,mi=far?iron:metal,hi=far?metal:steel,top=far?steel:milk;
 limb(ink,hx,hy,u,v,8.3,6.7);limb(lo,hx,hy,u,v,7,5.8);
 limb(mi,hx+1,hy,u+1,v,5.3,4.3);cord(hi,2,hx+4,hy,u+4,v);
 limb(ink,u,v,x,y-5,6,4.2);limb(lo,u,v,x,y-6,5,3.3);
 limb(mi,u+.8,v,x+.6,y-6,3.7,2.2);
 cord(hi,2.4,u+3,v+2,x+2,y-8);cord(top,1,u+3,v+2,x+2,y-10);
 seed(ink,u,v,7,5.9);seed(lo,u,v,6,4.8);seed(mi,u+1,v-1,5,3.5);
 cord(hi,1,u-3,v-3,u+2,v-4,u+5,v-1);cord(top,1,u+1,v-2,u+4,v-1);dot(gold,u-4,v+1);
 push(x,y-5,1,1,rot);
 field(ink,-5,-3,4,-4,7,-1,13,1,14,5,-6,5);
 field(lo,-4,-3,3,-3,6,0,12,1,12,3,-4,3);
 cord(mi,2,-2,-2,2,-2,5,0,11,1);cord(hi,1,5,-1,10,0);
 for(let j=0;j<3;j++)cord(slate,1,3+j*3,-1+.5*j,2+j*3,2);
 cord(amber,1,-4,-4,3,-4);dot(shine,-3,-4);pop()
}
function gauntlet(x,y,r){
 push(x,y,1,1,r);
 seed(ink,0,0,6.2,5.4);seed(iron,0,0,5.1,4.3);seed(metal,1,-1,4.1,3.1);
 for(let i=-3;i<=3;i+=2){cord(slate,1,i,-1,i+1,2);dot(milk,i,-3)}
 cord(steel,1,-4,-1,0,-4,3,-3);pop()
}
function blade(x,y,angle,d,t,flash,depth=1){
 push(x,y,depth,1,angle);
 cord(ink,5,-12,0,8,0);cord(wood,3,-12,0,6,0);
 seed(bronze,-12,0,3);seed(gold,-12,0,2.1);dot(shine,-12,-1);
 field(ink,5,-4,44,-3,54,0,44,4,5,5);
 field(bladeShade,7,-3,44,-2,52,0,44,3,7,4);
 field(bladeLight,8,-3,44,-2,52,0,45,1,8,1);
 cord(mirror,1.7,8,-2,44,-2,51,0);cord(iron,1,11,1,43,1);
 cord(steel,1,10,3,43,2,49,1);
 let z=mod(t*25+(d===azure?0:21),86);
 if(z>10&&z<44){cord(snow,2,z-1,-2,z+1,1);cord(mirror,1,z+1,-2,z+3,0)}
 cord(ink,4.3,3,-9,6,-7,7,0,6,7,3,10);
 cord(amber,3,3,-9,6,-7,7,0,6,7,3,10);cord(shine,1,4,-9,7,-7,8,0,7,7,4,9);
 diamond(gold,6,0,4);diamond(d[2],6,0,2);dot(shine,5,-1);
 if(flash>0){
  let n=round(flash*7);diamond(gold,44,0,3);cord(shine,1,44-n,0,44+n,0);cord(light,2,44,-n,44,n);diamond(snow,44,0,2)
 }
 pop()
}
function mantle(a,d,t){
 let g=a.run,len=45;
 let wind=clamp(.15+g*.58+a.swing*.37+a.dash*3,0,1),lift=a.drape;
 function strand(s,r){
  let wave=sin(t*5-s*6.4+r*.93+a.i*2.43);
  let x=-6-a.drape*11*s-10*s-17*s*s-(g*16+wind*11)*s+wave*s*3.6-(1-r)*13*s;
  let y=-28+s*len-(18*wind-7*lift)*s*s+6*s*wave+4*r+2*sin(s*4+t*2)*s;
  return [x+12*r*s,y+4*r*s+r*2*wind]
 }
 for(let k=0;k<8;k++){
  let band=[];for(let j=0;j<=15;j++)band.push(...strand(j/15,k/8));
  for(let j=15;j>=0;j--)band.push(...strand(j/15,(k+1)/8));
  field(d[[0,1,2,3,2,1,2,0][k]],...band)
 }
 for(let r of [0,.16,.55,.92]){
  let p=[];for(let j=0;j<=15;j++)p.push(...strand(j/15,r));
  cord(r===.16?d[3]:r===.55?d[1]:d[0],2,...p)
 }
 let hem=[],thread=[];
 for(let k=0;k<=14;k++){hem.push(...strand(1,k/14));thread.push(...strand(.923,k/14))}
 cord(d[0],3,...hem);cord(gold,1,...hem);cord(amber,1,...thread);
 for(let k=0;k<4;k++)diamond(shine,...strand(.97,.12+k*.22),1);
 if(!a.i){
  for(let i=0;i<13;i++){
   let s=i/12,x=-9-26*s-14*wind*s,y=-37+22*s-19*wind*s+sin(s*6-t*5)*s*3;
   seed(wood,x,y,3.5,3.1);seed(i%2?cedar:oak,x,y-1,2.4);
   dot(tan,x-1,y-1);if(i===11)diamond(gold,x,y,2)
  }
 }
}
function breast(d,mark){
 field(ink,-14,-29,-7,-35,6,-34,14,-29,16,-24,10,-5,13,3,18,16,0,21,-17,15,-12,3);
 field(mail,-13,-27,-6,-34,5,-33,14,-28,12,-19,8,-6,10,3,15,14,0,18,-15,14,-10,0);
 for(let y=-19;y<15;y+=3)for(let x=-10+mod(y,2);x<=10;x+=3)dot(mailHi,x,y);
 field(iron,-13,-26,-5,-31,6,-31,14,-26,13,-17,7,-10,-6,-10,-12,-14);
 field(plate,-8,-27,1,-31,10,-28,14,-23,10,-15,4,-13,-6,-14);
 field(steel,1,-28,10,-27,12,-21,10,-17,4,-14);
 cord(milk,2,5,-27,11,-24,12,-21);cord(cream,1,6,-29,10,-28);
 for(let j=-11;j<-2;j+=4){
  cord(slate,3,-11,j-2,-3,j+1,8,j,11,j-2);
  cord(steel,1,-10,j-3,-4,j,6,j-1,10,j-3)
 }
 field(d[0],-11,0,11,0,17,17,-2,22,-17,17);
 field(d[2],-9,1,9,1,14,16,-2,20,-15,15);field(d[1],-6,1,0,1,-4,19,-9,17);
 field(d[3],3,2,7,3,10,16,6,17);cord(gold,2,-15,15,-2,20,15,16);
 for(let i=-9;i<14;i+=6)diamond(shine,i,14+round(2-abs(i)/5),1);
 cord(darkwood,5,-11,-3,0,-1,11,-2);cord(oak,2,-11,-4,0,-2,11,-3);
 box(bronze,-1,-5,7,6);box(gold,0,-4,5,4);dot(wood,2,-2);
 cord(d[0],5,-12,-31,-3,-28,10,-30);cord(d[2],3,-12,-32,-3,-29,9,-31);
 diamond(gold,-10,-29,3);dot(shine,-10,-30)
}
function arm(x,y,wx,wy,far,bend){
 let [ex,ey]=clampJoint(x,y,wx,wy,17,16,bend);
 limb(ink,x,y,ex,ey,7,5.4);limb(iron,x,y,ex,ey,6,4.5);
 cord(metal,4,x+1,y,ex+1,ey);cord(steel,1,x+3,y,ex+2,ey);
 limb(ink,ex,ey,wx,wy,5.9,4.7);limb(iron,ex,ey,wx,wy,4.8,3.6);
 cord(metal,4,ex,ey-1,wx,wy-1);cord(steel,1,ex,ey-3,wx,wy-3);
 seed(slate,ex,ey,5,4);seed(metal,ex+1,ey-1,4,3);dot(gold,ex,ey);
 seed(ink,x,y,9.4,8);seed(iron,x,y-.4,8.2,7.2);seed(metal,x+1,y-2,7.4,5.5);
 cord(steel,2,x-5,y-4,x-1,y-7,x+4,y-6,x+7,y-3);
 cord(mirror,1,x-2,y-7,x+3,y-6);cord(slate,2,x-7,y+2,x-1,y+5,x+6,y+3);
 dot(gold,x-5,y+1);dot(shine,x+5,y+1)
}
function dressPose(q){
 // Keep steel above the soil and the wrist within the shoulder's range.
 let [wx,wy,angle,lean,hx,knee]=q,sy=-25*cos(lean),sx=7+26*sin(lean);
 let ext=Math.hypot(wx-sx,wy-sy);
 if(ext>34){let m=34/ext;wx=sx+(wx-sx)*m;wy=sy+(wy-sy)*m}
 // Bend the arm to follow a continuous arc near the upper hem. Capping
 // the angle itself would jump between two inverse sine branches.
 let edge=45,top=(B-edge)/U-37+knee+wy+54*sin(angle);
 if(top<4)wy+=top<=-4?-top:(4-top)**2/16;
 if(angle>0)angle=min(angle,Math.asin(sat((36-knee-wy)/54)));
 return [wx,wy,angle,lean,hx,knee,...q.slice(6)]
}
function depthAt(p,hx,wx,angle,t){
 if(!p||p.shove)return 1;
 let gap=p.gap??abs(fighters[1].x-fighters[0].x);
 let extra=wx+hx+54*cos(angle)-gap+4;
 let u=t-p.wind;
 return 1-clamp(extra/54,0,.24)*ease(-p.arc*.79,-.01,u)*(1-ease(p.follow,p.follow+p.rest*.55,u))
}
function trails(a,p,home,d){
 let u=p.t-p.wind;
 if(u<-.076||u>p.follow+.079)return;
 let pt=[],line=[],thin=[];
 for(let j=0;j<=14;j++){
  let f=j/14;
  let tm=max(p.wind-p.arc,p.t-(1-f)*(p.heavy?.108:.088));
  let q=dressPose(movePose(p,tm,home));
  let x=q[4]+q[0],y=-37+q[5]+q[1],dx=cos(q[2]),dy=sin(q[2]);
  let r=51*depthAt(p,q[4],q[0],q[2],tm)-16*(1-f)**2,off=(p.t-tm)*a.dir*a.vx;
  pt.push(x+dx*r-off,y+dy*r);
  line.push(x+dx*(r-5)-off,y+dy*(r-5));
  thin.push(x+dx*(r-10)-off,y+dy*(r-10))
 }
 let clip=2*floor(13*ease(p.follow,p.follow+.08,u));
 let hot=p.heavy||p.counter;
 cord(hot?gold:steel,2,...pt.slice(clip));cord(hot?shine:milk,1,...line.slice(max(4,clip)));
 if(p.heavy||p.stage===3)cord(hot?amber:d[3],1,...thin.slice(max(8,clip)));
 cord(hot?shine:snow,1,...pt.slice(max(10,clip)))
}
function drawKnight(a){
 let {d,mark}=a.o,t=world+2.2*a.i,p=a.attack,run=a.run,guard=a.brace;
 let fall=a.ko?ease(.09,.56,a.ko):0,home=restPose(a);
 let [wx,wy,angle,lean,hx,knee,sx3,sy3,roll]=dressPose(p?movePose(p,p.t,home):home);
 let hy=-37+knee;
 push(a.x*U,B,a.dir*U,U);
 yarnOrigin(0,0);
 push(hx,hy,1,1-fall*.44,lean*.54);yarnOrigin(0,0);mantle(a,d,t);pop();
 for(let i=0;i<2;i++){
  let f=a.feet[i],x=(f.x-a.x)*a.dir;
  yarnOrigin(x,-f.h);
  boot(hx+(i?-6:5),hy+2,x,-f.h-(i?fall*3:0),f.r-(i?fall*.23:0),i===0)
 }
 if(p&&!p.shove)trails(a,p,home,d);
 push(hx,hy);
 let sx=7+26*sin(lean),sy=-25*cos(lean);
 let flare=p&&p.heavy?ease(.05,p.wind-p.arc,p.t)*(1-ease(p.wind-.085,p.wind+.011,p.t)):0;
 yarnOrigin(wx,wy);arm(sx,sy,wx,wy,true,-1);
 function hand(){yarnOrigin(wx,wy);blade(wx,wy,angle,d,t,flare,depthAt(p,hx,wx,angle,p?.t));gauntlet(wx,wy,angle)}
 let over=p&&wx>sx+14&&angle>-.93;
 if(!over)hand();
 push(0,0,1,1,lean);
 yarnOrigin(0,0);breast(d,mark);
 let nod=sin(t*3)*.04+a.recoil*-.21+fall*.58+guard*.035+a.focus*.09;
 push(0,-41,1.04,1.04,-lean*.74+nod);
 yarnOrigin(0,0);helm(d,t,clamp(run+a.swing*.8+a.drape*.38,0,1),a.stride);pop();
 pop();
 if(over)hand();
 let sx2=-9+24*sin(lean),sy2=-25*cos(lean);
 let ext=Math.hypot(sx3-sx2,sy3-sy2);
 if(ext>34){sx3=sx2+(sx3-sx2)*34/ext;sy3=sy2+(sy3-sy2)*34/ext}
 yarnOrigin(sx3,sy3);arm(sx2,sy2,sx3,sy3,false,-1);
 let front=p?.shove?ease(0,p.wind,p.t)*(1-ease(p.wind+.09,p.end,p.t)):0;
 let scale=1.38+.14*guard+front*.29;
 if(a.shieldHit>0&&a.blocking)scale+=.092*sat(a.shieldHit/.332);
 push(sx3,sy3,scale*(1-.19*a.swing+.08*guard+front*.24),scale,roll);
 pennant(0,0,d,mark,0);
 if(a.shieldHit>.16||a.riposte>.37||front>.66){
  let glowColor=a.riposte>.37?shine:front>.66?gold:milk;
  cord(glowColor,1.45,-11,-11,11,-11,10,2,7,8,0,13);
 }
 pop();
 if(a.deflect>0){
  let u=1-a.deflect/.201;
  cord(shine,2,sx3+13+5*u,sy3-22,sx3+22+5*u,sy3-10,sx3+23+5*u,sy3+4,sx3+17+5*u,sy3+17,sx3+9+5*u,sy3+23)
 }
 pop();pop();threadPhase=0
}
