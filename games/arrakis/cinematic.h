// Cinematic draws the sky and lights the sand and chitin in their material
// passes. Keep the same terrain-aware spice and vibration cues as Ink.
static float pen;
static const U lead=0x211311;
static const struct { U fleck; } lightSet={0xffedad};
static inline void dab(float x,float y,float radius,U c,float opacity,U s){
 float end=radius+.68f;
 int top=max(0,fl(y-end)),bottom=min(H-1,fl(y+end)),a=max(0,fl(x-end)),b=min(W-1,fl(x+end));
 for(int j=top;j<=bottom;j++)for(int i=a;i<=b;i++){
  int k=j*W+i;
  float d=sq(x-i)+sq(y-j);
  if(d>end*end)continue;
  float br=rand01((U)k*379u+s);
  float strength=sat(radius+.38f-root(d)+.78f*(br-.5f));
  page[k]=blend(page[k],c,opacity*strength);
 }
}
static void stroke(float x,float y,float dx,float dy,float r,U c,float strength,U s){
 int n=max(1,root(dx*dx+dy*dy)/max(.84f,r*.93f));
 float curl=.53f*pen*(rand01(s+67)-.5f);
 loop(i,n+1){
  float t=i/(float)n,w=(.68f+.51f*rand01(i+82*s))*(.47f+1.75f*t*(1-t));
  dab(x+t*dx+4*curl*t*(1-t),y+t*dy,w*r,c,strength,s*217u);
 }
}

#include "spice.h"
static void illustrate(int cover){
 pen=bounded(min(W/562.f,H/536.f),.69f,2.76f);
 prepareField(cover);
 if(cover||scene.type)return;
 if(activeField)loop(y,H)loop(x,W){
  int k=y*W+x;
  if(media[k]==SAND)page[k]=spiceSand(page[k],x,y,depth[k]);
 }
 spiceBeds();
}
