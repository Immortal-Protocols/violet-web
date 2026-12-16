// Rasterize ink plates and pigments together. The high byte of albedo
// identifies the visible 3D surface for edge detection after occlusion.
#define PEN 0x281d28
#define WHITE 0xffefd2
#define COAL 0x302734
#define EMBER 0xf82e21
static U plate;
static float haze;
static int shadowPass;
static inline float grain(U i){return (hash(i)&65535)/65535.f;}
static float wash(float x,float y){
 x+=1024;y+=1024;
 int i=x,j=y;float a=sm(x-i),b=sm(y-j);
 U h=i+8191*j;
 return mix(mix(grain(h),grain(h+1),a),mix(grain(h+8191),grain(h+8192),a),b);
}
static inline Vec castpoint(Vec v){
 return Q(v.x-.58f*v.y,.003f,v.z+1.18f*v.y);
}
static inline Vertex paint(Vec v,U c){
 Screen s=project(v);
 return (Vertex){s.x,s.y,8192+s.h*2048,R(c),G(c),B(c)};
}
static inline Vertex vertex(Vec v,Vec n,U c){
 if(shadowPass)return paint(castpoint(v),0);
 if(c&LIT)return paint(v,c);
 float sun=.391f*n.x+.731f*n.y-.552f*n.z;
 float L=sat((sun+.114f)*9),soft=sat(sun+.26f);
 float s=.47f+.11f*soft+.35f*L+.114f*sat(3*(sun-.66f));
 float edge=sat((sun-.761f)*4);
 float ao=.79f+.21f*sat(v.y*3);
 float hot=flashRed*75;
 U color=rgb(R(c)*s*ao+4+hot+14*edge,G(c)*s*ao+2+hot*.25f+11*edge,
 B(c)*s*ao+5+(1-L)*16+hot*.08f+edge*9);
 if(haze>0)color=blend(color,paper.air,haze);
 return paint(v,color);
}
static void tri(Vertex a,Vertex b,Vertex c){
 float u=b.x-a.x,v=b.y-a.y,s=c.x-a.x,t=c.y-a.y,d=u*t-v*s;
 if(absf(d)<.019f)return;
 int l=max(0,min(a.x,min(b.x,c.x))),r=min(sampleW,max(a.x,max(b.x,c.x))+1);
 int top=max(0,min(a.y,min(b.y,c.y))),bot=min(sampleH,max(a.y,max(b.y,c.y))+1);
 if(l>=r||top>=bot)return;
 float ax=t/d,ay=-s/d,bx=-v/d,by=u/d;
 for(int y=top;y<bot;y++){
  float p=(l+.5f-a.x)*ax+(y+.5f-a.y)*ay,q=(l+.5f-a.x)*bx+(y+.5f-a.y)*by;
  int k=y*sampleW+l;
  for(int x=l;x<r;x++,k++,p+=ax,q+=bx){
   if(p<-.0001f||q<-.0001f||p+q>1.0001f)continue;
   if(shadowPass){
    if(dep[k]==8192){
     frame[k]=blend(frame[k],paper.shade,.79f);
     dep[k]=8194;
    }
    continue;
   }
   float f=1-p-q,h=a.z*f+b.z*p+c.z*q;
   int wall=occluded&&dep[k]>8490&&dep[k]==surfaceDepth[k];
   if(h<=dep[k]&&!(!who&&wall))continue;
   dep[k]=(int)min(32600,h);
   albedo[k]=plate;
   if(who>0&&who==selected){
    if(x<selL)selL=x;
    if(x>selR)selR=x;
    if(y<selT)selT=y;
    if(y>selB)selB=y;
   }
   U color=rgb(a.r*f+b.r*p+c.r*q,a.g*f+b.g*p+c.g*q,a.b*f+b.b*p+c.b*q);
   frame[k]=(wall&&h<surfaceDepth[k])?blend(color,0xf8a981,.22f):color;
  }
 }
}
static void panel(Vec a,Vec b,Vec c,Vec d,U color){
 Vec n=norm(cross(vs(b,a),vs(d,a)));
 if(vd(n,Q(.56f,.6f,.56f))<0)n=vm(n,-1);
 Vertex e=vertex(a,n,color),f=vertex(b,n,color),g=vertex(c,n,color),h=vertex(d,n,color);
 tri(e,f,g);tri(e,g,h);
}
static void crate3(Vec p,Vec a,Vec b,Vec c,U col){
 Vec view=Q(.566f,.6f,.566f);
 if(vd(view,a)<0)a=vm(a,-1);
 if(vd(view,b)<0)b=vm(b,-1);
 if(vd(view,c)<0)c=vm(c,-1);
 Vec q=va(p,vm(va(a,va(b,c)),.5f));
 Vec l=vs(q,a),m=vs(q,b),r=vs(q,c);
 panel(q,l,vs(l,b),m,col);panel(q,l,vs(l,c),r,col);panel(q,m,vs(m,c),r,col);
}
static void slab(Vec p,float w,float h,float d,U c){crate3(p,Q(w,0,0),Q(0,h,0),Q(0,0,d),c);}
static Vec local(float x,float y,float z){return va(base,va(vm(AX,x),va(vm(AY,y),vm(AZ,z))));}
static void cube(float x,float y,float z,float w,float h,float d,U c){crate3(local(x,y,z),vm(AX,w),vm(AY,h),vm(AZ,d),c);}
static Vec Y={0,1,0},X={1,0,0},Z={0,0,1};
