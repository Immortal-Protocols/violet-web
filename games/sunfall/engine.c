/* Night Shift / Sunfall | Perspective ink renderer & simulation. metres, seconds, Y up. */
#include <stdint.h>
#include <stddef.h>
#ifdef __wasm__
void* memset(void *p,int b,size_t n){ unsigned char *s=p; for(;n;n--)*s++=b;return p;}
void* memcpy(void *p,const void*q,size_t n){unsigned char*s=p; const unsigned char*t=q; for(;n;n--)*s++=*t++;return p;}
#else
#include <string.h>
#endif
typedef uint32_t U;
typedef struct {float x,z;} V;
typedef struct {float x,y,z;} Vec;
#define P(a,b) ((V){(a),(b)})
#define Q(a,b,c) ((Vec){(a),(b),(c)})
#define PI 3.14159265f
#define TAU 6.2831853f
#define SQ .70710678f
#define EL .60f
#define EV .80f
#define absf __builtin_fabsf
#define root __builtin_sqrtf
static inline float min(float a,float b){return a<b?a:b;}
static inline float max(float a,float b){return a>b?a:b;}
static inline float clamp(float a,float b,float c){return min(max(a,b),c);}
static inline float sat(float a){return clamp(a,0,1);}
static inline float sm(float a){a=sat(a);return a*a*(3-2*a);}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline float wrap(float a){a-=TAU*(int)(a/TAU);return a>PI?a-TAU:a<-PI?a+TAU:a;}
static inline float sn(float a){a=wrap(a);float b=1.27323954f*a-.405284735f*a*absf(a);return b*(.775f+.225f*absf(b));}
static inline float cs(float a){return sn(a+PI*.5f);}
static inline float sq(float x){return x*x;}
static inline float dot(V a,V b){return a.x*b.x+a.z*b.z;}
static inline V add(V a,V b){return P(a.x+b.x,a.z+b.z);}
static inline V sub(V a,V b){return P(a.x-b.x,a.z-b.z);}
static inline V mul(V a,float s){return P(a.x*s,a.z*s);}
static inline V perp(V a){return P(-a.z,a.x);}
static inline float len(V a){return root(dot(a,a));}
static inline V unit(V a){return mul(a,1/max(.00001f,len(a)));}
static inline float dist(V a,V b){return len(sub(a,b));}
static inline V dir(float a){return P(cs(a),sn(a));}
static float angle(V v){float x=absf(v.x),z=absf(v.z),r=min(x,z)/max(.0001f,max(x,z)),a=r*(.785398f+.273f*(1-r));if(z>x)a=PI/2-a;if(v.x<0)a=PI-a;return v.z<0?-a:a;}
static U rng=3;
static inline U hash(U h){h=(h^(h>>16))*0x7feb352d;h=(h^(h>>15))*0x846ca68b;return h^(h>>16);}
static float rnd(void){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return (rng>>8)/16777216.f;}
static float ran(float a,float b){return mix(a,b,rnd());}
#define R(c) (((c)>>16)&255)
#define G(c) (((c)>>8)&255)
#define B(c) ((c)&255)
static inline U rgb(float r,float g,float b){return (U)clamp(r,0,255)*65536+(U)clamp(g,0,255)*256+(U)clamp(b,0,255);}
static inline U tone(U c,float f){return rgb(f*R(c),f*G(c),f*B(c));}
static inline U blend(U a,U b,float t){return rgb(mix(R(a),R(b),t),mix(G(a),G(b),t),mix(B(a),B(b),t));}
static inline U plus(U a,float r,float g,float b){return rgb(R(a)+r,G(a)+g,B(a)+b);}

