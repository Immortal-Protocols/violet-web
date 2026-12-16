// The two bands of airborne dust share a direction, but shear at different
// speeds. The smallest structures follow the air, never the display.
static float sunX,sunR;
static B cloud[512*256];
static void atmosphere(void){
 for(int j=0;j<256;j++)for(int i=0;i<512;i++){
  int k=i+j*512;
  float u=i*.0069f,w=j*.076f;
  float n=noise(u+17,w*.54f);
  float q=noise(u*3,w*2+n*1.3f);
  float t=noise(u*10+9,w*7+n*3+q*2);
  cloud[k]=255*sat(.46f*n+.36f*q+.14f*t+.04f*noise(u*31,w*13+t));
 }
 // Join the angular dust field across the azimuth and zenith wrap.
 for(int j=0;j<256;j++)for(int i=0;i<39;i++){
  int k=j*512+473+i;
  cloud[k]=mix(cloud[k],cloud[j*512],ease(i/38.f));
 }
 for(int i=0;i<512;i++)for(int j=0;j<27;j++){
  int k=(229+j)*512+i;
  cloud[k]=mix(cloud[k],cloud[i],ease(j/26.f));
 }
}
// A stop is a complete set of pigments under one light. Every surface
// and the dust between surfaces changes with the hour, before rasterizing.
typedef struct {
 U zenith,rise,horizon,mist,key,bounce,high;
 U earth[12],stone[10];
 float aerial,cloth,daylight;
} Stop;

