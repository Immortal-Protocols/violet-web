#include <stdio.h>
#include "engine.c"
// Feed a smooth steering signal to the normal 120 Hz simulation.
int main(void){
 size(960,540);boot(0,0);int ending=0,done=0;
 FILE *f=fopen("flight.pcm","wb");
 for(int frame=0;frame<6300&&!done;frame++){
  if(frame==105)key(ENTER,1);
  if(mode==RUN){
   float z=gateZ(ship.next)-ship.p.z,goal=gateX(ship.next);
   if(z<60&&ship.next<NG-1)goal=mix(goal,gateX(ship.next+1),ramp(60,3,z)*.69f);
   goal+=7*sn(raceTime*1.34f)*ramp(16,220,z);
   float d=bounded((goal-ship.p.x-ship.vx*.286f)*.042f,-1,1);
   stick=mix(stick,d,.155f);
   keys=(raceTime>.92f&&absf(stick)<.90f)?POWER:0;
  }
  if(mode==RESULT&&++ending>=114)done=1;
  advance(1.f/60);
  fwrite(page,4,W*H,stdout);
  int16_t *m=audio(800,48000),*st=pan(),out[1600];
  loop(i,800){out[i*2]=m[i]-st[i];out[i*2+1]=m[i]+st[i];}
  fwrite(out,2,1600,f);
  if(!(frame%300))fprintf(stderr,"%d | %.2f m, %d, %d / %d gates\n",frame,ship.p.z,place,ship.passes,ship.next);
 }
 fprintf(stderr,"finish %d, %.2fs, %d gates.\n",place,ship.done,ship.passes);
 fclose(f);
}
