static float bankedTime;
static int wasKey,jolt;
static void render(void){
 camera();sky();clouds();land();rubble();stones();course();racers();dial();
}
void boot(int touch,int reduce){
 mobile=touch;calm=reduce;waves();alphabet();grid(1);mode=TITLE;file.tag=0x53554e32;
}
void studioMode(int value){studio=value;}
void control(int value){mobile=value;}
void hover(int i,int held){hot=i;pressed=held?i:0;}
void pauseGame(void){
 if(mode==COUNTDOWN||mode==RUN){prior=mode;mode=PAUSED;}
 keys=stick=pull=pointer=dragX=dragY=pressed=hot=bankedTime=0;
}
static void playAgain(void){startRace();bankedTime=0;}
void trigger(int id){
 if(!region(id).w)return;
 pressed=hot=0;
 switch(id){
  case START:case RETRY:case REPLAY:playAgain();return;
  case HALT:pauseGame();return;
  case CONTINUE:mode=prior;bankedTime=0;cue(READY);return;
  case MUTE:mute=!mute;file.sound=mute;if(!mute)cue(READY);return;
  case MENU:grid(1);mode=TITLE;return;
  case HOME:pauseGame();return;
 }
}
void key(int k,int down){
 if(!down){keys&=~k;return;}
 if(k==SOUND){file.sound=mute=!mute;if(!mute)cue(READY);return;}
 if(k==ESC){if(mode==PAUSED)trigger(CONTINUE);else if(mode==RESULT)trigger(MENU);else pauseGame();return;}
 if(k==ENTER||k==POWER){
  if(mode==PAUSED){trigger(CONTINUE);return;}
  if(mode==TITLE||mode==RESULT){playAgain();return;}
 }
 if(mode==RUN||mode==COUNTDOWN)keys|=k;
}
int pick(float x,float y){
 for(int i=1;i<=REPLAY;i++){
  Rect b=region(i);
  if(b.w&&absf(x-b.x)<=b.w*.5f&&absf(y-b.y)<=b.h*.5f)return i;
 }
 return NONE;
}
void contact(int kind,float x,float y){
 if(kind==1){
  int id=pick(x,y);
  if(id&&id!=START){trigger(id);return;}
  if(mode==TITLE)playAgain();
  if(mode!=COUNTDOWN&&mode!=RUN)return;
  pointer=1;downX=x;downY=y;dragX=dragY=pull=stick=0;
 }
 if(!pointer)return;
 if(kind>=3){pointer=0;dragX=dragY=stick=pull=0;return;}
 float span0=min(W,H)*(mobile?.163f:.194f);
 float dx=(x-downX)/span0,dy=(downY-y)/span0;
 downX=x-bounded(dx,-1.18f,1.18f)*span0;
 downY=y+bounded(dy,-1.53f,1.39f)*span0;
 float dead=.055f;
 dragX=bounded(dx,-1,1);dragY=bounded(dy,-1,1);
 float m=sat((absf(dx)-dead)/(1-dead));
 stick=(dx<0?-1:1)*m*(.72f+.28f*m);
 pull=dy>(pull>.30f?.294f:.625f)?1:dy<-.5f?-1:0;
}
void advance(float dt){
 dt=bounded(dt,0,.14f);
 if(mode!=PAUSED&&mode!=RESULT){
  bankedTime+=dt;
  while(bankedTime>=STEP-.0000001f){
   clockT+=STEP;run(STEP);bankedTime=max(0,bankedTime-STEP);
   if(mode==RESULT){bankedTime=0;break;}
  }
 }
 render();frameNo++;
}
U *pixels(void){
#ifdef __wasm__
 loop(i,W*H){U b=page[i];page[i]=(b&0xff00ff00)|((b>>16)&255)|((b&255)<<16);}
#endif
 return page;
}
void *storage(void){return &file;}
int bytes(void){return sizeof(file);}
void restore(void){
 if(file.tag==0x53554e31){file.tag=0x53554e32;file.record=0;}
 if(file.tag!=0x53554e32||!(file.record>=0&&file.record<=1e8f)||file.sound<0||file.sound>1){
  file.tag=0x53554e32;file.record=0;file.sound=0;
 }
 mute=file.sound;
}
float status(int i){
 float a[]={mode,mute,ship.p.x,ship.p.z,ship.speed,peak,raceTime,ship.broken,ship.steer,ship.thrust,ship.passes,smashes,file.record,eventId,jolt,ship.done,stick,pull,slip,elapsed,ship.bank,ship.bump,ship.scrape,stageTime,keys,place};
 return (U)i<COUNT(a)?a[i]:0;
}
