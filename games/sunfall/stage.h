static int onstage(V p,float rad){
 float z=sy(p.x,0,p.z)-cy;
 if(z-rad*.6f>H*.265f/zoom+1.3f||z<-15-rad)return 0;
 return absf(sx(p.x,p.z)-cx)<(W*.5f/zoom)*(1-z*convergence())+rad+1.6f;
}
static void basis(Vec p,int v){
 AX=v?Z:X;AY=Y;AZ=v?X:Z;base=p;
}
static void battery(V p,float r,float h,U c){
 Vec o=lift(p,0);
 Ring cell[]={{o,r*.83f,r*.83f,PEN},{off(o,Y,.141f*h),r,r,COAL},
 {off(o,Y,.201f*h),r,r,c},{off(o,Y,.746f*h),r,r,c},
 {off(o,Y,.771f*h),r*1.024f,r*1.024f,PEN},{off(o,Y,.825f*h),r,r,COAL},
 {off(o,Y,.85f*h),r,r,c},{off(o,Y,h),r*.92f,r*.92f,c},
 {off(o,Y,h*1.018f),.001f,.001f,c}};
 LOFT(cell,X,12);
 if(shadowPass)return;
 oval(off(o,Y,h*1.02f),Y,X,r*.51f,.038f,r*.51f,COAL);
 slab(off(o,Y,h*1.053f),r*.62f,.041f,r*.544f,0xf0b351);
}
static void module(float w,float d,float h,U c,int details){
 cube(0,h*.39f,0,w,h*.77f,d,COAL);
 cube(0,h*.55f,0,w*1.008f,h*.74f,d*1.008f,c);
 cube(0,h*.941f,0,w*.957f,h*.086f,d*.955f,c);
 if(shadowPass)return;
 cube(0,h*.999f,0,w*.66f,h*.033f,d*.747f,0x6c5150);
 cube(0,h*1.02f,0,w*.603f,h*.02f,d*.63f,c);
 for(int j=-1;j<=1;j+=2){
  cube(w*.406f*j,h*.516f,d*.507f,.063f,h*.747f,.057f,PEN);
  cube(w*.406f*j,h*.486f,d*.532f,.078f,h*.116f,.046f,0xffcc81);
  cube(w*.418f*j,h*.919f,0,w*.061f,h*.192f,d*1.028f,0x574251);
 }
 cube(0,h*.58f,d*.514f,w*.54f,h*.319f,.064f,COAL);
 for(int i=-1;i<=1;i++)cube(0,h*(.58f+i*.083f),d*.559f,w*.456f,h*.027f,.021f,0x927259);
 for(int j=-1;j<=1;j+=2){
  cube(.465f*w*j,.59f*h,0,.126f*w,.45f*h,d*.62f,COAL);
  cube(.497f*w*j,.561f*h,0,.08f*w,.37f*h,d*.57f,0xbd8642);
  for(int q=-1;q<=1;q++){
   cube(.551f*w*j,(.561f+q*.09f)*h,0,.045f*w,.043f*h,d*.42f,PEN);
   cube(j*w*.348f,h*(.34f+q*.023f),d*.518f,w*.043f,h*.013f,.026f,COAL);
  }
  cube(w*.19f*j,h*1.042f,d*.249f,.047f,.04f,.14f,PEN);
  cube(w*.31f*j,h*.11f,d*.39f,.166f,.12f,.192f,0x302931);
 }
 if(details){
  for(int j=-2;j<=2;j++)cube(.002f+w*.092f*j,h*1.046f,0,w*.062f,h*.046f,d*.53f,0x3f3139);

  for(int j=-1;j<=1;j++)cube(w*.541f,h*(.562f+j*.118f),0,w*.06f,h*.052f,d*.45f,0xe6e1bf);
  cube(-w*.12f,h*.31f,d*.525f,w*.18f,.066f,.041f,LIT|0xf9e7ac);
 }
}
static void gate3(int i){
 float x=cabinX[i];if(x<0)return;
 int moving=mode==UP&&i!=arriving;
 float opening=moving?openGate:i?openGate:1-ease(chapter,0,.5f);
 float flat=moving?drop:0;
 basis(Q(x,0,1.32f),0);
 cube(0,.015f,0,2.79f,.045f,2.18f,0x7d6865);
 cube(0,1.156f,-1.13f,2.62f,2.316f,.141f,0x3b3042);
 cube(0,2.456f,0,2.97f,.171f,2.412f,0x9c7262);
 cube(0,2.582f,0,2.51f,.105f,2.13f,0xf5bd75);
 cube(0,2.621f,0,1.91f,.141f,1.214f,COAL);
 for(int n=0;n<11;n++)cube(.15f*(n-5),2.716f,0,.058f,.072f,.918f,0xa0765a);
 for(int j=-1;j<=1;j+=2){
  cube(j*1.327f,1.19f,0,.143f,2.38f,2.24f,0xc88f62);
  cube(j*1.317f,1.19f,1.1f,.207f,2.54f,.221f,COAL);
  cube(j*1.317f,1.68f,1.234f,.108f,.619f,.071f,LIT|(liftReady()&&i?0x94fffd:0xfa5635));
  if(opening<.99f){
   float w=1.198f*(1-opening);
   cube(j*(1.196f-.5f*w),1.16f,1.076f,w,2.32f,.109f,0x66576a);
   cube(j*(1.196f-.5f*w),1.207f,1.14f,w*.78f,1.51f,.067f,0xe6994a);
   cube(j*(1.196f-.5f*w),1.367f,1.202f,w*.76f,.147f,.06f,PEN);
  }
 }
 for(int k=-6;k<=6;k++)cube(k*.191f,.055f,1.261f,.106f,.062f,.36f,k&1?0xffc539:PEN);
}
static void settlement(void){
 for(int i=0;i<nr;i++){
  Rect r=obs[i];float w=r.r-r.l,d=r.b-r.t;
  V p=P((r.l+r.r)*.5f,(r.t+r.b)*.5f);
  int v=d>w;
  float span=max(d,w),thick=min(d,w);
  U key=salt(17*i+1);
  int k=prop[i];
  if(k==DOCK||(!level&&p.x>23&&p.z>15&&k!=RIM))continue;
  if(!onstage(p,span))continue;
  basis(lift(p,0),v);object(60+i%134);
  float back=sy(p.x,0,p.z)-sy(me.p.x,0,me.p.z);
  float ht=1-.52f*ease(back,-.041f,.828f);
  haze=.42f*ease(-back,2,10);
  float h=(r.solid?1.26f:.81f)*ht;
  U rust=key%2?0xd0693b:0xe7b675;
  if(k==RIM||k==SPINE){
   int n=(int)(span/(k==RIM?1.12f:1.41f)+.64f);if(n<1)n=1;
   float step=span/n;
   for(int j=0;j<n;j++){
    float m=-span*.5f+(j+.5f)*step;
    V c=flat(local(m,0,0));if(!onstage(c,step))continue;
    U h0=salt(key+j*4);
    float b=sy(c.x,0,c.z)-sy(me.p.x,0,me.p.z);
    float top=k==RIM?.108f+.281f*grain(h0):(.931f+.573f*grain(h0))*(1-.57f*ease(b,.02f,.94f));
    if(k==RIM){
     if(grain(h0+71)<.32f)continue;
     float f=step*(.16f+.52f*grain(h0+281));
     c=flat(local(m+step*(.36f-grain(h0+444)*.6f),0,.123f*sn(j*52)));
     sandstone(c,v?.29f:f,v?f:.287f,top,.17f,0,h0);
     for(int a=0;a<3;a++){
      V e=flat(local(m+step*(.55f-grain(h0+777+a)),0,.55f-grain(h0+211+a)));
      float r=.086f+.17f*grain(h0+a*137);
      sandstone(e,r,r*.89f,r*.48f,.03f,0,h0+a*281);
     }
     continue;
    }
    if(k==SPINE&&level==0&&r.t>11&&r.t<12)top*=.812f;

    float a=step*(.63f+.19f*grain(h0+3)),z=(k==RIM?.194f:.352f)+.216f*grain(h0+914);
    object(62+(j+i*11)%121);
    sandstone(c,v?z:a,v?a:z,top,.28f*sn(5*j),k!=RIM&&h0%3==1,h0);
    if(!shadowPass&&k==SPINE){
     V rock=flat(local(m-step*.31f,0,.281f));
     sandstone(rock,.32f,.339f,top*.28f,.09f,0,h0+17);
    }
   }
  }else if(k==POST||k==TUBE){
   for(int j=0;j<3;j++)taper(local(-span*.5f,.19f+j*.16f,0),local(span*.5f,.19f+j*.16f,0),.08f,.08f,j==1?COAL:0xdd8b49);
  }else if(k==SLAB){
   sandstone(p,w*.57f,d*.57f,h*.83f,.29f,0,key);
   sandstone(add(p,P(w*.31f,d*.23f)),w*.33f,d*.347f,h*.47f,-.19f,0,key+91);
  }else if(k==ROUND)battery(p,span*.471f,h*1.036f,rust);
  else if(k==TOWER){
   battery(p,.427f,h*.87f,rust);
   taper(local(0,.55f,0),local(0,3.78f*ht,0),.095f,.031f,COAL);
   for(int j=0;j<5;j++)cube(0,(j*.22f+2.4f)*ht,0,1-.15f*j,.035f,.039f,COAL);
   cube(.364f,2.196f*ht,0,.72f,.285f,.026f,LIT|EMBER);
  }else{
   module(span,thick,h,k==GENERATOR?0xf3bf20:rust,k==GENERATOR);
  }
 }
 haze=0;
 for(int i=0;i<countDoors;i++){
  Door d=doors[i];if(!onstage(d.pos,1.5f))continue;
  object(188+i);
  float h=1.91f-.83f*ease(sy(d.pos.x,0,d.pos.z)-cy,.13f,.92f);
  basis(lift(d.pos,0),d.side);
  for(int j=-1;j<=1;j+=2){
   cube(.916f*j,h*.5f,0,.145f,h,.289f,COAL);
   cube(.918f*j,h*.92f,0,.211f,h*.23f,.362f,0xe8ab36);
   cube(.919f*j,h*1.051f,0,.15f,.13f,.138f,LIT|(d.move>.25f?0x88f8f6:0xff482d));
  }
  float w=1.755f*(1-sm(d.move));
  if(w>.02f){
   cube(.891f-w*.5f,h*.452f,0,w,h*.872f,.114f,0xe8c495);
   cube(.891f-w*.5f,h*.646f,0,w,h*.188f,.137f,0x563944);
  }
 }
 for(int i=0;i<2;i++)if(cabinX[i]>0&&onstage(P(cabinX[i],1.29f),2)){object(222+i);gate3(i);}
}
