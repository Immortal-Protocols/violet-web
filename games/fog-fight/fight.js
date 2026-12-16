// Position-based dolls. Constraints preserve limb lengths while the pose pulls them back onto their feet.
let dolls,round,delay,bot,win,over,match;
const bones=[[0,1,64],[1,2,41],[1,3,58],[3,4,64],[1,5,58],[5,6,64],[0,7,53],[7,8,52],[0,9,53],[9,10,52]];
function doll(d){
 const x=-d*159;
 return {d,x,v:0,hp:5,a:9,cool:0,stun:0,hit:false,hand:4,flash:0,swing:0,
  p:[[0,-87],[14,-151],[25,-191],[48,-106],[83,-144],[-16,-103],[38,-128],[50,-52],[59,-2],[-36,-56],[-64,-2]].map(([u,y])=>({x:x+d*u,y,px:x+d*u,py:y}))}
}
function resetBox(newGame=true){
 dolls=[doll(1),doll(-1)];round=0;bot=.87;delay=0;win=null;over=false;
 if(newGame)match=[0,0]
}
function jab(index){
 let b=dolls[index];if(!b||over||b.cool>0||b.stun>.045)return;
 b.hand=b.hand===4?6:4;b.cool=.45;b.a=0;b.hit=false;b.v+=b.d*238;
 b.p[8].py+=4;b.p[0].py+=2;tone(190,53,.128,.045,'triangle')
}
function evolve(b,h,menu){
 let {p,d}=b;b.a+=h;b.cool-=h;b.flash-=h;b.stun=max(0,b.stun-h);
 let beat=round*5+d*1.7,loose=clamp(1-b.stun*3,0,1),reach=b.a<.38?sin(PI*b.a/.38):0;
 let aim=-d*(menu?155:100+12*sin(beat*.46));
 b.v+=((aim-b.x)*18-b.v*5.1)*h;b.x=clamp(b.x+b.v*h,-270,270);
 let u=sin(beat)*(menu?5:9),lean=reach*35+sin(beat*.73)*(menu?9:19);
 if(!menu){u-=reach*12;lean-=max(0,1-abs(b.a-.46)*7)*23}
 let X=17+lean,Y=-149+u-reach*7;
 let target=[[-reach*6,-87+u],[X,Y],[X+10,Y-42],[X+34,Y+45],[X+73,Y-10+u],[-6,-104+u],[X+34,-133-u],[49,-52],[58,-1],[-40,-55],[-66,-2]];
 let a=b.hand;
 if(!menu){
  target[10][1]-=reach*45;
  target[10][0]-=reach*18;
  target[2][0]+=12*cos(beat);
  target[2][1]+=7*sin(beat*.8);
  target[8][0]+=13*sin(beat);
  target[a===4?6:4][0]-=reach*75;
 }
 if(reach>0){
  target[a]=[X+60+reach*80,Y+(a===4?-40:-13)*reach+35*cos(PI*b.a/.28)];
  target[a-1]=[X+23+reach*40,Y+48-reach*57]
 }
 for(let i=0;i<p.length;i++){
  let k=p[i],x=k.x,y=k.y,dead=b.hp===0,legs=i>=7;
  let spring=dead?0:(legs?430:i===a&&reach>0?1400:i===2?131:242)*loose;
  let damping=dead?.992:exp(-h*(loose*(legs?15:10)+2));
  k.x+=(x-k.px)*damping+(b.x+target[i][0]*d-x)*h*h*spring;
  k.y+=(y-k.py)*damping+((target[i][1]-y)*spring+(dead?1130:630))*h*h;
  k.px=x;k.py=y
 }
 for(let z=0;z<6;z++){
  for(let [i,j,len] of bones){
   let l=p[i],r=p[j],x=r.x-l.x,y=r.y-l.y,k=.5*(1-len/(hypot(x,y)||1));
   l.x+=x*k;l.y+=y*k;r.x-=x*k;r.y-=y*k
  }
  for(let i=0;i<p.length;i++){
   let k=p[i],floor=i===2?-33:i===4||i===6?-16:-2;
   if(k.y>floor){k.y=floor;k.px+=(k.x-k.px)*.25}
   let limit=W<H?(i===2?217:237):343;k.x=clamp(k.x,-limit,limit)
  }
 }
}
function updateFight(h,menu){
 round+=h;
 if(!menu&&!duo&&!over){
  bot-=h;
  if(bot<=0){if(abs(dolls[1].x-dolls[0].x)<279)jab(1);bot=.47+.44*Math.random()-.05*match[0]}
 }
 for(let b of dolls)evolve(b,h,menu);
 if(menu)return;
 if(over){
  delay-=h;
  if(delay<=0){if(max(...match)<2)resetBox(false);else finishFight()}
  return
 }
 for(let i=0;i<2;i++){
  let b=dolls[i],foe=dolls[1-i],f=b.p[b.hand],q=foe.p;
  if(b.a>.325||b.a<.085||b.hit)continue;
  let head=hypot(f.x-q[2].x,f.y-q[2].y)<59;
  if(!head&&hypot(f.x-q[1].x,f.y-q[1].y)>37)continue;
  b.hit=true;foe.hp--;foe.flash=.12;foe.stun=.29;foe.v+=b.d*485;b.v-=b.d*195;
  for(let j=0;j<q.length;j++){let k=j===2?8.1:j===1?5.8:j===4||j===6?-2:2.6;q[j].px-=b.d*k;q[j].py+=k*(foe.hp?(b.hand===4?.65:.95):1.16)}
  tone(139,28,.22,.3,'triangle');tone(760,85,.095,.06,'sawtooth');freeze=.047;
  if(foe.hp===0){
   win=i;match[i]++;delay=1.63;over=true;
   tone(340,58,.72,.135);break
  }
 }
}

