static Vec AX,AY,AZ,base;
// Two-influence skinning in local joint space. Rasterize the visible surface at
// native resolution to keep small, high-contrast details through movement.
typedef struct {int16_t x,y,z;int8_t nx,ny,nz;} Weighted;
typedef struct {Weighted a,b;uint8_t i,j,t,material,occlusion;} Bind;
#include "cast.h"
#include "strides.h"
typedef struct{Vec p,x,y,z;} Joint;
static Joint bones[13];
static U pigment[10];
static int sampleW,sampleH,occluded,who;
// pairBlend resets the high byte of every albedo sample each frame.
// Reuse it after lighting for the frontmost actor at each pixel.

static int selected,selL,selR,selT,selB;
static float selectionStrength;
static Vec off(Vec a,Vec axis,float d){return va(a,vm(axis,d));}
static Vec transform(Joint b,Vec q){return va(va(vm(b.x,q.x),vm(b.y,q.y)),vm(b.z,q.z));}
static Vec map(Joint b,Vec q){return va(b.p,transform(b,q));}
static Joint orient(Vec p,Vec x,Vec y){
 if(vd(y,y)<.00001f)y=Q(0,1,0);
 y=norm(y);Vec z=cross(y,x);
 if(vd(z,z)<.00001f)z=cross(y,absf(y.z)<.8f?Q(0,0,1):Q(1,0,0));
 z=norm(z);
 return (Joint){p,cross(z,y),y,z};
}
// Parallel transport keeps sleeves from turning inside out near a bent elbow.
static Joint sleeve(Joint parent,Vec rootPos,Vec axis){
 Vec y=norm(axis);
 float cosine=vd(parent.y,y);
 Vec transverse=parent.x;
 if(cosine>-.975f)transverse=off(parent.x,va(parent.y,y),-vd(parent.x,y)/(1+cosine));
 return orient(rootPos,transverse,y);
}
static Vec polePoint(Vec a,Vec b,Vec bend,float l,float r){
 Vec v=vs(b,a),u=norm(v);
 float k=.5f*(1+(l*l-r*r)/max(.001f,vd(v,v)));
 return va(vmix(a,b,k),vm(norm(vs(bend,vm(u,vd(bend,u)))),root(max(.0001f,l*l-k*k*vd(v,v)))));
}
typedef struct{float x,y,z,r,g,b;} Vertex;
static Vec lampsAt[12],tipAt;
static float flashRed,under,keyPower,skinBounce,gloss;
static void lightActor(Actor*g,int id,float land){under=1;keyPower=.8f;}
#include "ink.h"
static Vec place(Weighted a,Joint b){
 return map(b,Q(a.x*.0001f,a.y*.0001f,a.z*.0001f));
}
static Vec direction(Weighted a,Joint b){
 return transform(b,Q(a.nx/126.f,a.ny/126.f,a.nz/126.f));
}
static Vertex meshBuffer[2400];
static void skin(const Bind* mesh,int count,const uint16_t* ix,int indexCount){
 for(int i=0;i<count;i++){
  Bind a=mesh[i];Joint j=bones[a.i],k=bones[a.j];
  float u=a.t/255.f;
  Vec p=place(a.a,j),n=direction(a.a,j);
  if(a.t<255){
   p=vmix(place(a.b,k),p,u);n=vmix(direction(a.b,k),n,u);
  }
  skinBounce=a.material==1?.36f:a.material==2?.034f:.031f;
  gloss=a.material==2?14:a.material==4?22:a.material==1?9:6;
  meshBuffer[i]=vertex(p,n,tone(pigment[a.material],.52f+.48f*a.occlusion/154.f));
 }
 skinBounce=0;
 for(int j=0;j<indexCount;j+=3){
  Vertex a=meshBuffer[ix[j]],b=meshBuffer[ix[j+1]],c=meshBuffer[ix[j+2]];
  tri(a,b,c);
 }
}
#define SKIN(m) skin(m##Points,sizeof(m##Points)/sizeof(Bind),m##Faces,sizeof(m##Faces)/sizeof(uint16_t))
typedef struct{Vec p;float w,h;U color;} Ring;
static float co[17],si[17];static int segments;
static void sides(int n){
 if(n==segments)return;
 for(int j=0;j<n;j++){co[j]=cs(TAU*j/n);si[j]=sn(TAU*j/n);}
 segments=n;
}
// Small equipment meshes. Radius gradients round the
// edges of the lamp housing and visor.
static void sweep(Ring *v,int count,Vec across,int n){
 sides(n);
 Vertex ring[2][16];
 for(int j=0;j<count;j++){
  Ring a=v[j],prev=v[j?j-1:0],next=v[j+1<count?j+1:j];
  Vec t=norm(vs(next.p,prev.p));
  if(absf(vd(t,across))>.97f)across=absf(t.z)<.81f?Q(0,0,1):Q(1,0,0);
  Vec z=norm(cross(t,across));across=cross(z,t);
  float ds=1/max(.012f,vd(t,vs(next.p,prev.p)));
  float dw=clamp((next.w-prev.w)*ds,-3,3),dh=clamp((next.h-prev.h)*ds,-3,3);
  Vertex *u=ring[j&1],*w=ring[1-(j&1)];
  for(int k=0;k<n;k++){
   Vec offset=va(vm(across,co[k]*a.w),vm(z,si[k]*a.h));
   Vec normal=norm(va(va(vm(across,co[k]*a.h),vm(z,si[k]*a.w)),vm(t,-(co[k]*co[k]*dw*a.h+si[k]*si[k]*dh*a.w))));
   u[k]=vertex(va(a.p,offset),normal,a.color);
  }
  if(j)for(int k=0;k<n;k++){
   int i=k?k-1:n-1;
   tri(w[i],w[k],u[k]);tri(w[i],u[k],u[i]);
  }
 }
}
#define LOFT(mesh,across,count) sweep(mesh,sizeof(mesh)/sizeof(Ring),across,count)
static void taper(Vec a,Vec b,float w,float h,U c){
 Ring l[]={{a,w,w,c},{b,h,h,c}};
 LOFT(l,AX,6);
}
static void oval(Vec a,Vec axis,Vec x,float w,float h,float d,U c){
 Ring l[]={{off(a,axis,-h),.001f,.001f,c},{off(a,axis,-h*.63f),.802f*w,.791f*d,c},
 {a,w,d,c},{off(a,axis,h*.63f),.8f*w,.79f*d,c},{off(a,axis,h),.001f,.001f,c}};
 LOFT(l,x,8);
}

static void castShadows(Actor*g);
#include "pose.h"