static const Stop stops[]={
 // 02 · White haze
 {0xe3ddd6,0xf3efe9,0xeee8df,0xe6dccc,0xf0e0c5,0x9e8767,0xdfceaf,
 {0x3d3229,0x5e4a37,0x796448,0x8c7454,0x9e8766,0xa6906e,0xb09b79,0xb6a17e,0xc2ad8c,0xcdba9a,0xd7c6aa,0xe0d3ba},
 {0x0e0d0c,0x1c1815,0x322b23,0x493b2f,0x60503c,0x76604a,0x8a7356,0xa28a6f,0xb29d7f,0xd1bc9b},1.39f,.36f,.93f},
 // 01 · Red dunes
 {0x591100,0x9e3c0a,0x7b2208,0x80280e,0xbd571f,0x772007,0xac4719,
 {0x180504,0x2e0503,0x430703,0x530e05,0x580e05,0x601205,0x681607,0x731a08,0x7d2009,0x862907,0x983709,0xb04a10},
 {0x090504,0x140504,0x220907,0x320c07,0x481008,0x5b1707,0x701d07,0x7e2508,0x97370c,0xaf4713},.90f,.84f,.82f},
 // 03 · Amber
 {0x923c0e,0xcd651e,0xca600b,0xa1430d,0xe4973b,0x9e4114,0xd3671d,
 {0x180808,0x290a06,0x3b1006,0x481405,0x531a06,0x631f08,0x702709,0x782a07,0x812f07,0x8f370b,0xa9490f,0xbb570e},
 {0x0b0606,0x150907,0x230c09,0x350e06,0x441205,0x591b06,0x6a270b,0x7d310a,0x9a450f,0xb95a16},1.04f,.415f,.33f},
};
static float airDepth,clothLux,paleDay;
static U bounce,highlight;
static void light(void){
 const Stop *a=&stops[firstLight],*b=&stops[secondLight];
 #define hue(key) tint(a->key,b->key,progress)
 paleDay=mix(firstLight==WHITE_HAZE,secondLight==WHITE_HAZE,progress);
 day=mix(a->daylight,b->daylight,progress);dusk=1-day;
 airDepth=mix(a->aerial,b->aerial,progress);clothLux=mix(a->cloth,b->cloth,progress);
 skyA=hue(zenith);skyB=hue(horizon);sun=hue(key);fog=hue(mist);
 bounce=hue(bounce);highlight=hue(high);
 sunX=.74f*W-orbit*F;sunR=.28f*H;
 for(int i=0;i<128;i++){
  int j=(int)clamp((i+2)/11,0,11),k=minf(9,(i+3)/13);
  sand[i]=hue(earth[j]);rock[i]=hue(stone[k]);
 }
 #undef hue
}
// Broken escarpment and its line of outliers, in angular coordinates.
// Each point in the profile controls both the skyline and the fracture
// that continues down through the wall. The fans widen at the base.
static float bluff(float u,int layer){
 float r=u+(layer?13.4f:0);
 float outcrop=noise(r*3.76f+4,14.2f);
 float cut=noise(r*10.6f,8.54f);
 float edge=noise(r*35.f+48.f,1.82f);
 float rim=noise(r*121.f,47.12f);
 float cap=ss(.32f,.60f,.72f*outcrop+.28f*cut+.125f*(edge-.5f));
 float crown=.34f+.63f*cap+.12f*cut+.072f*edge+.035f*rim;
 float mass=ss(.12f,.42f,absf(u-.335f));
 if(layer)mass=.25f+.75f*ss(.11f,.6f,absf(u+.23f));
 else mass=.22f+.78f*mass;
 return crown*mass*(.76f+.35f*noise(r*2.36f,2.34f));
}
static void escarpments(int top){
 float scale=minf(H,W*1.34f),inv=1.f/scale;

 for(int layer=0;layer<2;layer++){
  float scroll=cam.x*(.0025f+.0018f*layer)+cam.z*(.00098f+.00051f*layer);
  float altitude=(layer?.054f:.093f)*scale;
  float cap[MAXW+8];
  for(int j=-4;j<W+4;j++)cap[j+4]=bluff((j-mid+orbit*F)*inv+scroll,layer)*altitude;
  U stone=rock[27];
  U edge=sand[99];
  U medium=sand[58];
  for(int x=0;x<W;x++){
   float u=(x-mid+orbit*F)*inv+scroll;
   float height=cap[x+4]*(1-.61f*(mode==TITLE?1:ss(1.2f,0,time-bootTime))*(1-portraitMix())*ss(.13f,-.06f,u));
   int y0=fl(hor-height);
   float slope=clamp((cap[x+2]-cap[x+6])*.17f,-.78f,.78f);
   float a=ss(3,.38f,absf(x-sunX)/sunR);
   float vein=noise(u*53,layer+11);
   float gash=noise(u*116+vein*2,layer+14);
   float group=noise(u*11.3f,layer+4);
   float side=group*.62f+vein*.27f+.11f*gash+slope;
   float w=1/maxf(1,height);
   for(int y=maxf(0,y0);y<minf(top,hor+2);y++){
    float t=(y-y0)*w;
    float p=u*42+(t*t*(.84f+2.38f*group)+t*(vein-.5f)*.57f);
    p+=.28f*sine(10*t+u*4)+.11f*noise(u*116,t*16);
    float m=noise(p,t*1.46f+layer);
    float strip=noise(p*3.8f+t*2,t*3+11);
    float broken=noise(p*1.63f,t*7.4f+group+gash*.17f);
    float gully=noise(u*7.8f-t*1.72f,t*4.8f+.17f*vein);
    float n=.42f*side+.33f*m+.13f*strip+.23f*(broken-.5f)+.26f*(gully-.25f);
    if(gully<.27f&&t>.12f)n-=.16f;
    n+=.20f*ss(.48f,0,t)+.21f*ss(.7f,1,t);
    if(m<.21f&&t>.05f)n-=.16f;
    float rim=ss(4.5f,0,y-y0)*ss(.3f,.7f,n);
    n+=.29f*rim;
    // Broken ledges lead the eye down each wind-cut face.
    float slice=fract(t*5.63f+.21f*m+1.2f*u+.15f*gully+.83f*group+.46f*broken);
    if(slice<.088f&&strip>.51f&&group<.61f)n-=.17f;
    if(slice>.904f&&strip>.52f&&m>.57f)n+=.16f;
    if(t>.22f&&m<.32f&&vein<.45f)n-=.22f;
    float band=fl(5*sat((n-.315f)*1.92f))*.2f;
    U col=band<.5f?tint(stone,medium,band*2):tint(medium,edge,band*2-1);
    float depth=.29f+.56f*ss(.23f,1.1f,t)+a*.24f-.17f*layer;depth=fl(depth*12)*.08333f;
    col=tint(col,fog,.56f+.36f*depth+.22f*paleDay);
    pix[y*W+x]=tint(col,skyB,a*.063f);
   }
  }
 }
 // Interleaved ridges seen across the intervening basins.
 for(int j=0;j<4;j++)for(int x=0;x<W;x++){
  float f=(x-mid+orbit*F)*288.f*inv+cam.x*(.66f+.47f*j)+cam.z*.16f;
  float a=noise(f*.016f,j+17.4f),b=noise(f*.056f+7,j+5),c=noise(f*.16f,j+7);
  float ledge=ss(.41f,.63f,a*.69f+b*.31f);
  float m=(a*.34f+b*.18f+.11f*c+.04f*noise(f*.52f,j)+ledge*.32f);
  int h=hor+scale*(j*.016f-(.072f-j*.009f)*m-.003f);
  float t=ss(2.24f,.34f,absf(x-sunX)/sunR);
  U base=tint(fog,rock[23],.15f+j*.114f-.12f*t);
  base=tint(base,skyB,t*.28f);
  for(int y=maxf(0,h);y<top;y++){
   float n=noise(f*.11f+y*.03f,j+1.2f);
   U shade=n>.54f?tint(base,sand[80],.22f):base;
   pix[y*W+x]=tint(shade,fog,ss(h-2,hor+7,y)*.84f);
  }
 }
}
static void sky(void){
 int top=(int)minf(H,maxf(0,hor+60));
 float scale=minf(H,W*1.42f), inv=1/scale;
 float zoom=288.f/scale,driftX=orbit*F*zoom+cam.x*.15f;
 float width=1.f/W;
 U tintSky=tint(stops[firstLight].rise,stops[secondLight].rise,progress);
 for(int y=0;y<top;y++){
  float h=sat(y/maxf(1,hor)),fromHor=(y-hor)*inv;
  int cy=(int)(fromHor*201+187+512)&255;
  for(int x=0;x<W;x++){
   int k=x+y*W;
   float u=(x+orbit*F)*width;
   int cx=(int)((x-mid)*zoom+driftX+65536);
   int a=cy*512+((cx+(int)(breeze*1.67f))&511);
   int b=((cy+77)&255)*512+((cx/2+(int)(breeze*.57f))&511);
   float q=(cloud[a]*3+cloud[b])/1020.f;
   float skyLevel=1-.65f*ss(.04f,.78f,absf(u-.60f))-.43f*ss(.8f,-.16f,h);
   skyLevel+=.19f*(q-.5f)+.037f*(cloud[b]/255.f-.5f);
   U c=tint(skyA,tintSky,skyLevel);
   c=tint(c,skyB,ss(.73f,.999f,h+.083f*(q-.5f))*.79f);
   pix[k]=c;
  }
 }
 escarpments(top);
}
