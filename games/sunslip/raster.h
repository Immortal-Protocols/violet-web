// Positive Z camera. Keep reciprocal depth so a single sloping face is
// watertight as it crosses the view. Strokes live on the same surfaces.
typedef struct {float x,y,z;} P;
static float inkWidth,eyeFocal;
static int state(void){return mode==PAUSED?prior:mode;}
static void camera(void){
 int st=state(),title=st==TITLE;
 float sideShot=st==COAST?ramp(.12,1.82,stageTime):st==RESULT?1:0;
 float start=st==COUNTDOWN?ramp(2.18f,0,stageTime):0;
 float speed=ship.thrust+.24f*kick;
 float swing=calm?.12f:1;
 float zoom=1-.108f*speed*swing+.037f*absf(velCam);
 float distance=wide?22.f:19.7f;
 focus=min(H*1.10f,W*(wide?.685f:1.04f))*zoom;
 float xloc=(.50f+.079f*velCam)*W,yloc=(wide?.744f:.666f)*H;
 float skyline=wide?.493f:.465f;
 float rise=0;
 yawCam=.39f*panCam;
 twist=bankCam*.125f*swing;
 if(title){
  distance=wide?15.6f:14.9f;
  focus=min(H*1.055f,W*1.135f);
  float phase0=stageTime*.061f;
  phase0-=fl(phase0);
  float sweep=ramp(.146f,.463f,phase0)*ramp(.925f,.57f,phase0);
  if(calm)sweep=0;
  xloc=W*(mix(wide?.385f:.469f,wide?.645f:.56f,sweep)+.031f*sn(stageTime*.67f-1));
  yloc=H*(wide?.701f:.646f);skyline=wide?.602f:.549f;
  yawCam=mix(-(wide?.54f:.50f),wide?.92f:.61f,sweep)+.113f*sn(stageTime*.52f);
  twist*=.43f;
 }else if(start||sideShot){
  float slide=start+sideShot;
  yawCam=mix(yawCam,-1.48f,slide);
  focus*=1+.48f*slide;
  xloc=mix(xloc,W*.426f,slide);
  distance=mix(distance,wide?19:18,slide);
  skyline=mix(skyline,.556f,slide);
  yloc=mix(yloc,H*(wide?.672f:.62f),slide);
  twist*=1-slide;
 }
 distance+=speed*.73f;
 hz=H*skyline+focus*camSlope*.69f;
 float shakePx=(shake*3.25f+speed*.26f)*unit*swing;
 hz+=shakePx*sn(elapsed*93);
 twist+=.013f*swing*shake*sn(elapsed*114);
 look=dir(yawCam);axis=side(look);
 cam=along(along(ship.p,look,-distance),axis,(cx-xloc)*distance/focus);
 cam.y=ship.p.y+(yloc-hz+focus*camSlope*.69f-(xloc-cx)*twist)*distance/focus-.36f*(ship.p.y-trackY)-.29f*camSlope*distance;
 float floor=terrain(cam.x,cam.z)+1.65f;
 if(cam.y<floor)cam.y=floor;
 inkWidth=bounded(unit*.94f,.76f,1.88f);
 eyeFocal=focus;
}
static inline P project(V a){
 V p=sub(a,cam);
 float z=dot(p,look);
 float k=1/max(.15f,z);
 float x=focus*k*dot(p,axis);
 return (P){x+cx,hz-focus*k*p.y+x*twist,z>.15f?k:-1};
}
static inline void paint(int x,int y,float z,U c){
 if((U)x>=(U)W||(U)y>=(U)H)return;
 int i=x+y*W;
 if(depth[i]<=z){page[i]=c|0xff000000;depth[i]=z;}
}
static inline void dab(int x,int y,float z,U c,float a){
 if((U)x>=(U)W||(U)y>=(U)H)return;
 int i=x+y*W;
 if(depth[i]<=z){page[i]=blend(page[i],c,a);if(a>.56f)depth[i]=z;}
}
static void line(P a,P b,U c,float w,float opacity){
 if(min(a.z,b.z)<0||max(a.x,b.x)<-w||min(a.x,b.x)>W+w||max(a.y,b.y)<-w||min(a.y,b.y)>H+w||opacity<=0)return;
 int steep=absf(a.y-b.y)>absf(a.x-b.x);
 if(steep){float q=a.x;a.x=a.y;a.y=q;q=b.x;b.x=b.y;b.y=q;}
 if(a.x>b.x){P q=a;a=b;b=q;}
 float dx=b.x-a.x,dy=b.y-a.y,scale=1/max(.001f,dx);
 float r=max(.38f,.5f*w*root(1+sq(dy*scale)));
 int x0=max(0,ri(a.x)),x1=min((steep?H:W)-1,ri(b.x));
 for(int x=x0;x<=x1;x++){
  float f=sat((x-a.x)*scale),y=mix(a.y,b.y,f),z=mix(a.z,b.z,f)*1.0045f;
  for(int j=fl(y-r+.48f);j<=y+r+.5f;j++){
   float alpha=sat(r+.5f-absf(y-j))*opacity;
   if(steep)dab(j,x,z,c,alpha);else dab(x,j,z,c,alpha);
  }
 }
}
static void seam(V a,V b,U c,float w){line(project(a),project(b),c,w*inkWidth,1);}
static void fill(P a,P b,P c,U ink){
 if(a.z<0||b.z<0||c.z<0)return;
 if(a.y>b.y){P q=a;a=b;b=q;}
 if(b.y>c.y){P q=c;c=b;b=q;}
 if(a.y>b.y){P q=b;b=a;a=q;}
 if(c.y<0||a.y>=H||c.y-a.y<.001f||min(a.x,min(b.x,c.x))>W||max(a.x,max(b.x,c.x))<0)return;
 float m=1/(c.y-a.y);
 ink|=0xff000000;
 for(int h=0;h<2;h++){
  P l=h?b:a,r=h?c:b;
  if(r.y-l.y<.0001f)continue;
  float n=1/(r.y-l.y);
  int top=max(0,-fl(-l.y)),bot=min(H,-fl(-r.y));
  for(int y=top;y<bot;y++){
   float i=(y-a.y)*m,j=(y-l.y)*n,x0=mix(a.x,c.x,i),x1=mix(l.x,r.x,j),z0=mix(a.z,c.z,i),z1=mix(l.z,r.z,j);
   if(x1<x0){float tmp=x1;x1=x0;x0=tmp;tmp=z1;z1=z0;z0=tmp;}
   int lo=max(0,-fl(-x0)),hi=min(W-1,fl(x1));
   if(lo>hi)continue;
   float dz=(z1-z0)/max(x1-x0,.0001f),z=z0+(lo-x0)*dz;
   int off=y*W;
   for(int x=lo;x<=hi;x++,z+=dz)if(z>=depth[off+x]){page[off+x]=ink;depth[off+x]=z;}
  }
 }
}
static void quad(V a,V b,V c,V d,U ink){
 P A=project(a),B0=project(b),C=project(c),D=project(d);
 fill(A,B0,C,ink);fill(C,D,A,ink);
}
static void rim4(V a,V b,V c,V d,U ink,U outline,float weight){
 quad(a,b,c,d,ink);
 if(weight){seam(a,b,outline,weight);seam(b,c,outline,weight);seam(c,d,outline,weight);seam(d,a,outline,weight);}
}
static void ball(P p,float rx,float ry,U c,U edge,float thick){
 if(p.z<0||p.x<-rx||p.x>W+rx||p.y<-ry||p.y>H+ry||rx<=0||ry<=0)return;
 int yl=max(0,ri(p.y-ry)),yh=min(H-1,ri(p.y+ry));
 for(int y=yl;y<=yh;y++){
  float h=sq((y-p.y)/ry),r=rx*root(max(0,1-h));
  int a=max(0,ri(p.x-r)),b=min(W-1,ri(p.x+r));
  float ri0=r;
  if(thick>0)ri0=rx*root(max(0,sq(max(0,1-thick/min(rx,ry)))-h));
  for(int x=a;x<=b;x++){
   int i=x+y*W;
   if(p.z>=depth[i]){
    page[i]=0xff000000|(thick>0&&absf(x-p.x)>=ri0?edge:c);depth[i]=p.z;
   }
  }
 }
}