#ifdef PHONE
#define SC 32
#define MW 1664
#define MH 1360
#define LIM (764*360)
#else
#define SC 44
#define MW 2272
#define MH 1856
#define LIM (1280*800)
#endif
static int spanX,spanZ;
static int W=1024,H=552,level;
// Use the same fixed magnification for rendering and inverse touch projection.
#define CAMERA_SCALE 1.08f
static float lens=SC,zoom=SC,cx,cy,clocktime;
static U frame[LIM],albedo[LIM];
static int16_t dep[LIM],surfaceDepth[LIM];
static inline float sx(float x,float z){return SQ*(x-z);}
static inline float sy(float x,float y,float z){return SQ*EL*(x+z)-EV*y;}
static inline V inverse(float u,float v,float h){float a=(v+h*EV)/EL;return P((a+u)*SQ,(a-u)*SQ);}
// A pitched lens. Height multiplied by reciprocal depth is affine in
// raster space and orders surfaces on the same viewing ray.
static inline float convergence(void){return zoom/(.405f*H);}
static inline float magnify(V p,float h){
 float d=sy(p.x,0,p.z)-cy+h*.45f;
 return 1/max(.19f,1-d*convergence());
}
static inline float pxh(V a,float h){return W*.5f+(sx(a.x,a.z)-cx)*zoom*magnify(a,h);}
static inline float px(V a){return pxh(a,0);}
static inline float py(V a,float y){return H*.615f+(sy(a.x,y,a.z)-cy)*zoom*magnify(a,y);}
static inline V ground(float x,float y){
 float q=(y-H*.615f)/zoom,inv=1/max(.155f,1+q*convergence());
 return inverse(cx+(x-W*.5f)/zoom*inv,cy+q*inv,0);
}
typedef struct{float x,y,h;} Screen;
static Screen project(Vec v){
 V a=P(v.x,v.z);float f=magnify(a,v.y);
 return (Screen){W*.5f+(sx(v.x,v.z)-cx)*zoom*f,H*.615f+(sy(v.x,v.y,v.z)-cy)*zoom*f,v.y*f};
}
typedef struct{float l,t,r,b;int solid;} Rect;
static Rect obs[240];static int nr;
static void block(float x,float z,float w,float d,int solid){obs[nr++]=(Rect){x-w*.5f,z-d*.5f,x+w*.5f,z+d*.5f,solid};}
typedef struct{V pos;float move,wait;int side;} Door;
static Door doors[32];static int countDoors;
static V spawn,exitPt,entryPoint;
static float cabinX[2];
static const char*names[]={"ROOF / SIGNAL DECK","01 / OPERATIONS","G / FREIGHT","B1 / PUMP HALL","B2 / COMMAND"};
#define LAST 4
#include "vectors.h"
#include "building.h"
#include "play.h"
#include "actors.h"
#include "render.h"
#include "hud.h"
#include "audio.h"

void size(int w,int h){
 if(w<1||w>1600||h<1||h>1400||w*h>LIM)return;
 W=w;H=h;viewKick=P(0,0);
 float wide=min(w/10.3f,h/8.3f);
 lens=CAMERA_SCALE*mix(wide,min(w/7.08f,h/9.23f),portraitBias());zoom=lens;
}
void density(float pixelsPerPoint){pointScale=clamp(pixelsPerPoint,.55f,2.5f);}
void boot(int floor,int muted){mute=muted;resetMoves();reset(floor,1);}
void restore(int knocked,int alerts,int seconds){
 downed=prevDown=(int)clamp(knocked,0,48);alarms=prevAlarms=(int)clamp(alerts,0,99);
 elapsed=lastTime=clamp(seconds,0,5999);
}
void contact(int k,float x,float y){input(k,x,y);}
int status(int key){
 if(key==0)return mode;if(key==1)return level;if(key==2)return mute;
 if(key==3)return hp;if(key==4)return downed;if(key==5)return alarms;

 if(key==6)return firstTap;
 if(key==7)return prevDown;
 if(key==8)return prevAlarms;
 if(key==9)return (int)lastTime;
 if(key==10)return tracked;
 if(key==11)return victim;
 if(key==12)return killsNeeded();
 if(key==13)return liftReady();
 return 0;
}
void pauseGame(void){if(mode==RUN&&firstTap){mode=PAUSE;touching=0;silence();}}
#ifdef __wasm__
// Escape operates directly on the play state, independent of menu layout.
void toggleSound(void){mute=!mute;silence();}
void togglePause(void){
 if(mode==PAUSE)mode=RUN;
 else if(mode==RUN){mode=PAUSE;touching=0;silence();}
}
#endif
void advance(float dt){dt=min(dt,.12f);while(dt>.000001f){float step=min(dt,1.f/90);tick(step);dt-=step;}}
U* pixels(void){
 // Supersize phone canvases use the same field of view as the handset.
 int w=W,h=H;
 int pair=min(W,H)>=684;
 if(pair){W=(w+1)>>1;H=(h+1)>>1;zoom=lens*.5f;}
 drawScene();grade();tapRipples();showSelection();
 if(pair){
  for(int y=h-1;y>=0;y--)for(int x=w-1;x>=0;x--)frame[y*w+x]=frame[(y>>1)*W+(x>>1)];
  W=w;H=h;zoom=lens;
 }
 hud();
#ifdef __wasm__
 for(int i=0;i<W*H;i++){U c=frame[i];frame[i]=0xff000000|(B(c)<<16)|(G(c)<<8)|R(c);}
#endif
 return frame;
}
