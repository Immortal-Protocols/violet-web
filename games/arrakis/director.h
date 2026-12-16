#include "sequence.h"
static float sinGrow(void){return sq(sn(PI*ramp(3.12f,1.32f,banner)));}
static float G,accum,crest,camFloat,camForce,camSlide,predatorLift;
static float reachCam(void){
 float levelOut=sinGrow();
 return eye==1?-.33f:eye==2?-girth*4.0f:(6.24f+girth*4.58f)*(1+(reduced?0:.12f*dive+.11f*leap+.19f*levelOut));
}
static void steerCam(float dt){
 // Pull back before an attacking head can cross the chase camera.
 float danger=0;
 if(threat>=0&&eye==0){
  float w=radiusOf(worms[threat].size);
  V off=sub(worms[threat].p,head);
  float back=ramp(.74f,-.54f,dot(norm(off),dir(huntYaw)));
  danger=w*back*ramp(30+10*w,8+4*w,len(off))*(1-dive);
 }
 predatorLift=mix(predatorLift,danger,dt*(danger>predatorLift?9:2.8f));
 float reach=reachCam();
 V p=ground(along(head,dir(huntYaw),-reach));
 float y=eye==2?max(head.y+1.45f*girth,p.y+.81f*girth):eye?p.y+1.36f+.42f*girth:mix(head.y,p.y,.34f)+2.8f+2.57f*girth;
 float minimum=p.y+(eye?.93f:1.42f);
 camY=max(minimum,mix(camY,y,min(1,dt*(eye?13:8.1f))));
 G=mix(G,head.y,dt*8.7f);
 float lift=0;
 for(int k=2;k<=6;k++){
  float top=spine(k,0).y-head.y;
  lift=max(lift,top-.88f*girth);
 }
 crest=mix(crest,lift,min(1,dt*(lift>crest?11:4)));
 float aim=.42f*leap+.56f*pulse-.26f*dive+.34f*sinGrow()-.118f*chew;
 camForce+=dt*((aim-camFloat)*102-12.8f*camForce);
 camFloat+=dt*camForce;
 camSlide=mix(camSlide,turn,dt*5.4f);
}
static void drawCatch(void){
 if(eye==1||dying>0)return;
 loop(i,COUNT(catch)){
  Catch c=catch[i];
  if(c.age>=c.span)continue;
  float f=c.age/c.span;
  Animal b=c.actor;
  float scale=factor(b.type),sz=scale*(1-.45f*b.fall)*sq(1-f*f);
  if(sz<.038f)continue;
  float a=ease(f);
  V towards=along(face.p,face.n,girth*(.24f-.49f*f));
  V p=between(lift(b.p,b.fall*scale),towards,a);
  p.y+=4*f*(1-f)*(.84f+girth*1.21f);
  Frame body=orient(p,b.a+1.56f*sq(f),sz);
  if(zdist(p)<2*sz)continue;
  tilt(&body,b.fall+f*1.63f,.83f*b.fall+f*2.53f);
  if(b.type<3)person(body,b.type,b.walk+f*4,1,b.phase);
  else{material=ALLOY;truck(body,b.type,b.walk+f);material=PLAIN;}
 }
}
static void compose(int cover){
 illumination(cover);
 if(!cover&&scene.type){sequenceFrame();return;}
 if(cover){
  camera(v(0,sand(3,-10.6f)+1.12f,-21),0,wide?min(1.043f*H,.72f*W):min(.69f*H,1.39f*W),H*(wide?.648f:.619f));
 }else{
  float room=eye==0?predatorLift:0;
  float reach=reachCam()+room*2.94f;
  float motion=reduced?0:1;
  float zoom=1+motion*(-.092f*leap-.056f*dive-.058f*chew-.07f*sinGrow()-.049f*momentum);
  if(eye==2)zoom=1.04f;
  V p=along(head,dir(huntYaw),-reach);
  p.y=camY+girth*((eye==2?1.12f:.46f)*leap-.14f*dive);
  if(eye==0){
   p.y+=room*2.48f+crest*.71f+motion*camFloat*(.84f+.55f*girth);
   p=along(p,side(dir(huntYaw)),motion*camSlide*.35f*girth);
  }
  p.y=max(p.y,sand(p.x,p.z)+.94f);
  if(eye==2)p=along(p,side(dir(huntYaw)),.62f*girth);
  float shakeX=shake*(sn(now*68)*.006f+.0035f*sn(now*113))*motion;
  float entering=motion*max(sq(1-sat(intro*1.23f)),sq(afterglow/.57f));
  if(eye==0){p.y+=entering*.89f;zoom-=entering*.17f;}
  float focal=min(H*(eye?.99f:.918f),W*(eye==2?1.31f:wide?.873f:.847f))*zoom;
  float hz=H*.44f;
  if(eye==2)hz=.335f*H;
  else if(!eye){
   float aim=H*((wide?.723f:.578f)+.038f*dive-.016f*leap);
   hz=bounded(aim-(p.y-G)*focal/reach,H*.127f,H*.56f);
   hz+=H*(.023f*momentum+.019f*camFloat)*motion;
  }
  hz+=H*motion*(.0029f*sn(distRun*.66f)+.013f*shake*sn(now*77));
  camera(p,(eye==2?angle(huntYaw+PI+.146f):eye?heading:huntYaw)+shakeX,focal,hz);
 }
 bow=head;direction=dir(heading);radius=cover?0:girth;
 dig=dive;churn=distRun/(girth+.6f);surge=burst;breakTime=1-burst;
 if(cover)formations(1,cam);landscape();horizon(cover);
 if(!cover){
  if(eye!=1&&!dying){
   // Independent shadows under the segments follow their different heights.
   loop(i,4){
    float u=i*1.364f;V pos=spine(u,0);
    float lift=(pos.y-sand(pos.x,pos.z))/girth;
    if(lift<-1.28f)continue;
    float yaw=trail(u*girth).yaw;
    float s=ramp(-1.28f,-.17f,lift);
    V base=ground(pos);
    shadow(base,girth*1.69f,girth*1.94f,yaw,.65f*s*ramp(1.8f,.05f,lift));
    float r=girth*(.92f+.53f*sat(lift));
    shadow(along(base,sun,-r),r*1.54f,girth*1.71f,yaw,.51f*s);
   }
  }
  stoneFields();cast();loop(i,COUNT(worms))rivalModel(i);
 }else{
  scatterStone(-3.04f,-15.35f,2370,.109f,24);
  scatterStone(2.94f,-14.73f,1347,.071f,16);
  V p=ground(spine(.65f,1));shadow(p,4.3f,4.81f,-.77f,.81f);
  shadow(ground(spine(2.16f,1)),4.28f,5.28f,-.84f,.72f);
  shadow(ground(along(spine(.1f,1),sun,-2.72f)),5.5f,4.71f,-.73f,.48f);
 }
 drawWorm(cover);if(!cover)drawCatch();dustDraw(cover);
}
typedef struct{
 U magic;
 float size,x,z,yaw,dist;
 int eaten[7],best,quiet,view,calm;
 U landSeed,grave[320],number;
 struct{float x,z,angle,size;} beasts[7];
 float time,sky;
} Save;
static Save gameSave;
static void remember(void){
 if(mode==COVER)return;
 if(dying>0||mode==LOST){gameSave.magic=0;return;}
 gameSave=(Save){0x53444e32u,mass,head.x,head.z,heading,distRun,{0},largest,mute,eye,reduced,world};
 loop(i,7){
  gameSave.eaten[i]=eaten[i];Rival*r=&worms[i];
  gameSave.beasts[i].x=r->p.x;gameSave.beasts[i].z=r->p.z;
  gameSave.beasts[i].angle=r->a;gameSave.beasts[i].size=r->swallowed?0:r->size;
 }
 gameSave.time=solarTime;gameSave.sky=skyTurn;
 gameSave.number=countTaken;loop(i,COUNT(taken))gameSave.grave[i]=taken[i];
}
void* storage(void){return &gameSave;}
int bytes(void){return sizeof(Save);}
static void resume(void){
 if(gameSave.magic!=0x53444e32u||!(gameSave.size>=18&&gameSave.size<=550)||!(absf(gameSave.x)<1e6f&&absf(gameSave.z)<1e6f&&absf(gameSave.yaw)<4))return;
 if(!(gameSave.dist>=1&&gameSave.dist<1e8f)||gameSave.best<0||gameSave.best>1000000)return;
 loop(i,7)if(gameSave.eaten[i]<0||gameSave.eaten[i]>10000000)return;
 saveSize=gameSave.size;mute=gameSave.quiet&1;eye=gameSave.view>=0&&gameSave.view<3?gameSave.view:0;reduced=gameSave.calm&1;
}
void restore(void){resume();}
static void begin(int fresh){
 if(fresh)world=hash(world+seed+725);
 else if(saveSize)world=gameSave.landSeed;
 now=0;resetGame();mode=PLAY;noHud=0;
 if(!fresh&&saveSize){
  mass=shownSize=gameSave.size;girth=mouthSize(min(mass,154))+max(0,mass-154)*.009f;
  head=land(gameSave.x,gameSave.z);heading=huntYaw=gameSave.yaw;
  level=stage(mass);eye=gameSave.view>=0&&gameSave.view<3?gameSave.view:0;largest=gameSave.best;loop(i,7)eaten[i]=gameSave.eaten[i];
  resetPath();distRun=gameSave.dist;loop(i,COUNT(path))path[i].along+=distRun;
  if(gameSave.time>=0&&gameSave.time<184&&absf(gameSave.sky)<4){solarTime=gameSave.time;skyTurn=gameSave.sky;}
  countTaken=gameSave.number;loop(i,COUNT(taken))taken[i]=gameSave.grave[i];
  loop(i,CAP)folk[i].active=0;
  stream(1);learned=1;
  loop(i,COUNT(worms)){
   float x=gameSave.beasts[i].x,z=gameSave.beasts[i].z,a=gameSave.beasts[i].angle,s=gameSave.beasts[i].size;
   if(absf(x)<1e6f&&absf(z)<1e6f&&absf(a)<4&&s>=10&&s<=650)placeRival(i,land(x,z),a,s);
   else scatterRival(i,0);
  }
 }
 predatorLift=camSlide=camFloat=camForce=0;
 crest=0;G=head.y;camY=G+(eye?1.36f+.42f*girth:3.15f+2.41f*girth);
 saveSize=0;accum=0;note(0,.56f);remember();
}
void boot(int mobile,int calm){
 waves();erosion();typeTime=0;typeMode=-1;printFace();solarTime=skyTurn=0;mode=COVER;saveSize=0;world=313;now=0;clearParticles();touch=mobile;reduced=calm;
 camera(v(0,sand(3,-10.6f)+1.12f,-21),0,wide?min(1.043f*H,.72f*W):min(.69f*H,1.39f*W),H*(wide?.648f:.619f));
 loop(i,93)dustStep(step,1);
}
void pauseGame(void){
 if(mode==PLAY)mode=PAUSE;
 keys=pressed=held=0;padX=padY=finger=grip=0;remember();
}
static void view(int number){
 eye=number;camY=G+(eye==2?1.45f*girth:eye?1.36f+.42f*girth:3.15f+2.41f*girth);
}
static void toggleView(void){view(eye==0?1:0);}
void key(int k,int down){
 if(!down){keys&=~k;return;}
 if(mode==LOST){if(k==16||k==512)begin(1);return;}
 if(mode==COVER){if(k==32){mute=!mute;return;}begin(0);if(k>=16)return;}
 if(k==2048){nextSky(eye==2?angle(huntYaw+PI+.146f):eye?heading:huntYaw);remember();return;}
 if(k==32)mute=!mute;
 if(k==64)toggleView();
 if(k==1024)view(eye==2?0:2);
 if(k==128){
  if(mode==PLAY)pauseGame();
  else if(mode==PAUSE)mode=PLAY;else mode=PAUSE;
  return;
 }
 if(k==256)noHud=!noHud;
 if(k==512){if(mode==CONFIRM)begin(1);else{pauseGame();mode=CONFIRM;}return;}
 if(mode==PAUSE&&k==16){mode=PLAY;return;}
 if(mode==CONFIRM&&k==16){begin(1);return;}
 if(mode==PLAY&&k<32)keys|=k;
}
void controlMode(int mobile){
 if(touch==mobile)return;
 touch=mobile;
 pressed=held=0;finger=grip=padX=padY=0;
}
void contact(int type,float x,float y){
 if(type==1){
  if(mode==LOST){if(y>H*.52f)begin(1);return;}
  if(mode==COVER){begin(0);}
  else if(mode>=PAUSE){
   int a=tapZone(x,y);
   if(mode==CONFIRM){if(a==1)begin(1);else mode=PAUSE;return;}
   if(a==1)mode=PLAY;
   if(a==3)mute=!mute;
   if(a==4)view((eye+1)%3);
   if(a==5)reduced=!reduced;
   if(a==6)mode=CONFIRM;
   if(a==7)nextSky(eye==2?angle(huntYaw+PI+.146f):eye?heading:huntYaw);
   remember();return;
  }else if(x>W-max(98*unit,57)&&y<max(105*unit,54)){pauseGame();return;}
  lastX=stickX=x;lastY=stickY=y;pressed=1;
 }
 if(type==3){finger=grip=padX=padY=0;held=pressed=0;}
 if(mode!=PLAY||!pressed)return;
 if(touch){
  float r=padRadius(),dx=(x-stickX)/r,dy=(y-stickY)/r;
  // Let each axis follow long drags independently. A long dive should
  // leave the same amount of lateral steering as a shallow one.
  dx=bounded(dx,-1.10f,1.10f);
  dy=bounded(dy,-1.18f,1.18f);
  stickX=x-dx*r;stickY=y-dy*r;
  float across=absf(dx);
  // Ignore a little side drift when the thumb is pulling straight down.
  float dead=.085f+.058f*ramp(.28f,.94f,absf(dy));
  float amount=sat((across-dead)/(.845f-dead));
  float steer=dx>0?amount:-amount;
  finger=steer*(.53f+.47f*amount);
  grip=sat((-dy-.16f)*1.48f);
  // Prefer turning on shallow diagonals. Keep a deliberate dive engaged
  // while correcting the heading, until the thumb returns or lifts.
  held=dy>(held?.27f:max(.525f,.61f*across));
  float pull=dy/.87f,bounds=max(1,root(steer*steer+pull*pull));
  padX=steer/bounds;padY=pull/bounds;
  return;
 }
 float m=min(W,H);
 float xx=(x-lastX)/m,yy=(lastY-y)/m;
 finger=bounded((xx-bounded(xx,-.018f,.018f))*5.7f,-1,1);
 grip=sat((yy-.03f)*4.2f);
 held=yy<-(held?.085f:.139f);
 lastX=x-bounded(xx,-.21f,.21f)*m;
}
void advance(float dt){
 if(mode<PAUSE){
  accum+=min(.16f,max(0,dt));
  while(accum>=step-.0000002f){
   if(mode==PLAY){simulate(step);steerCam(step);}
   else if(mode==COVER)now+=step;
   dustStep(step,mode==COVER);accum=max(0,accum-step);
  }
  remember();
 }
 penFrame(dt);
 compose(mode==COVER);
 if(mode==PLAY&&intro<.26f&&!reduced)wash(0x130c16,ramp(.26f,0,intro));
 hud();violetText();
}
U* pixels(void){
#ifdef __wasm__
 loop(i,W*H){
  U c=page[i];page[i]=(c&0xff00ff00)|((c>>16)&255)|((c&255)<<16);
 }
#endif
 return page;
}
float status(int i){
 float stats[]={mode,mass,heading,total(),distRun,dive,leap,eye,mute,reduced,level,eaten[3],eaten[4],eaten[5],target,head.x,head.z,speed,chain,now,threat,quarry,eaten[RIVAL],dying,banner,solarTime,phaseOfDay,scene.type,scene.phase,touch,finger,grip,held};
 return (U)i<COUNT(stats)?stats[i]:0;
}
