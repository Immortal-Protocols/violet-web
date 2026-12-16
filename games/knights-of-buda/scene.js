const [farRose,farLight,farPurple,farRed,grape,farGreen,emerald,brick,sandDark,bark,barkLight,barkDark,ashBlue] =
 skein('c68297 dca5b0 93617b 8c324a 63304c 87924a 496638 9a3f3f c59467 703923 ac603e 20212a a5b8ca');
let banners=[],ridgeY=0, railGround,roadColor;
function cloud(x,y,s){
 push(x,y,s,s);
 field(cld,0,0,9,-1,14,-3,20,-3,22,-6,28,-8,34,-7,39,-4,46,-5,53,-2,57,-2,62,0,50,1,32,1,24,2,4,1);
 cord(cream,1,6,-1,15,-2,22,-2,23,-5,29,-7,34,-6,37,-4);
 cord(mist,1,11,2,28,2,40,1,58,1);cord(mist,1,45,4,56,4,64,3);
 pop()
}
function ridge(r,y,k,l,h,step){
 let x=-40,Y=y;
 while(x<W+60){
  let j=x+(r()+.55)*step,f=y-r()*h,g=y-r()*h*.32,u=lerp(x,j,.48);
  field(k,x-1,Y,u-4,f+5,u,f,u+6,f+5,j+1,g,j+1,y+40,x-1,y+40);
  field(l,x,Y,u-5,f+5,u,f,u+3,f+4,u-1,f+4,u-3,f+8,u-6,f+8,u-11,f+14,u-8,f+8,x+3,Y+3);
  x=j;Y=g
 }
}
function windows(x,y,num,gap,w,h,c=jet){
 for(let i=0;i<num;i++){
  let l=x+gap*i;
  box(ash,l-1,y,w+2,h+1);box(shade,l-1,y+1,w+1,h);
  box(c,l,y+1,w,h-1);cord(c,1,l+1,y,l+w-2,y);
  if(w>4)box(flax,l+2,y+2,1,h-2);
  box(light,l-1,y+h+1,w+2,1);
 }
}
function roof(x,y,w,h,c=rust){
 field(ox,x-2,y+2,x+w*.26,y-h,x+w*.74,y-h,x+w+2,y+2);
 field(c,x-2,y,x+w*.26,y-h,x+w*.74,y-h,x+w+1,y);
 field(wine,x-2,y,x+w*.26,y-h,x+w*.31,y-h,x+w*.15,y);
 cord(brick,1,x+w*.26,y-h,x+w*.74,y-h,x+w,y);
 cord(ash,1,x,y+3,x+w,y+3);
}
function tower(x,y,w,h,cap,flag,lit=false){
 let z=x+.5*w;
 box(lit?cream:ash,x,y,w,h);
 box(lit?ivory:cream,x+floor(w*.55),y,w*.45,h);
 box(grey,x,y,2,h);box(ash,x,y,w,3);box(shade,x,y,w*.55,2);
 box(rock,x-1,y-2,w+2,3);
 for(let j=x;j<x+w;j+=4)box(cream,j,y-2,2,3);
 if(cap){
  field(rock,x-3,y-2,z-1,y-cap,x+w+3,y-2);
  field(slate,x-1,y-2,z-1,y-cap,z-4,y-4);
  field(wine,z-1,y-cap,z+2,y-cap+5,x+w+4,y-2,z+4,y-2);
  cord(ox,1,x-3,y-2,x+w+3,y-2);
  cord(brick,1,z,y-cap+1,x+w+3,y-3);
 }else box(rock,x-1,y-3,w+2,2);
 if(flag){
  cord(darkwood,1,z,y-cap,z,y-cap-14);seed(gold,z,y-cap-14,1.3);
  banners.push([...point(z,y-cap-13),flag,local[0]])
 }
 let ys=y+round(w*.25),ww=w>19?4:2;
 for(let j=ys;j<y+h-6;j+=round(w*.52)+7){
  windows(round(x+w*.19),j,1,0,ww,ww+3);
  windows(round(x+w*.72),j+2,1,0,ww-1,ww+2);
 }
}
function castle(y){
 const s=portrait?min(1.15,(y-75)/133):min(1.37,(y-46)/137);
 const sy=portrait?min(1.68,(y-75)/137):min(1.5,(y-46)/137);
 push(C,y,s,sy);
 // Outer fortifications and a distant attached wing
 box(ash,-113,-20,218,24);box(cream,-111,-18,216,20);
 for(let i=-113;i<=102;i+=7)box(cream,i,-23,4,6);
 tower(48,-67,22,67,26,-1);tower(-86,-53,19,53,25,0,true);
 box(ash,5,-36,90,37);box(cream,5,-36,65,37);roof(4,-37,91,19);
 windows(30,-28,5,9,4,6);windows(75,-29,2,9,4,6);
 // Palace keep. Cool shaded flank, narrow black openings and red tiled eaves
 let x=-21,w=40,t=-100;
 box(grey,x,t,w,77);box(ash,x+2,t,w-2,77);box(cream,x+21,t,w-21,77);box(ivory,x+23,t+2,w-24,75);
 for(let j=0;j<6;j++){box(ash,x+19,t+j*9+4,3,2);box(cream,x+20,t+6+j*9,4,2)}
 windows(-15,t+9,1,0,5,7);windows(9,t+9,1,0,4,6);
 windows(-15,t+30,1,0,4,7);windows(5,t+25,1,0,2,4);
 box(rock,x,t-2,w,3);box(shade,x,t+1,w,2);
 field(rock,x-3,t-2,x+5,t-11,1,t-20,x+32,t-11,x+w+3,t-2);
 field(slate,x-3,t-2,x+5,t-11,1,t-20,-6,t-6);
 field(ox,0,t-20,7,t-13,x+w+3,t-2,10,t-4);
 cord(wine,2,x-3,t-2,-6,t-3,x+w+3,t-2);cord(brick,1,1,t-20,x+w+2,t-3);
 cord(darkwood,1,1,t-20,1,t-36);seed(gold,1,t-36,1.45);banners.push([...point(1,t-35),1,s*1.18]);
 box(cream,-74,-43,112,46);box(ivory,-71,-42,106,45);box(ash,-74,-43,10,46);
 roof(-74,-43,112,27);
 windows(-58,-33,2,6,3,9);windows(-16,-35,7,7,3,8);
 windows(-16,-18,5,11,5,9);
 tower(-45,-62,21,65,25,0,true);windows(-42,-38,3,6,3,9);windows(-41,-18,2,8,4,7);
 tower(81,-40,15,43,20,0);tower(-108,-32,13,36,19,0);
 // Curtain wall with a vaulted opening
 box(grey,-99,-9,187,11);box(flax,-99,-8,175,10);
 for(let i=-98;i<=76;i+=6)box(cream,i,-11,4,4);
 box(ash,27,-18,28,22);box(cream,31,-18,24,22);roof(26,-19,30,9);
 seed(rock,42,-6,7,8);box(rock,35,-6,15,10);seed(darkwood,43,-6,5,6);box(darkwood,38,-6,11,10);
 for(let i=39;i<48;i+=3)box(wood,i,-7,1,9);
 pop();return s
}
function flyFlags(t){
 for(let [x,y,dir,s] of banners){
  push(x,y,dir,1);
  for(let j=1;j<25*s;j++){
   let p=sin(j*.32-t*4+y),v=round(p*(j/(17*s)+.5)),w=j<15*s?round(8*s):round((25*s-j)*.81);
   let start=v+round((8*s-w)/2);box(j%15<4?wine:red,j,start,1,w);
   if(j<18*s){box(ivory,j,start+1,1,1);box(cream,j,start+round(4*s),1,1)}
   if(j>15*s){dot(wine,j,v+round(7*s));if(j<23*s)dot(red,j,v+round(7*s)-1)}
  }pop()
 }
}
function poplar(x,y,s){
 push(x,y,s,s);box(wood,-1,-26,2,28);
 field(pine,-1,0,-6,-8,-5,-14,-7,-19,-4,-26,-2,-36,0,-40,3,-32,5,-20,7,-14,5,-6);
 field(leaf,0,-4,0,-38,4,-28,4,-20,6,-14,4,-8);cord(moss,2,2,-8,4,-16,1,-25,2,-28);
 pop()
}
function tree(x,y,dir,s){
 push(x,y,dir*min(portrait?.85:1.18,s),s);let r=rng(dir==1?712:375);
 function twig(x,y,a,l,w,n){
  let x1=x+cos(a)*l*.46,y1=y+sin(a)*l*.46,angle=a+(r()-.5)*.72;
  let u=x1+cos(angle)*l*.54,v=y1+sin(angle)*l*.54;
  cord(barkDark,w,x,y,x1,y1,u,v);cord(bark,w*.6,x+w*.18,y,x1+w*.18,y1,u,v);
  if(w>2.8){cord(barkLight,w*.19,x+w*.32,y,x1+w*.36,y1,u+w*.22,v);if(r()<.7)cord(cream,1,x1+w*.37,y1,u,v)}
  if(n>0){
   twig(u,v,angle-.24-r()*.44,l*(.57+r()*.32),max(1,w*.58),n-1);
   twig(u,v,angle+.29+r()*.53,l*(.58+r()*.32),max(1,w*.63),n-1)
  }else if(r()>.35){seed(r()>.5?rust:barkLight,u,v,1.1,1.6)}
 }
 field(barkDark,-23,0,-6,-35,-5,-78,-14,-111,-11,-150,2,-188,3,-126,8,-101,4,-61,8,-36,6,-19,24,0);
 field(bark,-12,-4,1,-30,-2,-68,-3,-89,-9,-136,1,-160,1,-127,6,-104,1,-78,6,-32,3,-17,13,-3);
 cord(barkLight,2,4,-26,2,-51,2,-72,-4,-107,-3,-131,-1,-171);
 cord(flax,2,2,-78,-1,-92,-2,-105);cord(cream,1,4,-43,5,-34,3,-28);
 twig(-2,-100,-1.02,44,7,3);twig(-3,-128,-1.83,49,8,3);
 twig(0,-152,-1.05,56,8,3);twig(0,-145,-1.46,58,8,3);
 twig(-4,-120,-2.1,28,4,2);
 pop()
}
function bud(x,y,k,s=1){
 push(x,y,s,s);cord(pine,1,0,1,0,-7);cord(leaf,2,0,-2,-3,-5);cord(emerald,1,1,-3,3,-4,4,-6);
 field(wine,-2,-6,-3,-11,-1,-9,0,-12,1,-9,3,-11,2,-6,0,-5);
 cord(k,2,-2,-10,-1,-7,1,-7,2,-10);cord(k,1,0,-11,0,-8);dot(shine,0,-6);pop()
}
function meadow(){
 let r=rng(8852);let hill=ridgeY=B-74-round((portrait?.45:.31)*max(0,B-(portrait?265:266)));
 let rise=(B-hill-20)/54;
 cloth.fill(sky);banners=[];

 ridge(r,hill+4,farPurple,farLight,38,59);ridge(r,hill+12,farRed,farRose,28,34);
 let s=castle(hill);
 for(let x=0;x<W;x++){
  let d=x-C,h=round(hill+8+4*cos(.031*d+1.4)-11*cos(.017*d));
  box(farGreen,x,h,1,B-h);
  box(olive,x,round(hill+21*rise+8*sin(d*.035-.3)),1,B-hill);
  box(moss,x,round(hill+26*rise+10*sin(d*.021+.9)),1,B-hill);
  box(grass,x,round(hill+39*rise+6*sin(d*.048+.5)),1,B-hill+1)
 }
 push(C,hill,1,rise);
 field(path,39*s,-4/rise,47*s,-4/rise,30,11,11,16,36,25,38,30,-18,54,-47,54,23,29,-2,17,4,13,22,9);
 cord(straw,1,-44,50,20,29,-5,17,6,11,20,9);pop();
 for(let i=0;i<43;i++){
  let x=round(r()*W), y=round(hill+7+11*r()+sin(x*.087)*6);
  if(abs(x-C-40*s)<19||abs(x-C)<30)continue;
  let k=[wine,grape,leaf,emerald,ox][floor(r()*5)];
  seed(k,x,y,3+r()*7,1+r()*4);cord(r()>.45?rust:lime,1,x-3,y-3,x+1,y-4,x+3,y-3)
 }
 for(let i of [-1,1])for(let j=0;j<5;j++)poplar(C+i*(80*s+22+j*9+r()*12),hill+15+r()*8,.39+r()*.83);
 for(let i=0;i<112*rise;i++){
  let x=floor(r()*W),y=floor(B-7-42*rise*r());
  box([leaf,reed,lime,olive,farGreen][floor(r()*5)],x,y,2+floor(r()*6),1)
 }
 if(portrait&&rise>1.7){
  for(let i of [-1,1])for(let j=0;j<3;j++){
   let x=C+i*(109+j*8),y=hill+16+3*j;
   poplar(x,y,.64+j*.22);
  }
 }
 tree(12,B-25,1,(B-20)/189);tree(W-13,B-29,-1,(B-20)/187);
 railGround=cloth.slice();let map=rng(47435);
 roadColor=Array.from({length:326},()=>[map()*W*2-W,round(map()*20)-6,[sandDark,flax,sand,tan][floor(map()*4)],1+floor(map()*4)]);
 for(let x=0;x<W;x++){
  let f=round(B+17+sin(x*.064)*2+r()*4-7*abs(x-C)/C);
  box(moss,x,f,1,H-f);box(leaf,x,f+5,1,H-f);box(pine,x,f+10,1,H-f)
 }
 for(let i=0;i<196;i++){
  let x=round(r()*W),y=B+22+floor(r()*(H-B-24));
  let k=[leaf,moss,olive,emerald,grass,reed][floor(r()*6)];
  cord(k,r()*1.7,x,y,x+round(r()*6-3),y-round(1+r()*4))
 }
 for(let i=0;i<40;i++){
  let x=round(r()*W),y=B+21+round(r()*(H-B-25));
  if(abs(x-C)<78)continue;
  if(i<13)bud(x,y,[rose,gold,pink][i%3],.65+r()*.59);
  else{let k=[ivory,rose,gold,pink][i%4];cord(leaf,1,x,y,x,y-4);cord(k,1,x-1,y-4,x+1,y-4);cord(k,1,x,y-5,x,y-3);dot(amber,x,y-4)}
 }
 bg=cloth.slice();rail(1,0);bg=cloth.slice()
}
function rail(size,depth){
 let s=size;
 let y=round(B-depth);
 // Project the rails, posts and loose earth around a common vanishing point.
 push(C,y,s,s);
 for(let h of [-21]){
  box(darkwood,-W,h,W*2,4);box(oak,-W,h,W*2,3);box(tan,-W,h,W*2,1);
  for(let x=-W;x<W;x+=11)box(wood,x,h+2,5,1)
 }
 for(let x=-26-52*10;x<2*C;x+=52){
  box(darkwood,x-2,-26,5,17);box(oak,x-1,-25,4,15);box(cedar,x+1,-25,1,15);
  diamond(honey,x,-26,2);dot(ink,x,-19)
 }
 pop();
 for(let x=0;x<W;x++){
  let t=round(y-s*(9+1.4*sin((x-C)/s*.039+1))+sin(.84*x));
  box(sandDark,x,t,1,4);box(path,x,t+round(s*2),1,22);box(sand,x,y+round(9*s+sin(.75*x)),1,16)
 }
 for(let [x,v,k,w] of roadColor){
  let l=round(C+x*s),j=y+round(v*s);
  if(j<B+13)box(k,l,j,round(w*s),1)
 }
 if(y<B)for(let x=0;x<W;x++){
  let j=y+round(12*s+1.6*sin(.15*x)+1.43*cos(x));
  box(moss,x,j,1,B+19-j);box(leaf,x,j+4,1,B+16-j);
  if(x%5===1)cord(grass,1,x,j+2,x-1,j-2);
  if(x%7===0)dot(straw,x,j+1)
 }
 for(let j=B+7;j<=B+30;j++)for(let x=0;x<W;x++){
  let i=x+j*W;if(bg[i]!==railGround[i])cloth[i]=bg[i]
 }
}
// Wind carries separate banks of cloud behind the roofline.
function arena(t){
 cloth.set(bg);cloudLayer=true;
 let h=max(portrait?73:57,ridgeY-10);
 let start=portrait&&B>292?93:59;
 for(let [origin,z,size,speed] of [[.12,.26,1.1,6.35],[.62,.41,.89,4.82],[.80,.14,.63,3.64],[.27,.66,.52,3.57]]){
  let x=round(mod(origin*W+speed*t+80,W+80))-80,y=round(lerp(start,h,z));
  cloud(x,y,size)
 }
 cloudLayer=false;
 flyFlags(t);
}
