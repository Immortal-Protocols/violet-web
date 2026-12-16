// Interpolate the material coordinates and direct light at the pixel centre.
// These marks belong to a point on the model, including when the fabric
// deforms or the animal turns. No screen-space pattern or texture lookup.
typedef struct {S p; float u,v,l;} Sample;
static Sample sample3(V p,float u,float t,float l){
 return (Sample){project(p),u,t,l};
}
enum {BASALT,PLATE,HEM,INNER};
static U shroud[16],scaleInk[16],stoneInk[16];
static void pigments(void){
 for(int i=0;i<16;i++){
  float k=i/15.f;
  scaleInk[i]=tint(rock[i*8],sand[i*8],.09f+.31f*ss(8,15,i));
  stoneInk[i]=tint(rock[i*8],sand[i*8],.03f+.15f*ss(11,15,i));
  int at=(i*7+11)*clothLux;
  shroud[i]=tint(rock[at],sand[at],.24f+.38f*k);
 }
}
static inline U surface(int style,float u,float w,float light,float z){
 U *palette=stoneInk;
 float level=light;
 if(style==BASALT){
  // Split beds: one bias for each vertical fracture, and a continuous,
  // shallower fault line across adjacent faces.
  float skew=u*3.18f+.28f*w;
  float crack=noise(skew,w*.63f);
  float bedding=w*3.21f+.41f*crack+.23f*sine(w*1.3f+u*.73f);
  float plane=noise(u*2.6f,fl(bedding)+37.74f);
  float chip=noise(14*u+1.2f*w,12*w+plane);
  float e=fract(bedding+.15f*chip);
  level+=33*(crack-.49f)+27*(plane-.5f)+5*(chip-.5f);
  if(e<.10f&&plane<.7f)level-=13;
  if(e>.89f&&plane>.38f)level+=10+15*ss(32,91,light);
  if(absf(crack-.31f)<.039f&&chip<.67f)level-=17;
  if(crack<.22f)level-=11;
 }else if(style==PLATE){
  palette=scaleInk;
  // Closely spaced ridges fan out from the mouth. Their transverse
  // sutures follow the irregular margins of the overlapping plates.
  float scar=noise(u*1.94f,w*1.1f);
  float groove=u*5+.62f*scar+.24f*sine(w*2+u);
  float line=noise(groove,w*1.78f);
  float chip=noise(groove*2.78f,w*6.3f+scar);
  float s=fract(w+.13f*(scar-.5f)+.048f*line);
  float band=fract(3*s+.16f*chip);
  float facet=ss(0,.39f,s)*ss(1,.64f,s);
  level+=(scar-.50f)*21+(line-.47f)*17+(chip-.5f)*6;
  level+=facet*8;
  if(s<.14f)level-=36;
  if(s>.82f)level+=s>.95f?-13:6+16*ss(.2f,.76f,line);
  if(line<.26f)level-=26;
  if(band>.86f&&chip>.46f)level+=15;
  if(chip>.77f&&line>.44f)level+=15;
  if(line<.24f&&s<.23f)level*=.51f;
 }else if(style==HEM){
  palette=shroud;
  float crease=u*5.12f+w*.46f+.23f*sine(3*w+u);
  float f=sine(crease);
  float wear=noise(11*u,19*w);
  level+=f*14+(wear-.5f)*5+13*sine(crease*.46f-w*1.5f)+7;
  if(f<-.68f)level-=10;
  if(u<.25f||u>7.72f)level+=18;
  // The brick-red warp and narrow gold piping follow the individual
  // cloth panels, including when the lower edge turns back on itself.
  float hem=w+.004f*(wear-.5f);
  float repeat=absf(fract(u*1.4f)-.5f);
  if(hem>.817f&&hem<.944f){
   if(hem<.835f||hem>.926f||absf(hem-.88f)*9+repeat<.258f)level+=16;
   else{
    return rock[(int)clamp(level*clothLux*.57f,0,90)];
   }
  }else if(hem>.954f)level+=11;
  return palette[(int)clamp(level*.125f,0,15)];
 }else{
  palette=scaleInk;
  float groove=noise(u*5,w*3);
  level+=groove*19-14;
 }
 return haze(palette[(int)clamp(level*.125f,0,15)],z);
}
static inline Sample invZ(Sample a){
 float f=1.f/a.p.z;
 return (Sample){{a.p.x,a.p.y,f},a.u*f,a.v*f,a.l*f};
}
static inline V values(Sample a){return v(a.u,a.v,a.l);}
static void skinTri(Sample t,Sample u,Sample w,int style){
 if(minf(t.p.z,minf(u.p.z,w.p.z))<.085f)return;
 if(t.p.y>u.p.y){Sample h=t;t=u;u=h;}if(u.p.y>w.p.y){Sample h=u;u=w;w=h;}if(t.p.y>u.p.y){Sample h=t;t=u;u=h;}
 int lo=maxf(0,fl(t.p.y+.5f)),hi=minf(H,fl(w.p.y+.5f));
 if(lo>=hi||maxf(t.p.x,maxf(u.p.x,w.p.x))<0||minf(t.p.x,minf(u.p.x,w.p.x))>W)return;
 t=invZ(t);u=invZ(u);w=invZ(w);
 S a=t.p,b=u.p,c=w.p;
 float abx=b.x-a.x,aby=b.y-a.y,acx=c.x-a.x,acy=c.y-a.y;
 float area=abx*acy-acx*aby;if(absf(area)<.0001f)return;
 float inv=1.f/area;
 float dx=((b.z-a.z)*acy-(c.z-a.z)*aby)*inv,dy=(abx*(c.z-a.z)-acx*(b.z-a.z))*inv;
 V base=values(t),ab=sub(values(u),base),ac=sub(values(w),base);
 V tx=mul(sub(mul(ab,acy),mul(ac,aby)),inv),ty=mul(sub(mul(ac,abx),mul(ab,acx)),inv);
 float l=acx/acy,m=abx/maxf(aby,.00001f),n=(c.x-b.x)/maxf(c.y-b.y,.00001f);
 for(int y=lo;y<hi;y++){
  float yy=y+.5f,s=a.x+l*(yy-a.y),q=yy<b.y?a.x+m*(yy-a.y):b.x+n*(yy-b.y);
  int start=maxf(0,fl(minf(s,q)+.5f)),end=minf(W,fl(maxf(s,q)+.5f));
  float z=a.z+dy*(yy-a.y)+dx*(start+.5f-a.x);
  V point=add(base,add(mul(ty,yy-a.y),mul(tx,start+.5f-a.x)));
  int k=y*W+start;
  for(int x=start;x<end;x++,k++,z+=dx,point=add(point,tx)){
   if(z*dep[k]<=1)continue;
   float d=1.f/z;
   pix[k]=surface(style,point.x*d,point.y*d,point.z*d,d);
   dep[k]=d;
  }
 }
}
static void skin(Sample a,Sample b,Sample c,Sample d,int style){
 skinTri(a,b,c,style);skinTri(c,d,a,style);
}