let duo=false;
const coords=new Float32Array(44);
function geometry(){
 const tall=W<H,scale=min(W/(tall?510:674),H/420);
 gl.uniform1f(game.scale,scale);gl.uniform2f(game.origin,W*.5,H*.51+scale*106);
 for(let i=0;i<2;i++){
  dolls[i].p.forEach(({x,y},j)=>{coords[i*22+j*2]=x;coords[i*22+j*2+1]=y})
 }
 gl.uniform2fv(game.joint,coords)
}
function select(two){
 duo=two;
 $('one').setAttribute('aria-pressed',!two);$('two').setAttribute('aria-pressed',two);
 $('prompt').innerHTML=two?'Tap your side to strike<small>Left · A &nbsp;&nbsp;&nbsp; Right · L</small>':'Tap to strike<small>Or press space · First to two rounds</small>'
}
$('one').onclick=()=>select(false);$('two').onclick=()=>select(true);
function ready(){
 resetBox();$('options').hidden=false;$('status').hidden=true;
 $('sides').hidden=true;select(duo)
}
function begin(){
 resetBox();erase();$('options').hidden=true;$('status').hidden=false;
 $('sides').hidden=!duo;
 $('status').innerHTML='<div id="health"><i><b id="left"></b></i><div id="points"></div><i><b id="right"></b></i></div>';
 hud()
}
function first(right){action(duo&&right?1:0)}
function action(side){jab(duo?side:0)}
function tick(h){updateFight(h,false)}
function hud(){
 $('left').style.width=dolls[0].hp*20+'%';$('right').style.width=dolls[1].hp*20+'%';
 let score=match.join('　–　');
 if($('points').textContent!==score)$('points').textContent=score;
 let cue=over?'K.O.':'';
 if($('cue').textContent!==cue)$('cue').textContent=cue
}
function finishFight(){
 mode='end';
 message(duo?(win?'Right wins':'Left wins'):(win?'You lost':'You won'),match.join('  –  '),'Rematch')
}
function instructions(){return duo?'Tap your side or use A and L.':'Tap or press space to strike. You’re on the left.'}
