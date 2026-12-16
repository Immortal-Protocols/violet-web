// Horizon, a sun of fixed angular diameter and a rolling plane. The ink
// comes from the geometry boundaries. Colors interpolate within each wash.
static inline void object(int id){plate=(U)id<<24;}
static inline U salt(U n){return hash(n*5531u+3299u);}
static float cel(void){return (int)(clocktime*20)*.05f;}
static void clearSky(void){
 float horizon=H*.21f,sunX=W*.351f-cx*zoom*.01f;
 float radius=min(W*.075f,H*.063f),sunY=horizon-(level==3?.01f:2.39f)*radius;
 float ig=1/(radius*radius),slope=convergence();
 for(int y=0;y<H;y++){
  int i=y*W;
  float Y0=y+.5f;
  if(Y0<horizon){
   float fy=Y0/horizon,dy=Y0-sunY;
   U c=blend(paper.zenith,paper.horizon,fy*.38f+fy*fy*.57f);
   for(int x=0;x<W;x++){
    float dx=x-sunX,q=(dx*dx+dy*dy)*ig;
    float clouds=(wash(x*.021f+cx*.12f,y*.023f)-.5f)*12+(wash(x*.007f,y*.017f+13)-.5f)*19;
    float light=58/(1+q*.65f);
    if(!level){
     float a=sq(dx/radius-1.66f)+sq(dy/radius+.96f);
     float b=sq(dx/radius-1.88f)+sq(dy/radius+1.09f);
     float d=sq(dx/radius+.87f)+sq(dy/radius-.52f);
     light+=28*ease(a,.07f,.05f)+111*ease(b,.034f,.018f)+26*ease(d,.069f,.052f);
    }
    U sky=plus(c,clouds+light,clouds+light*.71f,clouds+light*.63f);
    frame[i+x]=blend(sky,paper.sun,ease(q,1.088f,.91f));
    dep[i+x]=-1000;albedo[i+x]=0;
   }
  }else{
   float v=(Y0-H*.615f)/zoom,p=max(.01f,1+v*slope);
   float a=(v/p+cy),step=1/(zoom*p),u=cx-W*.5f*step;
   float air=ease(p,.685f,.01f),edge=sat(.12f+p*.17f);
   U c=blend(paper.dune,paper.air,air*.59f);
   for(int x=0;x<W;x++,u+=step){
    float g=wash(u*.42f,a*.76f),f=wash(u*.88f+53,a*6.1f);
    float d=(g-.4f)*23+(f-.5f)*12;
    if(f>.818f)d-=38*ease(f,.818f,.99f);
    frame[i+x]=plus(c,d*.59f,d,d*.97f);
    dep[i+x]=8192;albedo[i+x]=0;
   }
  }
 }
}
// A narrow tapered stroke on a surface in 3D. The depth check buries
// the far side of a crack or a wire as the camera swings past.
static void trace(Vec a,Vec b,U col,float strength){
 if(shadowPass)return;
 Screen s=project(a),e=project(b);float dx=e.x-s.x,dy=e.y-s.y;
 int n=1+(int)max(absf(dx),absf(dy));
 if(n>1500)return;
 for(int j=0;j<n;j++){
  float t=(float)j/n;
  int x=s.x+t*dx,y=s.y+t*dy;
  if((U)x>=W||(U)y>=H)continue;
  int k=y*W+x;float h=8192+2048*mix(s.h,e.h,t);
  if(dep[k]>h+102||dep[k]<h-238)continue;
  frame[k]=blend(frame[k],col,strength*(.39f+.61f*sn(PI*t)));
 }
}
static void dunes(void){
 // Generate the ridgelines in distant world space with overlapping crests.
 for(int row=0;row<4;row++){
  object(17+row);
  float z=-215+row*57;
  float range=9-row*2.03f;
  Vertex a={0},b={0};
  float fade=.69f-row*.135f;
  U color=blend(paper.dune,paper.air,fade);
  for(int i=-95;i<=95;i++){
   float x=i*range;
   float height=4.99f+range*.32f*sn(x*.104f+row*7.6f)+.35f*sn(x*.227f+row)+.44f*grain(i+row*698);
   float valley=.8f+1.4f*cs(.083f*x+row);
   V pos=inverse(x,z,0);
   Vertex c=paint(lift(pos,height),blend(color,WHITE,.11f*sn(.23f*x)+.15f));
   Vertex d=paint(lift(inverse(x,z+19,0),valley),tone(color,.86f));
   if(i>-95){tri(a,b,c);tri(b,c,d);}
   a=c;b=d;
  }
 }
}
static inline float profile(int layer,int spire){
 const float cliff[]={1.39f,.861f,.699f,.718f,.724f,.594f,.354f,.001f};
 const float lump[]={1,.992f,.947f,.91f,.88f,.651f,.338f,.001f};
 return spire?cliff[layer]:lump[layer];
}
// Tilted, eroded sections with a common fractured silhouette.
static void sandstone(V p,float w,float d,float height,float tilt,int spire,U key){
 const float tiers[]={-.024f,.083f,.278f,.419f,.687f,.914f,.982f,1};
 int n=spire?12:9;
 Vec pts[2][12];Vertex vert[2][12];
 float yaw=grain(key)*TAU;
 int cliff=height>4;
 U base=blend(paper.rock,0xffdec4,.34f*grain(key*17u));
 if(spire)base=blend(base,paper.rockDark,.13f);
 if(cliff)base=blend(base,level==2?0x9291a5:0xb18e7b,.687f);
 float air=haze;
 for(int r=0;r<8;r++){
  float f=tiers[r],rad=profile(r,spire),bulge=(r==3?.075f:0)*spire;
  if(cliff){
   if(r==1)f=.048f;
   if(r==3||r==4)rad+=.19f*(grain(key+333)-.41f);
   if(r==5)rad+=.16f*grain(key+73);
  }
  int ix=r&1;
  for(int j=0;j<n;j++){
   float a=TAU*j/n+yaw+.021f*sn(f*6+j*.22f);
   float offset=grain(key+93*j)-.5f;
   float t=rad*(.903f+offset*.29f+.17f*grain(key+r*21+j))+bulge;
   float hh=f+min(.7f,1.029f-f)*min(1,5*f)*(.096f*offset+.094f*cs(a-.37f)+.043f*(grain(key+j+r*5)-.5f));
   if(cliff&&r>=5)hh+=cs(a+yaw)*(.063f+.055f*grain(key+8485));
   if(cliff&&r==5)hh-=.078f*grain(key+24);
   if(cliff&&r==0)hh=-.029f;
   if(!cliff&&spire)hh+=sn(a)*.097f*f;
   if(cliff&&r==7)hh=.96f;
   float x=p.x+w*(t*cs(a)+tilt*f+.066f*sn(f*5.1f));
   float z=p.z+d*(t*sn(a)-tilt*.61f*f);
   Vec v=Q(x,hh*height,z);pts[ix][j]=v;
   float k=.42f*cs(a)-.53f*sn(a)+.096f*sn(j*4.7f)+.059f*sn(f*6+key%8);
   k+=r>=5?(r-4)*.31f:0;
   float light=.08f+.23f*sat(k+.34f)+.47f*ease(k,-.151f,.086f)+.14f*sat(f);
   if(cliff)light=.26f+.31f*sat(k+.34f)+.19f*ease(k,-.09f,.226f)+.1f*sat(f);
   float bounce=spire?.64f:.234f;
   U c=blend(paper.rockDark,base,sat(light));
   c=blend(c,level==0?0xfe805d:paper.dune,bounce*sq(1-f));
   if(r>=6)c=blend(c,WHITE,.116f+(r==7?.13f:0));
   c=blend(c,paper.air,air);
   vert[ix][j]=paint(v,c);
   if(shadowPass)vert[ix][j]=paint(castpoint(v),0);
  }
  if(r)for(int j=0;j<n;j++){
   int m=(j+1)%n;
   Vertex a=vert[1-ix][j],b=vert[1-ix][m],c=vert[ix][j],e=vert[ix][m];
   tri(a,b,c);tri(b,c,e);
   if(shadowPass||height<.186f||r==7)continue;
   Vec v=pts[1-ix][j],u=pts[ix][j],b1=pts[1-ix][m],b2=pts[ix][m];
   U h=salt(key+r*27+j);
   if((h&7)<1||((j+key)%5==1&&spire))trace(v,u,PEN,.63f-.39f*air);
   if((h%8==3||(!spire&&r==4&&h%2))&&r>1)trace(v,vmix(v,b1,.76f),PEN,.56f);
   if(h%9<2){
    for(int l=0;l<4;l++){
     float z=.05f+l*.109f;
     Vec at=vmix(v,b1,z),to=vmix(u,b2,z+.24f);
     trace(at,vmix(at,to,.153f+.31f*grain(h+l)),PEN,.68f-air*.47f);
    }
   }
  }
 }
}
static void skyline(void){
 dunes();
 static const float ridges[][5]={
  {13.51f,-17,11.21f,2.64f,.34f},{-4.8f,-22,8.21f,1.51f,.23f},
  {5.84f,-17.62f,6.91f,.98f,-.145f},{-10.8f,-12,10.51f,2.63f,.144f},
  {-18.6f,-36,8.53f,1.12f,.73f},{20.42f,-35,7.42f,1.54f,.61f},
  {7.12f,-64,8.61f,2.48f,-.33f},{-5.33f,-52,8.01f,1.44f,.59f},
  {16.21f,-16,8.73f,.97f,-.37f},{-24,-15,11.34f,2.1f,.76f}
 };
 for(int i=0;i<10;i++){
  U h=salt(i+13+level*189);
  const float *r=ridges[i];
  float u=r[0],z=r[1];
  if(level==1){u+=2;z-=26;}
  if(level==3){u-=7;z-=18;}
  if(level==0&&(i==8||i==5||i==6||i==7||i==4))continue;
  V p=inverse(u,z,0);
  float height=r[2],w=r[3];
  if(level==2){w*=2.03f;height*=1.22f;}
  float x=pxh(p,height*.68f);
  if(x<-W*.35f||x>W*1.35f)continue;
  haze=.066f+sat((-z-16)*.023f)*.55f;
  object(25+i);
  sandstone(p,w,w*.92f,height,r[4],1,h);
 }
 haze=0;
}
static void grit(void){
 object(55);
 for(int i=0;i<pebbles;i++){
  Stone s=gravel[i];V p=s.p;
  float z=sy(p.x,0,p.z)-cy;
  if(z>H*.26f/zoom||z<-13)continue;
  float f=zoom*magnify(p,0);
  if(absf(sx(p.x,p.z)-cx)*f>W*.5f+14)continue;
  float x=px(p),y=py(p,0);
  int k=(int)y*W+(int)x;
  if(s.r*f<1.42f){
   if((int)x>=0&&x<W&&y>=0&&y<H&&dep[k]<8200)frame[k]=blend(frame[k],PEN,.21f+.36f*s.lean);
   continue;
  }
  Vec a=lift(p,.005f),b=Q(s.r,0,s.r*(s.lean-.46f)),c=Q(0,0,s.w);
  Vertex top=paint(off(a,Y,s.h),blend(paper.rock,WHITE,.28f));
  Vertex l=paint(vs(a,b),paper.rockDark),r=paint(va(a,b),paper.rock);
  Vertex m=paint(va(a,c),paper.rockDark),n=paint(vs(a,c),paper.rock);
  tri(l,top,m);tri(r,m,top);tri(n,top,l);tri(n,r,top);
 }
}

// Suspended grit follows slow, separate paths above the distant dune.
static void motes(void){
 for(int i=0;i<94;i++){
  float t=cel(),v=grain(i+981);
  float u=grain(3*i+102)+t*(.001f+.004f*v)-cx*.0018f;
  u-=__builtin_floorf(u);
  int x=W*u,y=H*(.011f+.297f*grain(i+17)+.008f*sn(t*.73f+13*i));
  if(x<1||x>=W-1||y<1||y>=H-1)continue;
  int k=x+y*W;
  frame[k]=blend(frame[k],PEN,.34f+v*.436f);
  if(v>.81f){
   frame[k+1]=blend(frame[k+1],PEN,.68f);
   frame[k+W]=blend(frame[k+W],PEN,.41f);
   frame[k+1+W]=blend(frame[k+1+W],WHITE,.71f);
  }
 }
}
