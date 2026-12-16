// SUNSLIP. World distances in metres, +Z down course, +Y up.
#include "maths.h"
#ifdef PHONE
enum {MAXW=360,MAXH=764};
#else
enum {MAXW=1200,MAXH=2160};
#endif
static int W=360,H=764,wide,mobile,calm,studio;
static float cx,cy,unit,clockT;
static U page[MAXW*MAXH];
static float depth[MAXW*MAXH];
static int ri(float f){return fl(f+.5f);}
static float signedRand(U n){return 2*rand01(n)-1;}
static float inert(float k,float dt){return 1-1/(1+k*dt*(1+k*dt*.54f));}
static float noise(float x,float z){
 int i=fl(x),j=fl(z);U a=i*7919u+j*21587u;
 float u=ease(x-i),t=ease(z-j);
 return mix(mix(signedRand(a),signedRand(a+7919),u),mix(signedRand(a+21587),signedRand(a+29506),u),t);
}
static float downX,downY;
void size(int w,int h){
 int prevW=W,prevH=H;
 W=bounded(w,160,MAXW);H=bounded(h,160,MAXH);cx=W*.5f;cy=H*.5f;
 downX*=W/(float)prevW;downY*=H/(float)prevH;
 wide=0;unit=min(W/360.f,H/560.f);
}
enum {TITLE,COUNTDOWN,RUN,COAST,RESULT,PAUSED};
enum {LEFT=1,RIGHT=2,POWER=4,BRAKE=8,ESC=16,ENTER=32,SOUND=64};
enum {N=5,TRACE=100};
#define STEP (1.f/120)
typedef struct {V p;float yaw,pitch,bank;} Crumb;
typedef struct{
 V p;float vx,vy,speed,yaw,bank,pitch,dodge,charge,thrust,bump,boost,slow,energy;
 float steer,pace,done,respawn,shock,smoke;
 int passes,trail,broken,dead,scrape,closest;
 Crumb trace[TRACE];
} Racer;
static Racer team[N];
#define ship (team[0])
static struct{U tag;float record;int sound;} file;
static int mode,prior,keys,mute,frameNo,pointer,high,eventId,pressed,hot,peak,smashes;
static float stick,pull,dragX,dragY,stageTime,raceTime,elapsed,shake,kick,jet,checkT,hitT,slip,white;
static float velCam,panCam,bankCam,trackY,camSlope;
static V cam,look,axis;
static float focus,hz,twist,yawCam;
static const U pen=0x241b29;
// Curved, continuous rock shelves. Both rendered faces and physics
// sample these banks in world metres. No invisible correction to steering.
static float channel(float z){
 float intro=ramp(920,1870,z);
 return intro*(57*sn(.00184f*z-.96f)+41*sn(.00325f*z-1.79f)
          +10*sn(.0068f*z+.14f)+21*sn(.00121f*z+1));
}
static float narrows(float z){
 float a=.57f+.42f*sn(.00162f*z-2.05f)+.24f*sn(.00325f*z-1.6f);
 return ramp(.27f,.88f,a);
}
static float margin(float z){
 if(z<0)return 109;
 float k=narrows(z),t=ramp(2500,18200,z);
 return mix(103+17*sn(z*.0054f),44+7*sn(z*.0078f)-10*t,k);
}
static float wall(float z,int sign){
 return channel(z)+sign*(margin(z)+4*sn(.015f*z+sign*2)+1.7f*sn(.027f*z+sign));
}
static float terrain(float x,float z){
 return 3.0f*sn(z*.0064f)+2.61f*sn(.0106f*z+1)+1.7f*sn(.014f*z+.0053f*x)
      +.55f*sn(.034f*x+.023f*z)+.34f*noise(x*.049f,z*.042f)+.14f*noise(x*.12f,z*.071f);
}
static V ground(float x,float z){return v(x,terrain(x,z),z);}
typedef struct {float x,z,r,h,tilt;int id,fragile;} Spire;
static int smashed[128];
static int shattered(int id){return smashed[(U)id%COUNT(smashed)]==id;}
static Spire spike(int i){
 U w=hash((U)i+381);int b=i%3;
 int n=i/3;
 float z=516+n*187+(b==0?0:b==1?83:123)+signedRand(w+1)*32;
 float gap=margin(z),t=ramp(1750,14000,z);
 int edge=b==1;
 float side0=rand01(w+5)<.5f?-1:1;
 float x=(edge?side0*(.62f+rand01(w+7)*.31f):signedRand(w+11)*.65f)*gap;
 float r=edge?4+rand01(w+2)*8:4.4f+rand01(w+3)*4+1.4f*t;
 float h=(edge?52:32)+rand01(w+37)*50;
 int weak=b==2;
 if(weak){r=2.6f+rand01(w+76)*1.82f;h=r*(.95f+1.91f*rand01(w+22));}
 if(i==0){x=25;r=8;}
 if(i==2)x=-2;
 if(i==3){x=-22;r=9;}
 if(i==6){x=17;r=6;}
 if(i==9){x=-17;r=8;}
 if(i==12){x=24;r=6;}
 if(i==15){x=-18;r=7;}
 return (Spire){channel(z)+x,z,r,h,(edge?-side0:(signedRand(w)>0?1:-1))*(.12f+.25f*rand01(w+17)),i,weak};
}
static void cue(int id);
#include "race.h"
#include "raster.h"
#include "planet.h"
#include "hangar.h"
#include "vapor.h"
#include "type.h"
#include "pilot.h"
#include "sound.h"
