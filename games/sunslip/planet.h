// Height samples follow the view frustum. Farthest samples are separated by
// hundreds of metres, pebbles at the eye by a few centimetres.
static float dusk,alpine,heat,worldZ,lightSea;
static U soil,skyTop,skyFoot,farSoil,sandLight,haze;
static U weather(U a,U b,U c,U d){
 return blend(blend(blend(a,b,dusk),c,alpine),d,heat);
}
static void season(void){
 int title=state()==TITLE;
 worldZ=ship.p.z;
 alpine=fold(worldZ);heat=flare(worldZ);
 dusk=title?.11f+.105f*sn(stageTime*.39f-1):ramp(530,2360,worldZ)*ramp(4210,2830,worldZ);
 lightSea=alpine;
 skyTop=weather(0xded7fa,0x576994,0xa6bec1,0x89a4b7);
 skyFoot=weather(0xffe2d8,0xab8aa9,0xffffef,0xf9d7c1);
 farSoil=weather(0xa6a0a9,0x698797,0xa6ac8e,0xad8987);
 soil=weather(0x8e8f79,0x27856f,0x394630,0xb7886e);
 sandLight=weather(0x939fa6,0x5abba0,0x939f77,0xd2ac8f);
 haze=weather(0xc5b7cc,0x878eb3,0xe9eee4,0xe0c5b9);
}
static float skyX(float angle0){return cx+focus*angle0;}
static void sky(void){
 float solar=state()==TITLE?.255f+.092f*sn(stageTime*.52f):-.19f-yawCam*.84f+.068f*sn(worldZ*.00072f);
 float sx=skyX(solar);
 float rad=min(W*.167f,H*.118f)*(1+.17f*heat);
 float sy=hz+twist*(sx-cx)-rad*(.21f+.4f*heat);
 float motion=state()==TITLE?0:yawCam;
 U mid=weather(0xf5dff8,0x8380a7,0xf6f8eb,0xcccad0);
 loop(y,H){
  float d=y/max(1,hz);
  U col=blend(blend(skyTop,mid,ramp(-.1f,.94f,d)),skyFoot,ramp(.68f,1.025f,d));
  int a=y*W;loop(x,W){page[a+x]=col;depth[a+x]=0;}
 }
 if(alpine<.98f){
  int stars=W*H>800000?560:320;
  loop(i,stars){
   float m=rand01(4367+i)*1.5f-.25f-motion*focus/W;
   m-=1.5f*fl((m+.25f)/1.5f);
   float x=m*W,y=(rand01(i+243)*.795f-.07f)*H+(x-cx)*twist;
   if((state()==TITLE&&absf(x-cx)<W*.263f&&absf(y-H*(wide?.36f:.316f))<unit*14)||y>hz+(x-cx)*twist||x<0||x>W||sq(x-sx)+sq(y-sy)<sq(rad*1.02f))continue;
   float s=rand01(i+7214),r=sq(s)*1.75f*inkWidth;
   float glow=.5f+.5f*sn(1.73f*clockT+i*17.73f);
   U ink=blend(0x3a3749,0xfff8d6,dusk*.47f);
   if(s>.895f){
    U gold=blend(0xfff3d3,0xffbf86,glow);
    ball((P){x,y,.000001f},r,r,blend(gold,skyTop,alpine),blend(ink,skyTop,alpine),.56f*inkWidth);
    if(s>.98f)line((P){x-r*2,y,.000001f},(P){x+r*2,y,.000001f},0xfffbd6,.8f,.87f*sq(glow)*(1-alpine));
   }else dab(ri(x),ri(y),0,ink,(1-alpine)*(.22f+.52f*s));
  }
  for(int i=0;i<4;i++){
   float a=clockT*.094f+i*.307f;
   float t=a-fl(a);
   float x=W*(.97f-.38f*t+signedRand(fl(a)+i)*.38f)-motion*focus,y=H*(.047f+.22f*t+.13f*signedRand(i*705+82));
   float k=sn(t*PI)*(1-alpine);
   line((P){x,y,.000006f},(P){x+W*.148f*k,y-H*.069f*k,.000006f},pen,.69f*inkWidth,.69f*k);
   line((P){x,y-1,.000006f},(P){x+W*.083f*k,y-H*.039f*k-1,.000006f},0xffeab3,inkWidth,k);
  }
 }
 U sc=weather(0xff7f8b,0xd7bbc2,0xffffdd,0xff9754);
 if(sx+rad>=0&&sx-rad<W){
  ball((P){sx,sy,.000012f},rad,rad,sc,blend(0x443140,sc,alpine),inkWidth*.91f);
  if(dusk>.15f)ball((P){sx-rad*.156f,sy+rad*.04f,.000013f},rad*.987f,rad*.978f,blend(sc,mid,ramp(.15f,.96f,dusk)),0,0);
 }
 // Multiple folded ranges. Sky-facing edges keep the width of a pen nib.
 loop(k,3){
  float prev=0;U land0=blend(haze,farSoil,.28f+k*.27f);
  for(int x=0;x<W;x++){
   float a=(x-cx)/focus+motion+worldZ*.000029f+k*9;
   float n=noise(a*5,5.7f*k+1)+.29f*noise(a*18,k*.3f)+.09f*noise(a*65,k+11);
   float ht=(.039f+.027f*n-.012f*k)+alpine*(.132f+.065f*n)+heat*(.032f+.046f*n);
   float y=hz+twist*(x-cx)-ht*H;
   U sel=blend(land0,sandLight,(.32f+.31f*n)*alpine);
   for(int j=max(0,ri(y));j<min(H,hz+twist*(x-cx)+H*.225f);j++)paint(x,j,.00004f+.00001f*k,sel);
   if(x)line((P){x-1,prev,.00004f+.00001f*k},(P){x,y,.00004f+.00001f*k},pen,.76f*inkWidth,(.38f+.1f*k)*(1-alpine*.86f));
   prev=y;
  }
 }
}
typedef struct {float y,z;U dye;} Bank;
static Bank roof[MAXW];
static void land(void){
 loop(x,W){roof[x]=(Bank){H,1,soil};}
 // A polar strip is interpolated across short spans. Height and paint
 // share the same samples so hatching doesn't swim over the ridges.
 float prevZ=1;
 for(float z=1.8f;z<3920;z+=.195f+z*.058f){
  V mid=along(cam,look,z);
  int gap=z<20?24:z<130?14:z<520?8:5;
  float lastY=0,lum=0;
  float fog=ramp(120,1100,z),veil=ramp(730,3620,z);
  float f=focus/z;
  float vf=ramp(52,210,z);
  U base=blend(blend(soil,sandLight,vf*.76f),farSoil,fog);
  U lee=weather(0x676979,0x105762,0x32402e,0x784c54);
  U lit=weather(0xc7b392,0x6bcdb2,0xd7d6a6,0xf9c893);
  for(int i=0;i<W+gap;i+=gap){
   V p=along(mid,axis,(i-cx)/f);
   float h=terrain(p.x,p.z);
   float alt=hz+(i-cx)*twist+(cam.y-h)*f;
   float s=bounded(3*(terrain(p.x+2.1f,p.z+.7f)-h)*.38f,-1,1);
   float l=s*(.42f+alpine*.46f)+.21f*sn(p.x*.05f+h*.2f+p.z*.009f)+.12f*sn(p.x*.014f-p.z*.025f);
   if(i){
    for(int x=i-gap;x<min(i,W);x++){
     float t=(x-i+gap)/(float)gap,y=mix(lastY,alt,t);
     Bank b=roof[x];
     float shade=mix(lum,l,t);
     if(alpine>.32f)shade=mix(shade,fl(shade*4)*.25f,alpine*.54f);
     if(b.y>y&&y<H+.6f){
      U c=shade<0?blend(base,lee,-shade*(.48f+.47f*alpine)):blend(base,lit,shade*(.37f+.46f*alpine));
      c=blend(c,haze,.55f*veil);
      if(alpine>.01f)c=blend(c,0xe2e6cc,alpine*.57f*ramp(75,398,z));
      int top=max(0,ri(y)),end=min(H,ri(b.y));
      float v0=1/z,dz=1/prevZ-v0;
      float dv=1/(b.y-y+.001f);
      for(int j=top;j<end;j++){
       float a=sat((j-y)*dv);
       int q=j*W+x;
       page[q]=blend(c,b.dye,a);depth[q]=v0+dz*a;
      }
      if(b.z*1.31f<prevZ&&b.y<H){
       int y0=ri(b.y);
       dab(x,y0,1/b.z*1.007f,pen,.89f-.56f*alpine);
       if(inkWidth>1.28f)dab(x,y0+1,1/b.z*1.03f,pen,.44f-.3f*alpine);
      }
      roof[x]=(Bank){y,z,c};
     }
    }
   }
   lastY=alt;lum=l;
  }
  prevZ=z;
 }
 loop(x,W){Bank b=roof[x];if(b.y>=1&&b.y<H)dab(x,ri(b.y),1/b.z*1.065f,pen,(1-.82f*alpine)*.7f);}
}
static void rubble(void){
 // Isolated angular chips and clusters of dry ink slashes on the surface.
 int iz=fl(cam.z/6),ix=fl(cam.x/6);
 for(int j=-14;j<=24;j++)for(int i=-23;i<=23;i++){
  float x=(ix+i)*6,z=(iz+j)*6;
  V ray=sub(v(x,0,z),cam);
  float dist=dot(ray,look);
  if(dist< -9||dist>131||absf(dot(ray,axis))>dist*(cx/focus)+10)continue;
  U key=(ix+i)*733451u+(iz+j)*373u;
  float field=rand01(key);
  int count=dist<27?14:dist<59?6:3;
  loop(n,count){
   U s=key+n*8771;
   V a=ground(x+rand01(s+99)*6,z+rand01(s+91)*6);
   P q=project(a);if(q.z<=0||q.x<0||q.x>=W||q.y<0||q.y>=H)continue;
   float sc=focus*q.z,sz=rand01(s+12),radius=.014f+sq(sq(sz))*.167f;
   q.z*=1.026f;
   float weight=ramp(135,54,dist),r=radius*sc;
   int strip=sz<.77f||n>5;
   if(alpine>.6f||strip){
    float length=.027f+rand01(s+4)*.12f;
    V tail=along(a,norm(v(ship.vx,0,ship.speed)),-length*(1+alpine*6+ship.thrust));
    P w=project(tail);w.z*=1.025f;
    line(q,w,sz>.86f?0xffdb9d:0x282432,inkWidth*min(1.24f,.49f+r*.11f),weight*(.5f+field*.35f));
   }else if(r>.9f&&dist<57){
    float h=max(1,.37f*r);
    float tilt=.54f*signedRand(s+341);
    P a0={q.x-r,q.y-tilt*h,q.z},b={q.x-r*.33f,q.y-h,q.z},c={q.x+r,q.y+tilt*h,q.z},d={q.x+r*.14f,q.y+.5f*h,q.z};
    U tan=blend(soil,0xffc58c,field*.59f);
    fill(a0,b,c,tan);fill(a0,c,d,tan);
    line(a0,b,pen,.68f*inkWidth,.84f);line(b,c,pen,.71f*inkWidth,.85f);line(d,c,pen,.73f*inkWidth,.84f);
    line(d,a0,pen,.52f*inkWidth,.71f);
   }else dab(ri(q.x),ri(q.y),q.z,pen,weight*.76f);
  }
 }
}
// Aerolith ribs and signal bollards. The two sloping red faces of
// each timing gate point into its scoring gap.
static void post(V anchor,float w,float h,float lean,int gate,int lit){
 V a=anchor;a.y-=.14f*h;
 P p=project(a);
 if(p.z<=0||p.x<-focus*p.z*(w+absf(lean))-4||p.x>W+focus*p.z*(w+absf(lean))+4)return;
 float fog=ramp(80,gate?860:1730,1/p.z);
 float wt=min(1,focus*p.z*w*.34f)*(1-.53f*fog);
 U edge=blend(pen,farSoil,fog*.95f);
 U wall=blend(weather(0x656682,0x22465f,0x49543e,0x654d54),haze,fog*.71f);
 U skin=blend(weather(0x99a0ae,0x679495,0xa89f87,0xad8974),haze,fog*.83f);
 U bright=blend(0xffedc8,farSoil,.6f*fog);
 V offset=v(lean,h*1.14f,0);
 V b=add(a,v(w,0,0)),c=add(a,v(-w,0,0));
 V d=add(c,offset),e=add(b,offset);
 d.x+=w*.28f;e.x-=w*.29f;e.y+=w*.43f;
 V da=add(d,v(0,0,w)),ea=add(e,v(0,0,w));
 rim4(d,e,ea,da,skin,edge,wt);
 rim4(b,e,ea,add(b,v(0,0,w)),skin,edge,wt);
 rim4(c,d,da,add(c,v(0,0,w)),wall,edge,wt);
 rim4(c,b,e,d,wall,edge,wt);
 if(!gate)return;
 U trim=lit?0xff2e37:0xf2845e;
 V a0=between(c,d,.83f),a1=between(b,e,.83f);
 rim4(a0,a1,e,d,trim,edge,wt*.74f);
 V tip=add(between(a0,e,.44f),v(-gate*w*2.8f,0,-.17f));
 V p0=gate>0?a0:a1,p1=gate>0?d:e;
 fill(project(p0),project(p1),project(tip),trim);
 seam(tip,p0,edge,wt);seam(p1,tip,edge,wt);
 if(focus*p.z*w>.87f){
  seam(between(d,e,.09f),between(d,e,.91f),bright,wt*1.13f);
  V l0=between(c,b,.51f),l1=between(d,e,.51f);
  seam(between(l0,l1,.17f),between(l0,l1,.77f),bright,wt*.92f);
  for(int i=0;i<3;i++){
   float t=.204f+i*.067f;
   seam(between(c,d,t),between(b,e,t),i==0?trim:edge,wt*1.08f);
  }
  seam(between(c,d,.795f),between(b,e,.795f),edge,wt);
 }
}
static void arches(int s,float z){
 float x=(198+138*rand01(fl(z)))*s;
 V a=ground(x,z);
 float h=a.y+89;
 for(int i=-3;i<=3;i++){
  float len=75;
  float zi=z+len*i;
  V last={0},top={0};
  for(int j=0;j<=16;j++){
   float ang=PI*j/16;
   V p=v(x,h-54+44*sn(ang),zi-cs(ang)*34);
   V q=v(x,h,p.z);
   if(j){
    quad(last,p,q,top,blend(farSoil,soil,.28f));seam(last,p,pen,.68f);seam(q,top,pen,.72f);
   }
   top=q;last=p;
  }
  V b=ground(x,zi+37.5f);
  if(h>b.y)post(b,4.2f,h-b.y,0,0,0);
 }
}
static void course(void){
 int title=state()==TITLE;
 int seedZ=fl(cam.z/108);
 for(int i=seedZ-10;i<=seedZ+13;i++){
  loop(j,2){
   int s=j?1:-1;U m=i*117+j*33;
   float x=s*(129+rand01(m+7)*210);
   float z=i*108+rand01(m+10)*71;
   V p=ground(x,z);
   if(dot(sub(p,cam),look)<140||rand01(m+8)<.795f)continue;
   float h=(23+rand01(m+9)*85)*(title?.63f:1);
   post(p,h*.052f,h,h*(.31f*signedRand(m+5)),0,0);
  }
 }
 if(!title&&worldZ>80&&worldZ<2560){
  arches(1,1940);
 }
 if(title)return;
 for(int i=max(0,ship.next-1);i<min(ship.next+3,NG);i++){
  int goal=i==NG-1;
  float x=gateX(i),z=gateZ(i),w=span(i);
  if(z<cam.z+2||z>cam.z+1010)continue;
  for(int s=-1;s<=1;s+=2){
   V a=ground(x+s*w,z);
   post(a,goal?4.3f:2.05f,goal?32:17.2f,goal?0:2.9f*s,s,i==ship.next);
   if(z-cam.z<330){
    for(int l=0;l<4;l++){
     float tx=x+s*(w+2-l*.81f);
     V p=ground(tx,z-14-14*l);
     post(p,.41f,1.56f,.25f*s,s,1);
    }
   }
  }
  if(goal){
   float y=terrain(x,z)+26;
   for(int k=0;k<24;k++)loop(j,2){
    V p=v(x-w+k*w/12,y+j*4,z);
    quad(p,add(p,v(w/12,0,0)),add(p,v(w/12,4,0)),add(p,v(0,4,0)),(k+j)%2?pen:0xffefda);
   }
  }
 }
}
// Billows are lit in volume. Depth sorting the individual lobes gives
// scalloped silhouettes without an outline around every adjoining sphere.
static void nimbus(V a,float radius,float aspect,int fire,float luminous){
 P p=project(a);if(p.z<0||p.z>1.f/(radius*1.28f))return;
 float rx=focus*radius*p.z,ry=rx*aspect;
 if(p.x+rx<0||p.x-rx>=W||p.y+ry<0||p.y-ry>=H||rx<1)return;
 float iz=p.z,rz=radius*iz*iz;
 int top=max(0,ri(p.y-ry)),bottom=min(H-1,ri(p.y+ry));
 U c0=fire?0x94504a:0xadb8a1,c1=fire?0xd67243:0xcfdac8,c2=fire?0xffb465:0xe8ecdb,c3=fire?0xffdec0:0xf8f9ec,c4=fire?0xfff5e3:0xfffffb;
 float light=sat(luminous);
 U white0=blend(0xecf0dd,0xffffff,light);
 c0=blend(c0,c2,light);c1=blend(c1,c3,light);c2=blend(c2,c4,light);
 for(int y=top;y<=bottom;y++){
  float b=(p.y-y)/ry;
  float clip0=max(0,1-b*b),r=rx*root(clip0);
  int l=max(0,ri(p.x-r)),hi=min(W-1,ri(p.x+r));
  for(int x=l;x<=hi;x++){
   int ix=y*W+x;
   float u=(x-p.x)/rx;
   float h=root(max(0,clip0-u*u));
   float z=iz+rz*h;
   if(depth[ix]>z)continue;
   float d=.26f*u+.54f*b+.22f*h+.44f*luminous;
   if(!fire)d+=.39f*b+.18f*h;
   float s=(h*h)*rx;
   U c=d<-.87f?c0:d<-.48f?c1:d<-.21f?c2:d<.36f?c3:c4;
   if(!fire){

    if(b<-.06f&&d<.14f)c=blend(c,white0,.40f);
    else c=blend(c,white0,.82f);
   }
   if(fire){
    if(s<1.36f*inkWidth)c=blend(0x503b46,c,.29f);
    else if(d<-.38f&&s<rx*.22f&&((x+y*2)%7==0))c=c0;
   }
   depth[ix]=z;page[ix]=c|0xff000000;
  }
 }
}
static void clouds(void){
 if(alpine>.002f){
  for(int k=0;k<3;k++){
   float distance=1660-k*543;
   float stride=k==0?410:k==1?284:165;
   int first=fl(cam.z/stride);
   for(int i=first-6;i<first+11;i++)for(int side0=-1;side0<=1;side0+=2){
    U key=131*i+side0*763u+k*83219;
    float x=(distance*.53f+signedRand(key+3)*stride*.54f)*side0;
    float z=(i+rand01(key+7))*stride;
    if(k==0&&i>=first+3)x*=.53f;
    float top=k==0?300:k==1?92:20;
    if(rand01(key+819)<(k==1?.49f:.22f))continue;
    float h=top+stride*(signedRand(key+8)*.26f)-(1-alpine)*500;
    V o=v(x,h,z);
    if(dot(look,sub(o,cam))<stride*.65f)continue;
    float l=k==0?.84f:k==1?.5f:.12f;
    for(int j=0;j<11;j++){
     U id=key+1311*j;
     float q=j/10.f;
     float r=(.071f+.068f*rand01(id+1)+.084f*sn(PI*q))*stride;
     V p=add(o,v((q-.5f)*stride*1.23f,stride*(sn(q*PI)*.082f+.039f*signedRand(id-1)),stride*.25f*signedRand(id+2)));
     nimbus(p,r,.76f,0,l);
     if(k>0)nimbus(add(p,v(r*.8f,-r*.32f,r*.21f)),r*.59f,.84f,0,l+.1f);
    }
   }
  }
 }
 if(heat>.04f){
  // Eruptions well beyond the timing pylons.
  int b=fl(cam.z/318);
  for(int i=b;i<=b+5;i++){
   int side0=i%2?1:-1;
   V p=ground((201+rand01(i)*106)*side0,i*318.f);
   float time=clockT*.137f+i*.418f;
   time-=fl(time);
   float h=ramp(.0f,.42f,time)*ramp(.99f,.63f,time)*heat;
   if(h<.01f||i%2==0)continue;
   p.y+=h*95;
   for(int j=0;j<19;j++){
    float ang=TAU*j/19;
    float r=h*(61+6*sn(j*1.3f+i));
    nimbus(add(p,v(cs(ang)*r,sn(ang)*r,0)),h*(21+rand01(j)*12),1.19f,1,-.51f);
   }
   for(int s=-1;s<=1;s+=2)for(int j=0;j<=12;j++){
    float q=j/12.f;
    V d=add(p,v(h*(94+48*rand01(i*s))*s*q,h*(-50+66*sn((1.25f+.36f*s)*q)-q*q*(37+18*s)+signedRand(j*s+31)*6),-43+q*10));
    nimbus(d,h*(23-14*q+signedRand(j)*6),.82f,1,1.37f-q);
    if(j>4)nimbus(add(d,v(0,q*45,3)),h*6,.83f,1,.38f);
   }
   for(int j=0;j<=9;j++)nimbus(add(p,v(signedRand(i*94+j)*19,h*(-33-j*10),-15)),h*(33+signedRand(j)*12),1,1,.68f);
  }
 }
}
