/* Counted alphabet. Bit rows from top to baseline. */
const letters={
 A:'08 1C 14 36 22 3E 63 63 77',B:'7C 32 33 32 3E 33 33 33 7E',C:'1D 23 63 60 60 60 61 32 1C',
 D:'7C 32 33 33 33 33 33 32 7C',E:'7F 31 31 34 3C 34 31 31 7F',F:'7F 31 31 34 3C 34 30 30 78',
 G:'1D 23 63 60 60 67 63 33 1E',H:'77 63 63 63 7F 63 63 63 77',I:'F 6 6 6 6 6 6 6 F',J:'1F 6 6 6 6 6 6 26 1C',
 K:'77 32 34 38 3C 36 33 33 7B',L:'78 30 30 30 30 30 31 31 7F',M:'1C7 C6 EE AA BA 92 82 82 1C7',
 N:'67 71 71 59 4D 4D 47 43 71',O:'1C 32 63 63 63 63 63 26 1C',P:'7E 33 33 33 3E 30 30 30 78',
 Q:'1C 32 63 63 63 63 6B 26 1C 0E 07',R:'7E 33 33 33 3E 36 33 33 7B',S:'1D 23 31 38 1E 07 23 23 1E',
 T:'7F 49 49 08 08 08 08 08 1C',U:'77 62 62 62 62 62 62 32 1C',V:'77 63 63 32 36 14 1C 08 08',
 W:'1F7 CA CA CA 7C 7C 6C 28 28',X:'77 22 36 1C 1C 36 62 62 77',Y:'77 62 36 14 1C 08 08 08 1C',Z:'7F 43 46 0C 18 30 61 61 7F',
 a:'0 0 0 1C 26 1E 36 36 1B',b:'30 10 10 1E 13 13 13 13 1E',c:'0 0 0 E 13 18 18 19 E',
 d:'6 2 2 E 1A 1A 1A 1A F',e:'0 0 0 E 1B 1F 18 19 E',f:'7 D C 1E C C C C 1E',
 g:'0 0 0 F 1A 1A E 10 1E 13 E',h:'30 10 10 1E 16 16 16 16 37',i:'0 6 0 E 6 6 6 6 F',j:'0 3 0 7 3 3 3 3 3 13 E',
 k:'30 10 10 17 16 1C 1C 16 37',l:'E 6 6 6 6 6 6 6 F',m:'0 0 0 DC 6B 6B 6B 6B EB',
 n:'0 0 0 3E 13 13 13 13 3B',o:'0 0 0 E 1B 1B 1B 1B E',p:'0 0 0 3E 13 13 13 13 1E 10 38',
 q:'0 0 0 F 1A 1A 1A 1A E 2 7',r:'0 0 0 37 1B 18 18 18 3C',s:'0 0 0 F 19 E 7 13 1E',t:'0 4 C 1F C C C D 6',
 u:'0 0 0 36 36 36 36 36 1B',v:'0 0 0 37 32 1A 1A C 4',w:'0 0 0 DB DA DA 7C 68 28',x:'0 0 0 37 1A C C 16 3B',
 y:'0 0 0 37 32 1A 1A C 4 8 18',z:'0 0 0 1F 13 6 C 19 1F',
 '0':'E 1B 1B 1B 1B 1B 1B 1B E','1':'2 6 E 6 6 6 6 6 F','2':'E 13 13 3 6 C 18 19 1F','3':'E 13 3 6 C 6 3 13 E',
 '?':'E 13 13 3 6 C 0 C C','!':'6 F F F 6 6 0 6 6','–':'0 0 0 0 0 1F','·':'0 0 0 0 0 3 3',"'":'3 3 2 4'
};
for(let ch of 'áóéíú')letters[ch]='2 4 0 '+letters[ch.normalize('NFD')[0]].split(' ').slice(3).join(' ');
for(let [ch,s] of Object.entries(letters)){let rows=s.split(' ').map(v=>parseInt(v,16));letters[ch]=[rows,Math.ceil(Math.log2(1+max(...rows)))]}
function measure(str){return Array.from(str).reduce((p,c)=>p+(letters[c]?.[1]??3)+1,-1)}
function label(str,x,y,k=ivory,shadow=ink){
 let l=round(x-measure(str)/2);y=round(y);
 for(let ch of str){
  if(!letters[ch]){l+=4;continue}
  let [rows,w]=letters[ch];
  for(let j=0;j<rows.length;j++)for(let i=0;i<w;i++)if((rows[j]>>(w-1-i))&1){
   if(shadow)dot(shadow,l+i,y+j+1);dot(k,l+i,y+j)
  }
  l+=w+1
 }
}
function flower(x,y){
 for(let i of [-1,1]){seed(red,x+i*2,y,1.65);seed(red,x,y+i*2,1.65);dot(pink,x+i*2,y-1)}
 diamond(gold,x,y,1);dot(shine,x,y)
}
function edging(y){
 box(night,0,y,W,11);box(ox,0,y+1,W,9);box(night,0,y+2,W,7);
 for(let i=0;i<W;i+=2){dot(amber,i,y+1);dot(gold,i+1,y+9)}
 for(let x=C-264;x<W+22;x+=24){
  flower(x,y+5);
  for(let d of [-1,1]){
   cord(straw,1,x+d*4,y+5,x+d*7,y+5,x+d*10,y+3);
   cord(reed,1,x+d*6,y+4,x+d*5,y+3);cord(emerald,2,x+d*8,y+7,x+d*6,y+6);
   dot(shine,x+d*9,y+7)
  }
  diamond(gold,x+12,y+5,2);dot(ivory,x+12,y+5)
 }
}
function bannerText(s,x,y,d,pad=12){
 let w=round(measure(s)/2)+pad;
 push(x,y);
 for(let i of [-1,1]){
  push(i*w,0,i,1);
  field(ink,-5,0,11,0,7,8,12,17,-4,17);
  field(d[1],-4,1,9,1,5,8,10,16,-5,16);
  cord(amber,1,1,1,9,1,5,8,9,15,0,15);pop()
 }
 box(ink,-w,-4,2*w+1,19);box(gold,-w+1,-3,2*w-1,17);box(d[1],-w+2,-2,2*w-3,15);
 cord(d[2],1,-w+2,-2,w-2,-2);cord(d[0],1,-w+2,12,w-2,12);
 for(let i of [-1,1])diamond(gold,(w-6)*i,5,1);
 label(s,0,.6);pop()
}
function button(s,y,active=false){
 let w=max(54,round(measure(s)*.5+24));push(C,y+(active?1:0));
 field(ink,-w-5,1,-w+2,-10,w-2,-10,w+5,1,w-2,13,-w+2,13);
 for(let [k,f] of [[bronze,0],[shine,1],[ox,2],[gold,3],[wine,4]]){
  let a=w-f,b=11-f;field(k,-a-5,0,-a+2,-b,a-2,-b,a+5,0,a-2,b+1,-a+2,b+1)
 }
 box(active?red:crimson[1],-w+5,-6,2*w-9,14);
 for(let i of [-1,1]){
  let x=(w-9)*i;diamond(amber,x,0,4);diamond(gold,x,0,3);diamond(wine,x,0,2);dot(cream,x,0);
  dot(gold,x-5*i,0)
 }
 label(s,0,-5,light);pop()
}
function small(x,y,kind){
 diamond(ink,x,y+1,14);diamond(amber,x,y,14);diamond(shine,x,y,13);diamond(night,x,y,12);
 if(kind==='pause'){box(cream,x-4,y-4,3,9);box(cream,x+2,y-4,3,9)}
 else if(kind==='exit'){cord(cream,2,x-4,y-4,x+4,y+4);cord(cream,2,x+4,y-4,x-4,y+4)}
 else if(kind==='help')label('?',x,y-4);
 else if(kind==='sound'||kind==='mute'){
  box(cream,x-6,y-2,4,5);field(cream,x-3,y-2,x+1,y-6,x+1,y+6,x-3,y+3);
  if(kind==='sound'){cord(straw,1,x+3,y-2,x+4,y,x+3,y+2);cord(gold,1,x+5,y-4,x+7,y-1,x+7,y+1,x+5,y+4)}
  else{cord(rose,1,x+3,y-2,x+7,y+2);cord(rose,1,x+3,y+2,x+7,y-2)}
 }
}
function plaque(x,y,w,h){
 box(ink,x-w,y-h,2*w+1,2*h+3);box(gold,x-w+1,y-h+1,2*w-1,2*h-1);box(night,x-w+2,y-h+2,2*w-3,2*h-3);
 for(let i of [-1,1])for(let j of [-1,1])diamond(shine,x+(w-2)*i,y+(h-2)*j,1)
}
function chap(str,y,k=ivory,pad=8){
 let w=round(measure(str)*.5)+pad;plaque(C,y,w,9);label(str,C,y-5,k)
}
function crown(x,y){
 push(x,y);field(amber,-13,-8,-6,-3,0,-12,6,-3,13,-8,10,3,-10,3);
 field(gold,-12,-7,-6,-1,0,-10,6,-1,12,-7,9,1,-9,1);
 diamond(red,0,-3,2);dot(shine,0,-4);cord(shine,1,-10,1,10,1);
 for(let i of [-1,1]){diamond(shine,12*i,-8,2);diamond(azure[2],7*i,-2,1)}
 diamond(shine,0,-11,2);pop()
}
for(let [n,v] of Object.entries({'4':[2,6,14,26,18,31,2,2,7],'5':[31,24,24,30,3,3,3,19,14],'6':[7,12,24,30,27,27,27,27,14],'7':[31,19,3,6,6,12,12,24,24],'8':[14,27,27,27,14,27,27,27,14],'9':[14,27,27,27,15,3,3,6,28],'+':[0,0,4,4,31,4,4]}))letters[n]=[v,5];
const [health,full,rich,weak,empty]=skein('83c444 bcdf63 518433 d7683e 311f2c');
function healthBar(a){
 const o=a.o,d=o.d,dir=a.i?-1:1;
 let left=portrait?20:25,y=portrait?29:30,w=portrait?C-35:C-80,sz=portrait?15:17;
 push(a.i?W-1-left:left,y,dir,1);
 field(ink,0,-16,w-7,-16,w+5,-1,w,16,0,16);
 field(amber,0,-15,w-8,-15,w+4,-1,w-1,15,0,15);
 field(d[0],0,-14,w-9,-14,w+3,-1,w-2,14,0,14);
 field(d[1],0,-13,w-10,-13,w-1,-3,8,-3);
 let start=sz-1,bw=w-start-3;
 box(ink,start,-2,bw+3,12);box(empty,start,0,bw,7);
 let value=round(bw*a.life/100),lag=round(bw*a.lag/100);
 if(lag>0)box(rose,start,0,lag,7);
 if(value>0){
  box(a.life>27?rich:rust,start,0,value,7);box(a.life>27?health:weak,start,0,value,5);
  box(a.wound>.295?light:a.life>27?full:honey,start,0,value,2)
 }
 for(let j=1;j<4;j++)box(night,start+round(bw*j/4),0,1,7);
 box(empty,start,10,bw,3);
 let shield=round(bw*a.guard/100);
 if(shield>0)box(a.broken?rose:gold,start,10,shield,2);
 for(let j=0;j<2;j++){
  let q=w-17-11*j;diamond(ink,q,-9,5);diamond(gold,q,-9,4);diamond(j<wins[a.i]?shine:night,q,-9,3);
  if(j<wins[a.i])dot(light,q,-10)
 }
 box(ink,-sz,-sz,2*sz+1,2*sz+2);
 box(gold,-sz+1,-sz+1,2*sz-1,2*sz-1);box(bronze,-sz+2,-sz+2,2*sz-3,2*sz-3);
 box(night,-sz+3,-sz+3,2*sz-5,2*sz-5);
 let s=(sz-3)/14;push(-1,0,s,s);
 field(d[2],-13,13,-12,10,-4,7,4,7,10,13);helm(d,0,0,0,true);
 cord(d[2],3,-1,-11,-5,-12,-9,-11,-11,-7);cord(d[3],1,-4,-12,-9,-11,-11,-9);pop();
 for(let j of [-1,1])for(let i of [-1,1])dot(cream,(sz-1)*j,(sz-1)*i);
 pop();
 label(o.name,(a.i?W-left:left)+dir*(sz+7+measure(o.name)*.5),y-13,light);
}
function fightHUD(){
 edging(0);edging(H-11);
 for(let a of fighters)healthBar(a);
}
// A cue on each knight's side signals the moment to guard.
// A gold border on Strike marks an available counter or follow-up.
function timing(){
 if(mode!=='fight')return;
 for(let a of fighters){
  let x=a.i?W-(portrait?22:25):(portrait?22:25);
  if(a.deflect||glow(a)){
   let r=portrait?15:17;
   for(let i of [-1,1])for(let j of [-1,1])diamond(shine,x+r*i,30+r*j,2)
  }
  let p=a.attack;
  if(p&&p.t<p.wind&&p.wind-p.t<.435){
   let xt=round(a.x*U),yt=round(B-(54)*U);
   let v=1-sat((p.wind-p.t)/.435);
   let ready=p.wind-p.t<=.201,width=ready?6:round(3+v*2);
   let dx=round(clamp(xt-a.dir*54*U,9,W-10));
   diamond(ink,dx,yt,width+1);diamond(ready?gold:amber,dx,yt,width);diamond(ready?snow:night,dx,yt,width-2);
   if(ready)for(let s of [-1,1])cord(shine,1,dx,yt+s*6,dx,yt+s*9)
  }
 }
}
function smallButton(text,x,y,d=crimson){
 let w=round(measure(text)/2)+15;
 push(x,y);field(ink,-w-6,0,-w,-12,w,-12,w+6,0,w,13,-w,13);
 for(let j=0;j<4;j++){
  let a=w-1-j,b=11-j;
  field([gold,shine,d[0],d[1]][j],-a-6,0,-a,-b,a,-b,a+6,0,a,b+1,-a,b+1)
 }
 for(let i of [-1,1]){diamond(gold,(w-6)*i,0,2);dot(light,(w-6)*i,0)}
 label(text,0,-5,light);pop()
}
function miniKey(x,y,key,name,active=false,cue=false){
 let k=measure(key)+8;
 push(x,y);
 box(active?gold:amber,-round(k*.5),-7,k,15);
 box(cue?gold:active?crimson[1]:night,1-round(k*.5),-6,k-2,13);
 label(key,0,-5,cue?ink:light);if(name)label(name,round(k*.5)+measure(name)/2+4,-5,cream);
 pop()
}
function guide(y){
 let opts=[['AD','Move','right'],['J','Strike','strike'],['K','Guard','guard']];
 let w=opts.reduce((sum,[k,n])=>sum+measure(k)+measure(n)+24,-8);
 plaque(C,y,round(w*.5)+6,10);
 let x=C-w/2,f=fighters[0],h=f.hold;
 for(let [k,n,a] of opts){
  let lit=a==='right'?h.right||h.left:a==='strike'?!!f.attack:h.guard;
  let mid=x+round((measure(k)+8)/2);
  if(glow(f)&&a==='strike'){
   box(shine,mid-round((measure(k)+8)/2)-2,y-9,measure(k)+12,19);
   diamond(shine,mid-15,y,2);diamond(shine,mid+measure(n)+18,y,2)
  }
  miniKey(mid,y,k,n,lit,glow(f)&&a==='strike');x+=measure(k)+measure(n)+24
 }
}
function arrowKnot(x,y,rot){
 push(x,y,1,1,rot);cord(cream,3,-4,-6,3,0,-4,6);cord(gold,1,-2,-6,4,0,-2,6);pop()
}
function touchPads(){
 const h=fighters[0].hold;
 for(let [kind,x,y,r] of padMap()){
  let on=h[kind]||Array.from(pointers.values()).includes(kind);
  let f=fighters[0];
  if(kind==='strike'&&glow(f)){
   box(shine,x-r-2,y-r-1,2*r+5,2*r+4);
   for(let i of [-1,1])diamond(gold,x,y+i*(r+3),4)
  }
  push(x,y+Number(on));
  for(let i=0;i<4;i++){
   let k=[ink,amber,shine,on?crimson[2]:kind==='strike'?crimson[1]:kind==='guard'?azure[1]:night][i],w=r-i;
   field(k,-w,-w+5,-w+5,-w,w-5,-w,w,-w+5,w,w-4,w-5,w+1,-w+5,w+1,-w,w-4)
  }
  if(kind==='left'||kind==='right')arrowKnot(0,0,kind==='left'?PI:0);
  if(kind==='guard'){push(0,0,.77,.77);pennant(0,0,azure,0,.03);pop()}
  if(kind==='strike'){
   {
    push(-1,1,1.25,1.25,-.76);
    cord(ink,5,-9,0,9,0);cord(cream,3,-3,0,9,0);cord(mirror,1,-3,-1,10,0);
    cord(gold,3,-9,0,-4,0);cord(gold,2,-4,-4,-4,4);pop()
   }
  }
  pop()
 }
}
function controlsY(){return H-(portrait?47:35)}
function menuY(){return H-(portrait?69:56)}
function controlsUI(){
 timing();
 const y=controlsY(),wide=!portrait;
 if(mode==='select'){
  let x=portrait?59:73;
  smallButton('Tournament',C-x,menuY());smallButton('2 players',C+x,menuY(),azure);
  if(touchMode)chap('Violet in blue',wide?H-25:H-30,shine);else guide(wide?H-25:H-31)
 }else if(mode==='fight'||mode==='fall'){
  if(two){
   if(!wide)chap('P1    AD    F G',y-15,shine);
   if(wide){plaque(C,y,145,11);label('P1    AD    F G',C-72,y-5,light);label('P2   Arrows   J K',C+67,y-5,blush)}
   else chap('P2   Arrows   J K',y+9,blush)
  }else if(touchMode)touchPads();else guide(y)
 }else if(mode==='result'){
  let i=winner,done=wins[i]===2,cup=done&&i===0&&roundNo===2&&!two;
  let name=two?'Player '+(i+1):fighters[i].o.name;
  let line=cup?'Violet wins the cup!':name+(done?' wins the duel':' wins the round');
  let next=done?(two?'Rematch':i?'Retry':cup?'Next cup':'Advance'):'Next round';
  chap(line,menuY()-13,shine,12);
  button(next,H-30);
  if(cup)crown(C,menuY()-40)
 }
 const [sx,py,hx]=toolPos();
 small(sx,py,muted?'mute':'sound');
 small(hx,py,mode==='fight'||mode==='fall'?'pause':mode==='result'?'exit':'help')
}
function toolPos(){
 if(touchMode&&!two&&(mode==='fight'||mode==='fall')){
  return [C-17,H-(portrait?36:32),C+17]
 }
 return [21,controlsY(),W-22]
}
function instructions(){
 let mid=round(H/2),pause=panel==='pause',h=101,w=min(C-6,153);
 plaque(C,mid,w,h);
 bannerText(pause?'Paused':panel==='versus'?'Two players':'How to fight',C,mid-h+4,crimson);
 for(let i of [-1,1]){flower(C+i*(w-10),mid+h-10);flower(C+i*(w-10),mid-h+10)}
 let lines;
 if(panel==='versus'||two)lines=[
  'Share one keyboard','Blue    AD     F strike   G guard','Red    Arrows    J strike   K guard',
  'Hold guard to block','Tap guard on the flash to parry','Strike while guarding to shove',
  'Strike again when gold flashes','First to two rounds wins'
 ];
 else if(touchMode)lines=[
  'Win two rounds to advance','Move with the arrows','Tap the sword to strike',
  'Hold the shield to guard','Tap it as the diamond lights','A parry opens a counter',
  'Strike on gold to chain hits','Guard and strike to shove'
 ];
 else lines=[
  'Win two rounds to advance','A and D move    J strikes','Hold K to guard',
  'Tap K as the diamond lights','A parry opens a counter',
  'Hold K and tap J to shove','Strike again when J turns gold','Chain up to three hits'
 ];
 for(let i=0;i<lines.length;i++)label(lines[i],C,mid-72+i*17,i===0||i===6?shine:i===2&&two?blush:milk);
 if(pause||panel==='versus'){
  smallButton(pause?'Resume':'Fight',C-56,mid+77);
  smallButton('Menu',C+55,mid+77,azure)
 }else button('Back',mid+77)
}
