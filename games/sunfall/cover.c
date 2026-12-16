// Unlettered art print. Same camera, live skeleton and materials as play.
#include "engine.c"
#include <stdio.h>
#include <stdlib.h>
static void rocks(void){
 for(int i=0;i<46;i++){
  float a=grain(i*188)*2-1,b=grain(i*771)*2-1;
  float w=.023f+.087f*sq(a);
  float x=1.11f+a*.57f,y=.758f+b*.215f;
  if(i>22){x=-1.01f+a*.44f;y=.74f+b*.17f;w*=1.36f;}
  if(i>26){w*=.58f;x=.95f+a*.24f;y=-1.24f+b*.085f;w*=1.61f;}
  if(i>=31){
   x=.61f+a*.541f;y=1.072f+b*.081f;w*=1.28f;
   if(i==38||i==39){w=i==38?.32f:.191f;x=i==38?.72f:.33f;y=i==38?1.024f:1.12f;}
   if(i>40){x=-1.266f+a*.145f;w*=1.621f;y=1.06f+b*.119f;}
  }
  if(i==29){x=1.55f;y=.591f;w=.272f;}
  object(61+i);
  sandstone(inverse(x,y,0),w,w*.77f,w*(1+.51f*b),w*.3f*a,0,salt(i));
 }
}
int main(int argc,char**argv){
 size(828,1220);boot(0,1);
 int from=argc>1?atoi(argv[1]):27,n=argc>2?atoi(argv[2]):1;
 float heading=argc>3?atof(argv[3]):-.26f;
 for(int j=0;j<n;j++){
  float t=(from+j)*.05f+.001f;
  sampleW=W;sampleH=H;who=-1;flashRed=haze=0;
  me.p=inverse(-.478f,.618f,0);me.ang=heading;
  float phase=TAU*t/5.2f;
  me.idle=.82f-.53f*cs(phase);clocktime=t;
  cx=0;cy=0;zoom=.145f*H;
  clearSky();dunes();
  object(25);sandstone(inverse(-12.42f,-17,0),2.24f,2.5f,10.9f,.18f,1,salt(13));
  object(26);sandstone(inverse(12.4f,-17,0),2.24f,2.5f,9.5f,.46f,1,salt(32));
  object(27);sandstone(inverse(-.74f,-25,0),1.31f,1.61f,6.28f,-.4f,1,salt(16));
  object(28);sandstone(inverse(7.7f,-25,0),1.46f,1.37f,7.2f,-.31f,1,salt(29));
  clocktime=1.351f-.74f*sn(phase);motes();clocktime=t;
  perform(people,0);
  shadowPass=1;
  castShadows(people);
  shadowPass=0;
  for(int i=0;i<1800;i++){
   V p=inverse(grain(i*7)*9-4.5f,grain(i*214)*7-6,0);
   int x=px(p),y=py(p,0);
   if(x>1&&x<W-1&&y>0&&y<H-1){
    int k=x+y*W;
    frame[k]=blend(frame[k],PEN,.23f+.47f*grain(i));
    if(grain(7*i+1)>.691f)frame[k+1]=frame[k];
   }
  }
  for(int k=1;k>=0;k--){
   shadowPass=k;
   rocks();
   object(230);skiff(lift(inverse(.992f,-.236f,0),.402f+.021f*sn(2*phase+.55f)),unit(P(-1,-.272f)),.055f,0);
  }
  flight();
  memcpy(surfaceDepth,dep,W*H*sizeof(int16_t));
  drawPerformer(people,0);
  grade();
  fwrite(frame,4,W*H,stdout);
 }
}
