enum {STARTBELL=1,GO,GOOD,MISS,CRASH,BOOST,PASS,VICTORY,DRAG,READY};
static float aiTarget(int j,float z){
 int i=team[j].next;
 float c= i<NG?mix(gateX(max(0,i-1)),gateX(i),ease((z-gateZ(i-1))/(gateZ(i)-gateZ(i-1)))):0;
 return mix(c,lineX(z),.26f)+sn(j*9+z*.006f)*5+((j%2?1:-1)*(j<=2?7:17));
}
static void saveTrace(Racer*r){
 r->trail=(r->trail+1)%TRACE;
 r->trace[r->trail]=(Crumb){r->p,r->yaw,r->pitch,r->bank};
}
static Crumb behind(Racer*r,int steps){return r->trace[(r->trail+TRACE-steps)%TRACE];}
static void grid(int menu){
 stageTime=raceTime=elapsed=shake=kick=jet=tally=checkT=hitT=slip=white=split=freeze=0;
 stick=pull=pointer=keys=dragX=dragY=high=pressed=mark=hot=0;place=5;
 panCam=bankCam=velCam=0;seed=311;
 loop(j,N){
  Racer*r=&team[j];*r=(Racer){0};
  float z=menu?30:((j+1)/2)*15;
  float x=!j?0:(j%2?1:-1)*(j<3?9:15);
  if(menu&&j>0){x=j*9;z=45+j*10;}
  if(menu)z-=4700;
  r->p=along(ground(x,z),up,2.45f);
  r->energy=.63f;r->pace=146-6.3f*j;r->speed=menu?108:37;
  loop(i,TRACE){saveTrace(r);Crumb*c=&r->trace[r->trail];c->p.z-=(TRACE-1-i)*r->speed*STEP;c->p.y=terrain(c->p.x,c->p.z)+2.45f;}
 }
 trackY=ship.p.y;camSlope=0;
}
static void startRace(void){
 grid(0);mode=COUNTDOWN;stageTime=0;cue(STARTBELL);
}
static void action(int id);
static void bump(Racer*r,int j,float power,int s){
 r->bump=.66f;r->speed*=1-power;r->vx+=s*24;r->slow=.38f;
 if(!j){shake=.9f;kick=-.34f;hitT=1;cue(CRASH);}
}
static void gatePass(Racer*r,int j){
 int i=r->next;
 if(i>=NG||r->p.z<gateZ(i))return;
 r->next++;
 if(i==NG-1){
  r->done=raceTime-(r->p.z-LENGTH)/max(r->speed,1);
  if(!j){
   high=!file.record||r->done<file.record;
   if(high)file.record=r->done;
   mode=COAST;stageTime=0;white=.7f;cue(VICTORY);
  }
  return;
 }
 float x=r->p.x-gateX(i),d=absf(x),gap=span(i);
 if(absf(d-gap)<3.4f){bump(r,j,.42f,(x>0?1:-1)*(d>gap?1:-1));r->combo=0;}
 else if(d<gap){
  r->combo++;r->passes++;
  if(!j){
   int bull=d<gap*.32f;
   r->energy=sat(r->energy+(bull?.32f:.225f));
   r->charge=bull?1.08f:.62f;r->speed+=bull?11:7;
   mark=bull?2:1;checkT=.87f;kick=.87f;cue(GOOD);
  }
 }else{
  r->combo=0;
  if(!j){mark=-1;checkT=.64f;r->speed*=.956f;cue(MISS);}
 }
}
static void stepRacer(int j,float dt){
 Racer*r=&team[j];V p=r->p;
 int ai=j>0,rolling=mode==COUNTDOWN,menu=mode==TITLE,after=mode==COAST;
 float t=stageTime;
 float steering=bounded(((keys&RIGHT)!=0)-((keys&LEFT)!=0)+stick,-1,1);
 float boost=0,brake=0;
 if(menu)steering=0;
 else if(after)steering=0;
 else if(rolling){
  r->speed=mix(36,86,ramp(0,2.74f,t));steering=0;
 }else if(ai){
  float ahead=p.z+66;
  float to=aiTarget(j,ahead)-p.x;
  steering=bounded(to*.020f-.0019f*r->vx,-1,1);
  boost=ramp(.64f,.92f,sn(t*1.15f+j*2.38f));
  if(r->done)steering=0;
 }else{
  brake=keys&BRAKE||pull<-.48f;
  int request=(keys&POWER)||pull>.30f;
  if(!request||r->energy>.15f)r->last=0;
  if(request&&!brake&&r->energy>0&&!r->last){
   boost=1;
   if(r->boost<.1f&&r->thrust<.18f){kick=1;cue(BOOST);}
   r->energy=max(0,r->energy-dt*.268f);
   if(!r->energy)r->last=1;
  }else r->energy=sat(r->energy+dt*(.023f+.17f*slip));
 }
 if(!rolling&&!menu&&!after){
  float off=absf(p.x-lineX(p.z));
  float edge=ramp(74,132,off);
  steering=mix(steering,p.x<lineX(p.z)?1:-1,edge*.88f);
  float diff=ship.p.z-p.z;
  float bunch=ramp(8550,6380,p.z);
  float correction=bounded(diff*.27f,-24,28)*bunch;
  if(ai){
   // Rivals spend their biggest burst in the pack. The final stretch
   // is decided entirely by each pilot's own pace and gate rewards.
   correction+=bunch*ramp(150,10,absf(diff))*bounded((ship.speed-139)*.67f,-14,21);
   correction+=bunch*(6*sn(t*.53f+j*1.71f)+ramp(9,0,t)*11+6.8f);
  }
  float top=ai?r->pace+correction+sn(j*.77f+t*.62f)*6+boost*14:
   121+boost*53+12*slip+min(r->charge*24,20)-brake*42;
  top-=23*edge+7*absf(r->steer);
  r->speed=mix(r->speed,top,inert(r->slow>0?.55f:boost?2.9f:1.28f,dt));
 }
 if(after)r->speed=mix(r->speed,74,inert(1.24f,dt));
 r->boost=boost;r->thrust=mix(r->thrust,boost,inert(boost?14:5,dt));
 r->charge=max(0,r->charge-dt);r->bump=max(0,r->bump-dt);r->slow=max(0,r->slow-dt);
 r->steer=mix(r->steer,steering,inert(mobile&&!ai?13:10,dt));
 float wish=r->steer*(brake?64:82+8*r->thrust);
 r->vx=mix(r->vx,wish,inert(4.6f,dt));
 r->yaw=mix(r->yaw,.62f*arc(r->vx,r->speed)+.19f*r->steer,inert(11,dt));
 float turn=-r->steer*.79f+.19f*r->vx/80;
 if(menu){r->vx=6*sn(t*.82f);r->yaw=.065f*sn(t*.82f);turn=.18f*sn(t*.91f+.7f);}
 r->dodge+=((turn-r->bank)*97-15*r->dodge)*dt;
 r->bank+=r->dodge*dt;
 p.x+=r->vx*dt;p.z+=r->speed*dt;
 float groundY=terrain(p.x,p.z);
 float slope=(terrain(p.x+sn(r->yaw)*8,p.z+7)-groundY)/7;
 float want=groundY+1.85f+.12f*sn(t*3.7f+j)+.26f*r->thrust+.42f*absf(r->bank)+.62f*r->bump;
 r->vy+=(111*(want-p.y)+18*(r->speed*slope-r->vy))*dt;
 p.y=max(groundY+1.45f,p.y+r->vy*dt);
 r->pitch=mix(r->pitch,bounded(.017f+slope*.69f+.003f*r->vy+.027f*r->thrust,-.23f,.26f),inert(9,dt));
 r->p=p;
 if(mode==RUN)gatePass(r,j);
 saveTrace(r);
}
static void run(float dt){
 elapsed+=dt;
 if(mode==COAST)dt*=mix(.32f,.72f,ramp(.24f,1.75f,stageTime));
 float before=stageTime;
 stageTime+=dt;
 if(mode==COUNTDOWN){
  if((int)(stageTime/.84f)!=(int)(before/.84f)&&stageTime<2.51f)cue(STARTBELL);
  if(stageTime>=2.52f){mode=RUN;cue(GO);kick=1;jet=1;stageTime=0;ship.speed=112;}
 }
 if(mode==RUN)raceTime+=dt;
 if(mode==COAST&&stageTime>=2.32f){mode=RESULT;stageTime=0;return;}
 loop(i,N)stepRacer(i,dt);
 float draft=0;int rank=1;
 for(int j=1;j<N;j++){
  Racer*r=&team[j];V d=sub(r->p,ship.p);
  if((ship.done&&r->done&&r->done<ship.done)||(!ship.done&&d.z>0))rank++;
  if(mode!=RUN)continue;
  draft=max(draft,ramp(13,3,absf(d.x))*ramp(85,30,d.z)*ramp(1,7,d.z));
  if(absf(d.z)<4&&absf(d.x)<3.5f&&absf(d.y)<2&&ship.bump<=0){
   int side=d.x>0?-1:1;
   ship.vx+=side*23;r->vx-=side*20;ship.bump=.45f;shake=.5f;hitT=.56f;cue(CRASH);
  }
 }
 if(mode==RUN&&rank<place){tally=.69f;cue(PASS);}
 if(mode!=TITLE)place=rank;
 slip=mix(slip,draft,inert(5,dt));
 checkT=max(0,checkT-dt);hitT=max(0,hitT-dt);tally=max(0,tally-dt);
 jet=max(0,jet-dt);white=max(0,white-2*dt);shake*=1-5*dt;kick*=1-4.9f*dt;
 float follow=mobile?6.4f:5.7f;
 panCam=mix(panCam,ship.yaw,inert(follow,dt));
 velCam=mix(velCam,ship.vx/82,inert(5,dt));
 bankCam=mix(bankCam,ship.bank,inert(5.6f,dt));
 float followY=terrain(ship.p.x,ship.p.z)+1.94f;
 trackY=mix(trackY,followY,inert(11,dt));
 camSlope=mix(camSlope,(terrain(ship.p.x+ship.vx*.27f,ship.p.z+36)-followY+1.94f)/36,inert(5,dt));
}
