#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include "engine.c"
static void simulate(int kind,int renderTest){
 size(360,800);boot(1,0);startRace();
 int ranks[6]={0},lead=0,bumps=0,wrong=0;
 float st=0,best=0,steer=0,goal=0;
 for(int i=0;i<18500;i++){
  if(mode==RUN&&i%12==0){
   st=ship.steer;
   float z=gateZ(ship.next)-ship.p.z;
   goal=gateX(ship.next);
   if(z<51&&ship.next<NG-1)goal=mix(goal,gateX(ship.next+1),ramp(51,3,z)*.73f);
   float dir0=bounded((goal-ship.p.x-ship.vx*.268f)*.044f,-1,1);
   if(kind==1||kind==2){stick=0;keys=(dir0>.17f?RIGHT:dir0<-.17f?LEFT:0)|(kind==2?POWER:0);}
   if(kind==3||kind==4){stick=dir0;keys=(kind==3||absf(dir0)<.87f)?POWER:0;}
   if(kind==5){stick=sn(elapsed*.7f);keys=POWER;}
   if(kind==6){stick=0;keys=POWER;}
  }
  clockT+=STEP;run(STEP);
  assert(isfinite(ship.speed)&&isfinite(ship.p.y)&&isfinite(ship.p.z)&&isfinite(ship.p.x));
  if(renderTest&&i%59==0){
   int a=i/59;
   size(a%2?360:672,a%2?764:372);render();
   int empty=0;U q=page[0];
   loop(x,W*H){if(page[x]==q)empty++;}
   if(empty>.68f*W*H){wrong++;printf("single colour at %d %.3f\n",i,worldZ);}
   audio(4096,48000);
  }
  if(mode==RUN){
   ranks[place]++;if(place==1)lead++;if(hitT>.999f)bumps++;
  }
  if(mode==RESULT)break;
 }
 printf("Pilot %d: %d, %.2fs. gates %d, bumps %d, seconds leading %d, second %d, closest AI %.1fm. invalid %d\n",kind,place,ship.done,ship.passes,bumps,lead/120,ranks[2]/120,team[1].p.z-ship.p.z,wrong);
 assert(mode==RESULT&&ship.done>40&&ship.done<120);
}
int main(int argc,char**args){loop(k,7)simulate(k,argc>1&&(k==2||k==5));}
