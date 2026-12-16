#define TEST_PHONE
#include "phone.c"
#include <stdio.h>
#include <assert.h>
static void touchSample(int t,int x,int y){
 event((Event){0,t,0,x,y,0});
}
static void ticks(int ticks){
 loop(i,ticks){
  loop(j,2){simulate(step);steerCam(step);dustStep(step,0);}
  releaseDrag(step*2);
 }
}
int main(void){
 size(LW,LH);boot(1,0);
 static U fb[SW*SH+1];
 advance(.016f);present(fb,SW);
 assert(fb[SAFE*SW-1]==0&&fb[SH*SW]==0);
 loop(i,LH)loop(j,LW){
  assert(fb[(SAFE+2*i)*SW+2*j]==page[i*LW+j]);
  assert(fb[(SAFE+2*i+1)*SW+2*j+1]==page[i*LW+j]);
 }
 touchSample(1,350,800);touchSample(3,350,800);ticks(61);
 assert(mode==PLAY&&dive==0);
 loop(i,6){
  touchSample(1,340+i,810+i*63);
  loop(j,4){touchSample(2,340+i,810+i*63+j*15);ticks(3);}
  touchSample(3,340+i,810+i*63+45);ticks(2);
 }
 assert(charge>.78f&&dive>.91f);
 printf("Joined six drag sections into one dive with %.2f charge.\n",charge);
 ticks(33);assert(leap>.79f&&dive<.07f);
 ticks(60);touchSample(1,348,1107);touchSample(2,510,1108);ticks(33);
 assert(heading>.42f);
 touchSample(3,510,1108);ticks(12);assert(!pressed&&finger==0);
 touchSample(1,660,112);assert(mode==PAUSE);
 touchSample(1,200,1456);assert(phaseOfDay==1);touchSample(1,360,287);assert(mode==PLAY);
 puts("Release, breach, steering and native pause passed.");
}
