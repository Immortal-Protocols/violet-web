// Collision volumes double as foundations for the sandstone and machine decks.
#define LIT 0x8000000
enum {RIM,SPINE,DOCK,POST,CARGO,TOWER,ROUND,GENERATOR,TUBE,SLAB};
static int prop[240];
static void tag(int k){prop[nr-1]=k;}
static void wall(int v,float line,float l,float r,float h,int win){
 if(r<=l+.002f)return;
 block(v?line:(l+r)*.5f,v?(l+r)*.5f:line,v?.22f:r-l,v?r-l:.22f,1);tag(SPINE);
}
static void partition(int v,float line,float a,float b,float u,float h){
 if(u<=a||u>=b){wall(v,line,a,b,h,0);return;}
 wall(v,line,a,u-.94f,h,0);wall(v,line,u+.94f,b,h,0);
 doors[countDoors++]=(Door){v?P(line,u):P(u,line),0,0,v};
 block(v?line-.68f:u+.94f,v?u+.94f:line-.68f,v?1.32f:.12f,v?.12f:1.32f,1);tag(POST);
}
static void plant(float x,float z,float s,int outside){block(x,z,.59f,.59f,0);tag(SLAB);}
static void seat(float x,float z,float w,U c,int i){block(x,z,w,.863f,0);tag(SLAB);}
static void desk(float x,float z,float w,int pc){block(x,z,w,.96f,0);tag(pc?CARGO:SLAB);}
static void shelf(float x,float z,int n,int t){for(int i=0;i<n;i++){block(x+.84f*(i+.5f-n*.5f),z,.84f,.57f,1);tag(t?CARGO:SLAB);}}
static void motor(float x,float z,float w,float d){block(x,z,w,d,1);tag(GENERATOR);}
static void antenna(float x,float z){block(x,z,.72f,.78f,1);tag(TOWER);}
static void crate(float x,float z,float w,float d,float h,int t){block(x,z,w,d,h>=1.13f);tag(t?CARGO:SLAB);}
static void drums(float x,float z,int n){for(int i=0;i<n;i++){block(x+.772f*i,z,.69f,.69f,0);tag(ROUND);}}
static void tank(float x,float z,float r){block(x,z,r*1.94f,r*1.94f,1);tag(ROUND);}
static void pipes(int side,float u,float a,float b){
 for(float v=a;v<b;v+=1.5f){
  float w=min(b-v,1.5f),m=v+.5f*w;
  block(side?u:m,side?m:u,side?.26f:w,side?w:.26f,0);tag(TUBE);
 }
}
static void rack(float x,float z,int n){for(int i=0;i<n;i++){block(x+i*.932f,z,.92f,.98f,1);tag(CARGO);}}
static void rug(float x,float z,float w,float d){}
static void cabin(float x){block(x,1.15f,2.74f,2.31f,1);tag(DOCK);}
static void underlay(void){
 memset(prop,0,sizeof prop);
 for(int i=0;i<4;i++){
  int v=i&1;float e=i<2?0:v?spanX:spanZ;
  float length=v?spanZ:spanX;
  block(v?e:length/2,v?length/2:e,v?.3f:length,v?length:.3f,1);
 }
}
// Sand, reflected light, sky and stone change as the lifts descend.
typedef struct {U zenith,horizon,dune,shade,rock,rockDark,air,sun;} Palette;
static Palette paper;
static const Palette plates[]={
 {0xf8644e,0xffb981,0xffd48e,0x866766,0xe8a764,0x805457,0xfbb09a,0xfff4ce},
 {0x72e9ea,0xf5efe2,0xffda96,0xb28467,0xf6b665,0x825759,0xb9ccd1,0xfffaf0},
 {0x83b1d7,0xf9e3ce,0xe2c2ab,0x87768a,0xc39482,0x524b67,0xb2acc2,0xffe4b8},
 {0xdac8ec,0xffdfde,0xb4b188,0x616d69,0x968793,0x4c485b,0xb2afc3,0xf76160},
 {0x53455f,0xff8475,0xd48772,0x715368,0xbe7879,0x4c394e,0xdc7880,0xffcb76}
};
typedef struct{V p;float r,w,h,lean;U key;} Stone;
static Stone gravel[3100];static int pebbles;
static void sculpt(void){
 paper=plates[level];
 pebbles=0;
 for(int i=0;i<565;i++){
  V c=P(ran(-3,spanX+3),ran(-3,spanZ+3));
  float rad=ran(.033f,.12f);
  for(int j=0;j<5;j++){
   float r=rad*ran(.32f,1);
   V p=add(c,P(ran(-.28f,.28f),ran(-.21f,.21f)));
   gravel[pebbles++]=(Stone){p,r,r*ran(.31f,.83f),r*ran(.15f,.72f),rnd(),hash(31*i+j)};
   rad*=.74f;
  }
 }
 if(level==LAST)tag(GENERATOR);
}
#include "plans.h"
