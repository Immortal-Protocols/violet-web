static float tapX,tapY;
#include "signals.h"
#include "desert.h"
#include "stage.h"
#include "flight.h"
static void castShadows(Actor*g){
 Joint *b=poses[g-people].joints;
 AX=X;
 for(int j=0;j<2;j++){
  int k=3+5*j;
  taper(b[k].p,b[k+1].p,.123f,.087f,0);
  taper(b[k+1].p,b[k+2].p,.093f,.071f,0);
  taper(b[k+2].p,map(b[k+2],Q(0,0,.193f)),.097f,.084f,0);
  taper(b[k+3].p,b[k+4].p,.091f,.069f,0);
  taper(b[k+4].p,off(b[k+4].p,b[k+4].y,-.324f),.067f,.061f,0);
 }
 taper(b[0].p,b[2].p,.229f,.23f,0);
 oval(map(b[2],Q(0,.129f,0)),Y,X,.202f,.183f,.191f,0);
}
static void fragments(void){
 object(225);AX=X;
 for(int i=0;i<CAP;i++){
  Fragment f=bits[i];if(!f.c||f.age<0)continue;
  if(f.type==DUST){
   float a=f.age;
   if(a<.566f){
    object(237);
    Vec p=off(f.p,f.v,a);
    cloud(p,f.size.x*interval(a,0,.16f,.242f,.566f),i*79,f.c);
    object(225);
   }
  }else if(f.type==STAIN){
   float t=ease(f.age,0,.5f);
   oval(f.p,Y,X,f.size.x*t,.006f,f.size.z*t,LIT|f.c);
  }else taper(f.p,off(f.p,norm(f.v),f.size.z*1.74f),f.size.x,.005f,LIT|EMBER);
 }
}
#define RAYS 96
static void torch(Actor*g){
 int id=g-people;
 V axis=dir(g->ang),side=perp(axis);
 Vec lamp=lampsAt[id];
 float alarm=id==victim?alarmAt(action):g->awake?1:g->awareness*.66f;
 float gain=id==victim?torchFade(action):1;
 if(gain<.01f)return;
 float end=reach()-.638f;
 V source=add(g->p,add(mul(axis,.638f),mul(side,.023f)));
 float rays[RAYS+1],drift=torchDrift(g);
 float x0=px(source),x1=x0,y0=py(source,0),y1=y0;
 for(int k=0;k<=RAYS;k++){
  float a=2.f*k/RAYS-1;
  V v=add(axis,mul(side,drift+a*coneSlope));
  float d=cast(source,v,end,0,1);rays[k]=d;
  V at=add(source,mul(v,d));float x=px(at),y=py(at,0);
  x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);
 }
 int l=max(0,x0-zoom*.35f),r=min(W,x1+zoom*.35f);
 int top=max(H*.225f,y0-zoom*.44f),bot=min(H,y1+zoom*.44f);
 U color=blend(0xfffeda,0xff4023,alarm);
 for(int y=top;y<bot;y++){
  V v=sub(ground(l+.5f,y+.5f),source);float t=dot(v,axis),b=dot(v,side);
  float z=SQ/zoom/max(.15f,1+(y+.5f-H*.615f)/(.405f*H));
  float dt=z*(axis.x-axis.z),db=z*(side.x-side.z);
  for(int x=l;x<r;x++,t+=dt,b+=db){
   int i=y*W+x;if(t<0||t>end||dep[i]>8610)continue;
   float k=(b-drift*t)/(.144f+t*coneSlope*.941f);
   if(absf(k)>1)continue;
   float D=rays[(int)((k+1)*.5f*RAYS)];
   if(t>D+.052f)continue;
   float border=ease(absf(k),.916f,.998f)*.38f+.32f*ease(t,end-.072f,end);
   frame[i]=blend(frame[i],color,sat(gain*(.77f+.132f*alarm-.152f*sq(k)-.12f*t/end+border)));
  }
 }
 // Intersect a thin tilted sheet of illuminated dust with the viewing
 // rays. This closes the gap between the moving lens and its footprint.
 float length=min(rays[RAYS/2],2.56f);
 if(length<.05f||!clear(g->p,source,0,1))return;
 Screen tip=project(lamp);
 V orig=flat(lamp);
 V e=add(orig,mul(axis,length));
 Screen left=project(lift(add(e,mul(side,.13f+length*coneSlope)),.0f));
 Screen right=project(lift(add(e,mul(side,-.13f-length*coneSlope)),.0f));
 float u=left.x-tip.x,v=left.y-tip.y,s=right.x-tip.x,w=right.y-tip.y;
 float det=u*w-v*s;
 if(absf(det)<.001f)return;
 int xlo=max(0,min(tip.x,min(left.x,right.x))),xhi=min(W,max(tip.x,max(left.x,right.x))+1);
 int ylo=max(0,min(tip.y,min(left.y,right.y))),yhi=min(H,max(tip.y,max(left.y,right.y))+1);
 for(int y=ylo;y<yhi;y++)for(int x=xlo;x<xhi;x++){
  float dx=x+.5f-tip.x,dy=y+.5f-tip.y;
  float a=(dx*w-dy*s)/det,b=(dy*u-dx*v)/det;
  if(a<0||b<0||a+b>1)continue;
  int k=y*W+x;
  float z=(a+b),h=8192+tip.h*(1-z)*2048;
  float near=z<.01f?1:absf(a-b)/z;
  if(dep[k]>h+86||rays[(int)clamp(RAYS*.5f*(1+(a-b)/max(z,.01f)),0,RAYS)]<z*length)continue;
  float power=gain*(.41f+.37f*sq(1-z))*(1-.43f*z)*(.89f+.11f*near);
  frame[k]=blend(frame[k],color,power);
 }
}
static void drawScene(void){
 float age=.44f-hit;
 V push=unit(P(sx(stagger.x,stagger.z),sy(stagger.x,0,stagger.z)));
 float impulse=.188f*ease(age,.094f,.019f)-.058f*interval(age,.052f,.113f,.128f,.208f)+.014f*interval(age,.179f,.226f,.232f,.322f);
 float ripple=shake*(1-.925f*ease(hit,.163f,.272f));
 float jx=ripple*sn(clocktime*75)+push.x*impulse;
 float jy=ripple*sn(clocktime*87)+push.z*impulse;
 viewKick=hit>0?P(jx,jy):P(0,0);
 cx+=jx;cy+=jy;
 tapX=px(aim);tapY=py(aim,0);
 sampleW=W;sampleH=H;who=-1;occluded=0;flashRed=haze=0;
 clearSky();skyline();motes();
 for(int i=total-1;i>=0;i--)perform(people+i,i);
 shadowPass=1;settlement();
 for(int i=0;i<total;i++)if(onstage(people[i].p,1))castShadows(people+i);
 shadowPass=0;
 grit();settlement();
 for(int i=1;i<total;i++){
  Actor*g=people+i;
  if(g->kind==1&&(!g->dead||i==victim)&&onstage(g->p,7))torch(g);
 }
 fragments();flight();
 memcpy(surfaceDepth,dep,W*H*sizeof(int16_t));
 selected=mode==RUN?tracked:0;selectionStrength=1;
 if(mode==RUN&&!selected&&victim&&selectedOnContact&&contactAge<.225f){
  selected=victim;selectionStrength=1-ease(contactAge,.07f,.225f);
 }
 selL=W;selT=H;selR=selB=-1;
 for(int i=total-1;i>=0;i--)if((!i||drop<.66f)&&onstage(people[i].p,1.3f))drawPerformer(people+i,i);
 for(int i=0;i<8;i++)if(bullet[i].time>0){
  Trail b=bullet[i];
  line3(b.from,1.34f,b.to,1.01f,0xfff5e6,b.time/.108f,2);
 }
 cx-=jx;cy-=jy;
}
static void grade(void){
 float dim=mode==PAUSE?.19f:mode==WIN||mode==DOWN?1-.79f*sm((timer-.32f)*1.7f):1;
 float pop=victim&&hit<.34f?sat(impact*17):0;
 float burn=ease(hit,.36f,.43f),sting=ease(hit,0,.32f);
 float iw=2.f/W,ih=2.f/H;
 V incoming=unit(P(sx(stagger.x,stagger.z),sy(stagger.x,0,stagger.z)));
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  int k=x+W*y,l=x?k-1:k,t=y?k-W:k,r=x+1<W?k+1:k,b=y+1<H?k+W:k;
  U c=frame[k];U id=albedo[k]>>24;
  int h=dep[k];
  U f=hash((U)k*1319);
  float fine=((int)(f&127)-64)*.091f;
  float line=0;
  if(id){
   int strong=id<=12;
   int silhouette=albedo[k]!=albedo[l]||albedo[k]!=albedo[t];
   int far=id>=17&&id<53;
   if(silhouette)line=far?.636f:.896f;
   if((id>=60&&id<=224)||id==230||id==231||strong){
    float dl=absf((float)G(c)-G(frame[r])),db=absf((float)G(c)-G(frame[b]));
    if(albedo[r]==albedo[k]&&dl>32)line=max(line,ease(dl,29,79)*(strong?.487f:.85f));
    if(albedo[b]==albedo[k]&&db>32)line=max(line,ease(db,29,79)*(strong?.487f:.85f));
   }
   if(albedo[k]!=albedo[r]||albedo[k]!=albedo[b]){
    if(strong)line=.956f;
    else if(far)line=max(line,.437f);
    else if(id!=55&&id!=237)line=max(line,.776f);
   }
   int cliff=max(__builtin_abs(h-dep[l]),__builtin_abs(h-dep[t]));
   if(!silhouette&&cliff>(strong?174:307))line=strong?.774f:.55f;
   if(id==55)line*=.79f;
   if(id==235||id==236)line=0;
   if(id==237)line*=.6f;
   if(id==225)line*=.39f;
   if(line>0){
    line*=.861f+(f>>24)*.000527f;
    c=blend(c,far?0x553d4f:PEN,line);
   }
  }
  // Speckled dry ink on steep core shadows.
  if(id>=60&&id<235&&id!=225&&G(c)>61&&G(c)<142&&((f>>16)&63)<3)c=blend(c,PEN,.48f);
  float grain0=fine+(((x+y)&1)?-2.183f:2.183f);
  float u=x*iw-1,v=y*ih-1,rr=u*u+v*v;
  float rim=sting*rr*sat(.386f-.27f*(u*incoming.x+v*incoming.z));
  float fade=dim*(1-.36f*rim-.114f*pop*rr+.22f*burn);
  if(mode==UP&&id!=222&&id!=223)fade*=1-.99f*sm(drop);
  float flare=burn*31+pop*16;
  frame[k]=rgb((R(c)+grain0+flare+56*rim)*fade,(G(c)+grain0+flare-49*rim)*fade,(B(c)+grain0+flare-28*rim)*fade);
 }
}
