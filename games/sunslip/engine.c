// SUNSLIP. World distances in metres, +Z down course, +Y up.
#include "maths.h"
#ifdef PHONE
enum {MAXW=360,MAXH=764};
#else
enum {MAXW=1780,MAXH=1300};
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
void size(int w,int h){
 W=bounded(w,160,MAXW);H=bounded(h,160,MAXH);cx=W*.5f;cy=H*.5f;
 wide=W>=H*1.08f;unit=min(W/360.f,H/(wide?384.f:554.f));
}
enum {TITLE,COUNTDOWN,RUN,COAST,RESULT,PAUSED};
enum {LEFT=1,RIGHT=2,POWER=4,BRAKE=8,ESC=16,ENTER=32,SOUND=64};
enum {N=5,NG=24,TRACE=100};
#define LENGTH 9180.f
#define STEP (1.f/120)
typedef struct {V p;float yaw,pitch,bank;} Crumb;
typedef struct{
 V p;float vx,vy,speed,yaw,bank,pitch,dodge,charge,thrust,bump,boost,slow,energy;
 float steer,suspension,wind,pace,last,done;int next,passes,combo,trail;
 Crumb trace[TRACE];
} Racer;
static Racer team[N];
#define ship (team[0])
static struct{U tag;float record;int sound;} file;
static int mode,prior,keys,mute,frameNo,pointer,place,high,mark,eventId,pressed,hot,practice;
static float stick,pull,downX,downY,dragX,dragY,stageTime,raceTime,elapsed,freeze,shake,kick,jet,tally,checkT,hitT,slip,split,white;
static float velCam,panCam,bankCam,trackY,camSlope;
static V cam,look,axis;
static float focus,hz,twist,yawCam;
static const U pen=0x1c1b29;
static float swell(float z){
 return 4.3f*sn(z*.0071f)+1.8f*sn(z*.0147f+1)+6*sn(z*.0023f-2)+1.2f*sn(z*.0191f-1.7f);
}
static float lineX(float z){
 return (65*sn(z*.00525f-.8f)+37*sn(z*.0087f+.7f)+18*sn(z*.0129f+2))*ramp(120,820,z);
}
static float fold(float z){return ramp(2550,3320,z)*ramp(6350,5340,z)+ramp(8210,9120,z);}
static float flare(float z){return ramp(5960,6940,z)*ramp(9100,8320,z);}
static float terrain(float x,float z){
 float a=absf(x),b=fold(z);
 float flats=swell(z)+1.73f*sn(x*.019f+z*.008f)+.68f*sn(x*.037f-z*.009f)+.33f*sn(x*.062f+z*.021f);
 float r=ramp(84,480,a);
 float far=ramp(270,1280,a);
 float lo=noise(x*.0042f,z*.0032f),hi=noise(x*.013f-1.3f,z*.0091f);
 float ridge=.5f+.5f*lo;
 float hills=r*(11+35*ridge+8*hi+10*sn(z*.013f+x*.004f)) +far*(72+90*lo+9*hi);
 float mountains=b*r*(13+89*ridge+22*hi+8*noise(x*.022f,z*.012f));
 return flats+hills+mountains+mix(1,8,r)*hi+9*lo*ramp(41,230,a);
}
static V ground(float x,float z){return v(x,terrain(x,z),z);}
static float gateZ(int i){return i==NG-1?LENGTH:280+386*i+36*sn(i*1.9f);}
static float gateX(int i){return lineX(gateZ(i))+((i==0||i==NG-1)?0:sn(i*4.92f)*9);}
static float span(int i){return i==NG-1?63:(i<3?38:30+4*cs(i*2.17f));}
static void cue(int id);
#include "race.h"
#include "raster.h"
#include "planet.h"
#include "hangar.h"
#include "vapor.h"
#include "type.h"
#include "pilot.h"
#include "sound.h"
