// Pure drawing pass, shared by the browser and handset.
let buttons=[],canFull=false,full=false,keyboardIndex=-1;
function label(g,str,x,y,size,col=BLACK,align='center',italic=false) {
 g.save();g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';
 g.font=(italic?'italic ':'')+'900 '+size+'px Arial, sans-serif';g.fillText(String(str),x,y);g.restore()
}
function plate(g,x,y,w,h,ink=BLACK,seed=809) {
 const {area:f,line:l,j,R}=pen(g,seed);
 const a=x-w/2,b=x+w/2,t=y-h/2,u=y+h/2;
 f([a-2,u,a+14,t+1,b+4,t,b-7,u-2],ink);
 for(let i=0;i<40;i++){
  let y0=y+j(h*.51);
  l([a+(y-y0)*.32+j(20),y0,x,y0+j(3),b+(y-y0)*.39+j(22),y0+j(3)],1+R()*7,ink)
 }
 for(let y0 of [t,u])l([a-16,y0+j(5),x,y0+j(6),b+16,y0+j(4)],2.1,ink,.88)
}
function hitbox(id,x,y,w,h,caption=id) {
 const b={id,x,y,w,h,caption};buttons.push(b);
 return keyboardIndex===buttons.length-1||pointerX>x-w/2&&pointerX<x+w/2&&pointerY>y-h/2&&pointerY<y+h/2
}
function action(g,key,str,x,y,w=224,main=true,sz=36) {
 let hot=hitbox(key,x,y,w+24,96,str);
 if(main)plate(g,x,y,w+(hot?17:0),76);
 if(!main&&hot)pen(g,37).line([x-w*.39,y+26,x+5,y+25,x+w*.39,y+22],4);
 if(main&&key==='start'){
   let a=x-59;
   pen(g,77).shape([a-14,y-17,a+13,y,a-16,y+17],PAPER,2,PAPER);
   x+=22
 }
 label(g,str,x,y+2,sz+(hot?2:0),main?PAPER:BLACK,'center',true)
}
function icon(g,id,x,y,s,col,active=false) {
 const {area:f,line:l,arc,shape}=pen(g,2333);
 g.save();g.translate(x,y);g.scale(s,s);
 function m(p,w=5){l(p,w,col,1,.36)}
 function solid(p){f(p,col)}
 switch(id){
 case 'pause':solid([-14,-16,-6,-17,-7,15,-15,17]);solid([5,-16,14,-17,13,16,4,16]);break;
 case 'close':m([-15,-16,15,15],7);m([16,-17,-16,16],7);break;
 case 'mute':
  solid([-19,-7,-11,-7,1,-17,1,16,-11,7,-19,7]);
  if(muted){m([6,-9,21,9]);m([21,-9,6,9])}
  else{arc(1,0,10,11,-1.02,1.02,4,col);arc(1,0,18,20,-1.08,1.08,4.8,col)}
  break;
 case 'full':
  for(let i=0;i<4;i++){solid(full?[5,-19,9,-19,9,-9,19,-9,19,-5,5,-5]:[5,-18,18,-18,18,-5,14,-5,14,-14,5,-14]);g.rotate(Math.PI/2)}break;
 case 'book':
  m([-21,14,-21,-14,-12,-16,-1,-12,11,-16,21,-14,21,14,12,12,0,16,-10,12,-21,14,-21,6],4);
  m([0,-13,0,15],4);m([5,-6,15,-8],3);m([5,1,16,-1],3);break;
 case 'jump':solid([-23,2,0,-23,24,1,7,-5,6,18,-6,21,-6,-5]);break;
 case 'dash':solid([-18,-20,7,-2,7,2,-21,21,-9,0]);solid([1,-20,26,-1,26,1,-2,21,10,0]);break;
 case 'heavy':case 'light':
  for(let i=0;i<(id==='heavy'?2:1);i++){
    solid([-10,4,14,-20,23,-23,19,-13,-5,9]);m([-21,21,-3,3],6);m([-17,1,-1,16],6);g.scale(-1,1)
  }break;
 case 'special':
  solid([-3,-26,3,-8,18,-18,10,-4,26,-1,8,4,15,16,3,8,-2,27,-5,9,-21,21,-11,4,-28,-1,-9,-5,-18,-17,-5,-10]);break;
 }
 g.restore()
}
function topBar(g) {
 let x=W-78;
 function add(id,caption){
   let hot=hitbox(id,x,76,86,88,caption);
   icon(g,id,x,76,hot?1.22:1.05,PAPER);x-=86
 }
 if(mode==='play')add('pause','Pause');
 if(canFull)add('full',full?'Exit fullscreen':'Fullscreen');
 if(!window.violetSound) add('mute',muted?'Sound on':'Mute');
 if(mode==='play')add('book','Moves')
}
function cover(g) {
 let x=W*.575,z=Math.min(1.1,W/1350),X=v=>x+v*z,Y=v=>629+v*z;
 const phase=reduced?0:Math.floor(now*8)%6;
 let a=W*.155,b=X(-284),d=X(321);
 ground(g,a,610,.91,5);ground(g,b,624,1,2);ground(g,x+4,634,1.18,3);
 ground(g,d,617,.95,1);ground(g,W-38,685,1.45,44);
 shadow(g,a,618,1,.82,'run',3,1,44);
 shadow(g,b,624,1,z,'stagger',1,0,8);
 shadow(g,d,572,-1,z*.964,'fly',3,0,9);
 // The hit is held like a printed panel. Only the dry ink boils.
 g.save();g.translate(x,629);g.scale(-z,z);
 sweep(g,[-49,-395,105,-513,226,-355,274,-198],29,101+(phase%2),PAPER);
 sweep(g,[298,-204,253,-181,128,-110,-91,-305],18,77+(phase%2),PAPER);
 splat(g,242,-195,58,.76,phase%2);
 const {line:l,shape:s,area:f,hatch:h,dot,R,j}=pen(g,894);
 s([56,-219,-98,-239,-102,-182,57,-210],PAPER,2.4);
 h(-102,-239,7,63,3,1.4,10,BLACK,2);
 l([-103,-241,-105,-205,-100,-177],6);
 h(-68,-237,-5,52,2,1,13,'#666',1);
 for(let i=0;i<64;i++){
   let u=R()*Math.PI*1.9;
   dot(Math.cos(u)*(252+j(85)),Math.sin(u)*(219+j(109))-225,1+R()**3*7,i%3?BLACK:PAPER)
 }
 l([311,-222,196,-153,76,-71],5,PAPER,.92);
 l([329,-241,234,-178,146,-119],2,BLACK);
 g.restore();
 hero(g,x,629,-1,z,'crest',phase%2);
 shadow(g,-28,818,1,1.64,'run',1,2,8);
 shadow(g,W+48,728,-1,1.38,'run',2,0,2);
 let logoScale=Math.min(.97,(W-50)*.418/615);
 logo(g,76,88,logoScale*.93);
 action(g,'start','PLAY',W/2,716,244,true,41);
 let hot=hitbox('book',W-165,717,217,100,'Moves');
 icon(g,'book',W-232,713,hot?1.12:.94,BLACK);
 label(g,'MOVES',W-143,717,hot?31:29,BLACK,'center',true);
 if(best)label(g,'BEST  '+best,177,719,27,BLACK,'left',true);
 topBar(g)
}
function opponent(g,e) {
 let f=Math.floor(e.s*12),q=e.state,x=e.x,y=FLOOR+e.dy-e.y;
 if(q==='run'){f=Math.floor(e.walk*12)%8;if(e.kind===0&&f===0){q='rush';f=0}}
 if(q==='idle')f%=12;
 if(q==='wind')f=Math.min(4,Math.floor(5*e.s/e.wind));
 if(q==='attack')f=Math.min(4,Math.floor(e.s*15));
 if(q==='leap')f=Math.min(4,Math.floor(e.s*10));
 if(q==='fly'){f=Math.min(4,Math.floor(e.s*7));if(e.drape&&e.s>.16&&e.s<.55){q='drape';f=0}}
 if(q==='fall')f=Math.min(5,Math.floor(e.s*16));
 if(q==='hurt')f=Math.min(2,f);
 if(q==='dead')f=0;
 g.save();
 if(q==='dead'&&e.s>1)g.globalAlpha=Math.max(0,1-Math.floor((e.s-1)*8)/7);
 shadow(g,x,y,e.face,e.z,q,f,e.kind,1);
 if(q==='attack'&&e.s>.087&&e.s<.23){
   g.save();g.translate(x,y);g.scale(e.face*e.z,e.z);
   sweep(g,[37,-333,195,-350,328,-175,302,-40],19,e.id,BLACK);
   g.restore()
 }
 if(e.hp>0&&e.armored&&world>e.guardUntil){
   let {line:l}=pen(g,894);g.save();g.translate(x,y);g.scale(e.face*e.z,e.z);
   let ax=q==='run'?45:q==='attack'?58:19;
   for(let dx of [0,13])l([ax-14+dx,-240,ax+12+dx,-198],7,PAPER);
   g.restore()
 }
 if(q==='wind'&&f>=2){
   const {line:l,dot}=pen(g,98);let cx=x+e.face*(e.kind===2?47:0),cy=y-316*e.z;
   l([cx,cy-62,cx,cy-24],12,PAPER);dot(cx,cy-13,9,PAPER)
 }
 if(e.elite&&e.hp>0) {
   plate(g,x,y-452,138,9);plate(g,x-63*(1-e.hp/e.max),y-452,127*e.hp/e.max,4,PAPER)
 }
 g.restore()
}
function effects(g,f) {
 let t=f.t/f.len,k=Math.floor(t*7);
 g.save();g.translate(f.x,f.y);g.scale(f.dir||1,1);
 let {j,R,line:l,area:fill,shape:s,hatch:h,dot,at}=pen(g,f.id*181);
 switch(f.type){
 case 'guard':
  for(let i=0;i<8;i++){
    let dy=j(97),x=-19-k*7;
    l([0,0,x+dy*.4,dy],5-k*.61,PAPER)
  }
  l([-49,-66,-18,0,25,73],12-k,PAPER);break;
 case 'cut':strike(g,f.key,Math.floor(t*3),f.id);break;
 case 'hit':case 'ouch':case 'parry':
  splat(g,0,0,f.id,f.big?1.14:.9,k,f.type!=='ouch');break;
 case 'ghost':g.globalAlpha=.28*(1-t);hero(g,0,0,1,1,f.name);break;
 case 'fragment':{
   let v=Math.floor(t*14)/14;
   g.translate(389*v,148*v*v-520*v*(1-v));g.rotate(v*7);
   s([-89,-3,43,-5,64,-3,51,3,-89,4],BLACK,2);
   if(f.kind===1){s([30,-9,61,-10,85,19,92,38,54,21,22,26],BLACK,2.3);h(39,3,29,16,3,0,6,PAPER,1.5)}
   else s([29,-4,132,-6,150,-14,141,-4,122,1,33,4],BLACK,2);break
 }
 case 'dust':
  for(let i=0;i<24;i++){
    let a=j(1),x=a*(55+k*31),y=R()*65*Math.sin(t*3.14);
    l([x,-y,x+a*(67-k*9),-y-6],4-k*.5,i%3?BLACK:PAPER,.89)
  }break;
 case 'page':
  if(!reduced)for(let i=0;i<19;i++){
    let y=j(410)-200,dx=j(W);l([dx-760,y+42,dx,y,dx+720,y-44],(8-k)*R(),i%3?BLACK:PAPER,.62)
  }break;
 case 'need':case 'heal':case 'ready':
  g.globalAlpha=clamp((1-t)*4,0,1);
  label(g,f.type==='need'?Math.floor(boy.focus)+'%':f.type==='heal'?'+1':'READY',0,-35*t,30,PAPER,'center',true);break
 }
 g.restore()
}
function scene(g,cleanScene=false) {
 let shake=reduced||mode==='replay'?0:quake,d=Math.floor(world*30);
 g.save();g.translate(Math.sin(d*13)*shake,Math.cos(d*4)*shake*.46);
 scenery(g);
 for(let m of marks){
   let {line:l,dot,j,R}=pen(g,47*m.id);
   for(let i=0;i<14;i++){let x=m.x+j(100),y=m.y+j(9);l([x,y,x+j(77),y+j(3)],R()*4);dot(x,y,2+R()*6)}
 }
 for(let e of foes)if(e.state!=='dead'||e.s<1.22)ground(g,e.x,FLOOR+e.dy,.75*e.z,e.id,e.y);
 ground(g,boy.x,FLOOR,1.06,5,boy.y);
 for(let e of foes)if(e.hp<=0)opponent(g,e);
 for(let e of foes)if(e.hp>0)opponent(g,e);
 for(let f of fx)if(['ghost','page','fragment','dust'].includes(f.type))effects(g,f);
 g.save();
 if(boy.inv>0&&boy.hp>0&&!boy.stun&&!boy.attack&&!reduced&&Math.floor(world*14)%2)g.globalAlpha=.66;
 hero(g,boy.x,FLOOR-boy.y,boy.face,1,boy.drawing||pose(),Math.floor(world*8)%2);
 g.restore();
 for(let f of fx)if(!['ghost','page','fragment','dust'].includes(f.type)&&(!(mode==='replay'||cleanScene)||!['need','ready','heal'].includes(f.type)))effects(g,f);
 if(flash>0&&!reduced&&mode!=='replay'){
   g.globalAlpha=flash*2.1;
   const {line:l,j,R}=pen(g,517);
   for(let i=0;i<76;i++){
    let side=i%2?0:W,y=R()*800;
    l([side,y,side+(side===0?1:-1)*R()*317,y+j(88)],R()*23)
   }
 }
 g.restore()
}
function hud(g) {
 const {line:l,area:f,arc}=pen(g,83);
 // Six notches, and an ink reservoir in the same brush stroke
 plate(g,189,77,259,68);
 for(let i=0;i<6;i++){
   let x=79+39*i;f([x,90,x+12,57,x+40,56,x+26,90],i<boy.hp?PAPER:'#505051')
 }
 l([82,103,287,103],4,SKY);
 if(boy.focus>0)l([82,103,82+205*boy.focus/100,103],7,PAPER);
 label(g,String(score).padStart(6,'0'),353, 76,40,PAPER,'left',true);
 label(g,'WAVE '+String(stage).padStart(2,'0'),354,108,21,PAPER,'left');
 if(combo>1){label(g,combo+' HIT',61,boy.focus===100?188:166,36+comboStamp*51,PAPER,'left',true)}
 if(ann){
   g.save();g.globalAlpha=Math.min(1,ann.life*4);
   label(g,ann.text,W/2,168,ann.text.length>12?34:55,PAPER,'center',true);g.restore()
 }
 topBar(g);
 if(touchMode){
   let x=175,y=630;
   hitbox('pad',x,y,329,308,'Move');
   g.save();g.globalAlpha=.64;
   arc(x,y,111,111,0,TAU,10,PAPER);arc(x,y,110,110,0,TAU,5,BLACK);
   arc(x,y,104,106,-1.5,2,3,BLACK);
   for(let d of [-1,1]) f([x+d*89,y,x+d*64,y-20,x+d*64,y+20]);
   f([x,y+88,x-19,y+67,x+19,y+67]);f([x,y-88,x-19,y-67,x+19,y-67]);
   let px=x+pad.x*75,py=y+pad.y*72;
   g.fillStyle=BLACK;g.beginPath();g.arc(px,py,44,0,TAU);g.fill();arc(px,py,44,43,0,TAU,5,PAPER);g.restore();
   function padKey(key,x,y,r) {
     hitbox(key,x,y,2*r+19,2*r+19);
     const hot=liveKey(key),ready=key==='special'&&boy.focus===100;
     g.save();g.globalAlpha=hot||ready ? .98 : key==='dash'&&boy.cd>0?.47:.77;
     let c=hot||ready?PAPER:BLACK;
     g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
     arc(x,y,r+1,r+2,0,TAU,5,c===BLACK?PAPER:BLACK);
     arc(x,y,r+4,r+4,-.7,4.35,4,BLACK);
     icon(g,key,x,y,r/40,c===BLACK?PAPER:BLACK);
     if(key==='special'||(key==='dash'&&boy.cd>0)){
        let n=key==='special'?boy.focus/100:1-boy.cd/.58;
        if(n>.01)arc(x,y,r-5,r-5,-1.571,TAU*n-1.571,8,c===BLACK?PAPER:BLACK)
     }
     g.restore()
   }
   padKey('light',W-127,651,78);
   padKey('heavy',W-112,483,58);
   padKey('jump',W-296,685,56);
   padKey('dash',W-282,541,57);
   padKey('special',W-423,633,49)
 }else{
   g.save();g.globalAlpha=.91;g.fillStyle=PAPER;g.fillRect(19,701,W-38,79);g.restore();
   let txt=[['A/D','Move'],['SPACE','Jump'],['J','Slash'],['K','Dash'],['L','Heavy'],['I','Special']],dx=Math.min(185,(W-145)/6);
   for(let i=0;i<6;i++){
     let [k,t]=txt[i],x=W/2+(i-2.5)*dx;
     hitbox(['pad','jump','light','dash','heavy','special'][i],x,735,dx,77,t);
     let n=k==='SPACE'?89:k==='A/D'?57:38,x0=x-(n+t.length*13+13)/2;
     g.fillStyle=BLACK;g.fillRect(x0,717,n,37);
     label(g,k,x0+n/2,737,21,PAPER,'center',true);label(g,t,x0+n+12,736,23,BLACK,'left');
   }
 }
 if(boy.focus===100){
   plate(g,190,135,208,38);
   label(g,touchMode?'SPECIAL':'I   SPECIAL',190,136,24,PAPER,'center',true)
 }
}
const LESSONS=[
 ['BASICS',[
  ['Move','A / D','Drag the left pad.'],
  ['Jump','Space','Tap the up arrow.'],
  ['Slash','J','Hold one blade for four moves.'],
  ['Heavy','L','Tap crossed blades to launch a foe.'],
  ['Dash','K','Use the chevrons to slip through a crowd.'],
  ['Inkfall','I','Tap the star when the meter is full.']]],
 ['COMBINATIONS',[
  ['Sweep','Down + J','Pull down and slash.'],
  ['Thrust','Move + L','Move into a heavy strike.'],
  ['Gale','K then J','Dash, then slash through the line.'],
  ['Whirl','K then L','Dash, then strike both sides.'],
  ['Air cut','Jump + J','Slash in the air.'],
  ['Dive','Jump + L','Come down with a heavy strike.']]],
 ['SURVIVAL',[
  ['Counter','K then J','Dash just before a hit, then strike.'],
  ['Warning','!','A shadow is about to attack.'],
  ['Health','6 marks','Recover one mark between waves.'],
  ['Focus','Ink meter','Fill it with hits and counters.'],
  ['Guard','L','Break a brute’s guard with Heavy.'],
  ['Pause','P / Esc','Pause to check your moves.']]]
];
function guide(g){
 const w=Math.min(W-86,1270),x=(W-w)/2+30;
 g.fillStyle=PAPER;g.fillRect(0,0,W,800);
 const {line:l}=pen(g,28);let [title,rows]=LESSONS[bookPage];
 plate(g,x+189,97,392,80);
 label(g,title,x+187,99,37,PAPER,'center',true);
 if(hitbox('close',W-x-17,94,102,100,'Close'))icon(g,'close',W-x-17,94,1.42,BLACK);
 else icon(g,'close',W-x-17,94,1.15,BLACK);
 const size=Math.min(31,w/39.5);
 for(let i=0;i<rows.length;i++) {
   let y=212+77*i,[name,keys,info]=rows[i];
   l([x-18,y+37,W-x+15,y+36],1.7,BLACK,.51);
   label(g,name,x,y,size*1.18,BLACK,'left',true);
   label(g,keys,x+w*.205,y,size,'#58585b','left');
   label(g,info,x+w*.411,y,size,BLACK,'left')
 }
 action(g,'prev','PREV',x+89,709,172,false,30);
 label(g,(bookPage+1)+'   /   3',W/2,709,28);
 action(g,'next','NEXT',W-x-99,709,198,true,31)
}
function menu(g) {
 let over=mode==='over';
 g.fillStyle='rgba(250,250,248,.87)';g.fillRect(0,0,W,800);
 let x=W/2;
 if(over){
   label(g,score>record?'NEW BEST':'GAME OVER',x,126,79,BLACK,'center',true);
   label(g,String(score).padStart(6,'0'),x,271,123,BLACK,'center',true);
   label(g,'WAVE '+stage+'     /     '+counter+' SHADOWS     /     '+maxCombo+' HIT CHAIN',x,384,30);
   label(g,'BEST  '+best,x,445,29)
 }else{
   label(g,'PAUSED',x,189,89,BLACK,'center',true);
   label(g,'WAVE '+stage+'     /     '+score+' POINTS',x,283,31);
   action(g,'book','MOVES',x-163,409,211,false,33);
   action(g,'mute',muted?'SOUND OFF':'SOUND ON',x+144,409,238,false,33)
 }
 if(historyFrames.length)action(g,'replay','REPLAY',x,over?511:490,210,false,32);
 action(g,over?'again':'resume',over?'PLAY AGAIN':'RESUME',x,596,342,true,39);
 action(g,'title','TITLE',x,705,162,false,31)
}
function border(g) {
 const {line:l}=pen(g,81);
 const b=15;
 g.fillStyle=PAPER;g.fillRect(0,0,W,b);g.fillRect(0,800-b,W,b);g.fillRect(0,0,b,800);g.fillRect(W-b,0,b,800);
 g.strokeStyle=BLACK;g.lineWidth=4;g.strokeRect(b,b,W-2*b,800-2*b);
 l([b,b,W-b,b,W-b,800-b,b,800-b,b,b],2,BLACK,.95,.84)
}
function drawScreen(g){
 buttons.length=0;
 if(mode==='title'){scenery(g);cover(g)}
 else if(mode==='guide')guide(g);
 else if(mode==='replay')replayPanel(g);
 else{scene(g);if(mode==='play')hud(g);else menu(g)}
 border(g)
}
function replayFrame(g) {
 let saved=[boy,world,foes,fx,marks,W],h=historyFrames[frameAt];
 g.save();g.scale(W/h.w,1);
 try{
   boy=h.boy;world=h.world;foes=h.foes;fx=h.fx;marks=h.marks;W=h.w;scene(g)
 }finally{[boy,world,foes,fx,marks,W]=saved;g.restore()}
}
function replayPanel(g){
 replayFrame(g);if(!panelUI)return;
 let {area:f,line:l,arc}=pen(g,19);
 plate(g,184,77,240,58);label(g,'REPLAY   /   '+String(frameAt+1).padStart(2,'0'),183,79,28,PAPER,'center',true);
 hitbox('exit',W-82,78,94,96,'Back');icon(g,'close',W-82,78,1.18,PAPER);
 if(savePanel){hitbox('save',W-247,79,195,89,'Save PNG');label(g,'SAVE PNG',W-241,80,29,PAPER,'center',true)}
 g.fillStyle=PAPER;g.fillRect(18,684,W-36,98);
 action(g,'earlier','PREV',99,733,133,false,28);
 hitbox('roll',222,734,100,89,'Play or pause');
 if(runningFilm)icon(g,'pause',222,734,1.15,BLACK);else f([210,712,246,734,210,754]);
 hitbox('scrub',W/2,733,W-550,95,'Seek');
 let cx=317+(W-634)*frameAt/Math.max(1,historyFrames.length-1);
 l([304,734,W-299,734],4,BLACK);l([316,734,cx,734],9);
 for(let i=0;i<historyFrames.length;i+=4){let x=317+i*(W-634)/Math.max(1,historyFrames.length-1);l([x,722,x,744],2)}
 f([cx-10,716,cx+15,716,cx+8,753,cx-17,753]);
 action(g,'later','NEXT',W-198,733,129,false,28);
 hitbox('hide',W-80,733,93,90,'Hide controls');
 arc(W-80,733,28,16,0,TAU,4,BLACK);g.fillStyle=BLACK;g.beginPath();g.arc(W-80,733,7,0,TAU);g.fill();
 l([W-106,754,W-55,712],4)
}
