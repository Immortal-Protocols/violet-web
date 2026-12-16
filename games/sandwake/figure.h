// Articulated suit, with ribs, pressurised joints, filter and mantle.
enum {INK,WRAP,LEATHER,LINEN,BRONZE};
static U cloth[5][8];
static void fabrics(void){
 const U materials[5][8]={
  {0x080e14,0x12202a,0x243741,0x3c4948,0x63563e,0x926042,0xc98340,0xffbf64},
  {0x1b141a,0x511e18,0x952417,0xbb3319,0xd94a1c,0xef691f,0xff9a37,0xffda86},
  {0x150f0c,0x271914,0x3c2920,0x593d2e,0x795339,0xa87649,0xc99c61,0xe3b97c},
  {0x312327,0x75321e,0xb7481a,0xd0752e,0xe9923c,0xfac061,0xffe898,0xfff1ba},
  {0x281b13,0x38271c,0x634431,0x86532e,0xb57742,0xd29a51,0xe6c58a,0xf1d9a5}
 };
 for(int i=0;i<5;i++)for(int j=0;j<8;j++){
  int at=clamp((j*13+(i==LINEN?17:i==WRAP?11:0))*clothLux,0,127);
  U matrix=tint(rock[at],sand[at],i==LINEN?.43f:i==WRAP?.26f:.09f);
  cloth[i][j]=tint(matrix,materials[i][j],.074f+.024f*(i==INK));
 }
}
static V origin,A,BZ,axisY;
static V local(float x,float y,float z){return add(origin,add(mul(A,x),add(mul(axisY,y),mul(BZ,z))));}
static void tube(V p,V q,float rw,float ew,int group){
 V dir=unit(sub(q,p)),x=unit(cross(dir,absf(dir.z)>.88f?up:v(0,0,1))),z=cross(x,dir);
 S a,b;
 for(int j=0;j<=8;j++){
  float f=TAU*j/8;
  V n=add(mul(x,cs(f)),mul(z,sine(f)));
  S u=project(add(p,mul(n,rw))),w=project(add(q,mul(n,ew)));
  if(j){
   float l=n.x*.82f+n.y*.47f+n.z*.37f;
   U c=cloth[group][(int)clamp(2.66f+l*3.88f+1.36f*ss(-.64f,-.04f,n.z),0,7)];
   quad(a,b,w,u,c);tri(a,u,project(p),c);tri(b,w,project(q),c);
  }
  a=u;b=w;
 }
}
typedef struct {float y,x,z,offset,rake; int mat;} Ring;
static void loft(const Ring*rows,int count){
 S lower[17];
 for(int i=0;i<count;i++){
  Ring k=rows[i];S prev={0},under={0};
  for(int j=0;j<=16;j++){
   float a=TAU*j/16,dx=cs(a),dz=sine(a),fold=j%2?.976f:1.025f;
   V n=add(mul(A,dx),mul(BZ,dz));
   S p=project(local(k.x*dx*fold,k.y+dx*k.rake,k.z*dz*fold+k.offset));
   if(i&&j){
    float l=3.12f+n.x*3.7f+n.z*2.1f+n.y*2.9f+clamp((rows[i-1].x-k.x)*15,-1,1.5f);
    int key=clamp(l+((j+i/2)%3?-.27f:.81f),0,7);
    quad(under,lower[j],p,prev,cloth[k.mat][key]);
    if(i==count-1)tri(prev,p,project(local(0,k.y,k.offset)),cloth[k.mat][key]);
   }
   if(i)under=lower[j];
   lower[j]=prev=p;
  }
 }
}
// Two-segment inverse kinematics. The pole keeps the joint in its
// anatomical plane even when a glove is pinned to the thumper.
static V joint(V a,V b,V pole,float half){
 V d=sub(b,a),u=unit(d);
 V normal=unit(sub(pole,mul(u,dot(u,pole))));
 return add(lerp(a,b,.5f),mul(normal,root(half*half-dot(d,d)*.25f)));
}
static void cord(V a,V midpt,V b,float rad,int material){
 V prev=a;
 for(int i=1;i<=7;i++){
  float f=i/7.f;
  V p=lerp(lerp(a,midpt,f),lerp(midpt,b,f),f);
  tube(prev,p,rad,rad,material);prev=p;
 }
}
static void device(V p,float hit){
 V head=add(p,v(0,.50f,0));
 tube(p,head,.073f,.056f,INK);
 tube(head,add(head,v(0,.052f,0)),.106f,.106f,BRONZE);
 V h=add(p,v(0,.315f-.21f*hit,0));
 tube(h,add(h,v(0,.102f,0)),.136f,.114f,INK);
 tube(h,add(h,v(0,.032f,0)),.138f,.138f,BRONZE);
 tube(p,add(p,v(0,.065f,0)),.128f,.081f,LEATHER);
}
// When the train streams horizontally behind a runner, roll the free
// length down into the slipstream. Curve the hanging ends around the
// shoulder axis so the knees still read on the follow camera.
static V curlHem(V q,float intro){
 float roll=runCycle*(1-intro)*(1-hero.ride);
 float reach=maxf(0,-q.z-.59f);
 if(reach>0&&roll>.001f){
  float turn=reach*roll*ss(0,.51f,reach);
  q.z+=turn*.78f;
  q.y-=turn*.47f;
  q.x+=turn*.56f*clamp(airX*.4f+q.x,-1,1);
 }
 return q;
}
static void mantle(float intro,float down){
 V anchor=local(0,.551f,-.17f);
 V side=unit(v(A.x,0,A.z)),front=right(mul(side,-1));
 Sample row[COLS],next[COLS];V old[COLS],cur[COLS];
 float ripple=sat((absf(airX)+absf(airZ)+4*runCycle+9*hero.ride)/8);
 for(int i=0;i<ROWS;i++){
  float t=i/12.f;
  for(int j=0;j<COLS;j++){
   V q=clothP[i][j];
   float across=(j-4)*.25f;
   float fray=cs(j*1.82f+.45f*t+sine(time*3-4*t)*.46f*ripple);
   float gather=ss(.01f,.45f,t);
   q.y+=ripple*t*(.047f*fray+.065f*sine(time*4.7f-7*t+.4f*j));
   q.z+=.039f*fray*gather;
   q.x+=across*t*.137f;
   float length=1.f+.23f*t+.049f*fray*t-.14f*across*t-.09f*across*across*t;
   q=lerp(seam(j),q,length-.18f*down-.067f*(1-intro));
   if(i==ROWS-1)q.y+=.048f*cs(j*1.47f);
   q=curlHem(q,intro);
   V p=add(anchor,add(mul(side,q.x),mul(front,q.z)));
   p.y+=q.y;
   float tuck=ss(.04f,.42f,t)*(.13f*plantingPose()+.23f*down+.081f*runCycle);
   p=sub(p,mul(front,tuck));
   if(down>.02f||plantTime>0||i>=9){
    float floor=field(p.x,p.z)+.034f+footLift;
    p=sub(p,mul(front,.79f*maxf(0,floor-p.y)));p.y=maxf(p.y,floor);
   }
   cur[j]=p;
  }
  for(int j=0;j<COLS;j++){
   V p=cur[j],x=sub(cur[j<COLS-1?j+1:j],cur[j>0?j-1:j]);
   V n=i?unit(cross(x,sub(p,old[j]))):up;
   float l=dot(n,v(.72f,.54f,.43f));
   float fold=sine(j*2.86f+.31f*t);
   float light=52+41*l+17*fold+6*t+14*ss(.74f,1,absf((j-4)*.25f));
   light-=19*ss(.36f,0,t);
   if(j==0||j==COLS-1)light+=14;
   next[j]=sample3(p,j,t,light);
   if(i&&j){
    skin(row[j-1],row[j],next[j],next[j-1],HEM);
    if(j==COLS-1||j==1){
     int end=j==1?0:j;
     streak(row[end].p,next[end].p,shroud[(int)clamp((light+9)*.125f,3,15)],1);
    }
    if(i==ROWS-1){
     // A handful of loose warp threads hang from the torn hem. Their
     // free ends follow the last two moving rows of the cloth.
     for(int k=0;k<3;k++){
      float r=randf(j*57+k*81);
      V at=lerp(cur[j-1],p,r);
      V edge=sub(at,lerp(old[j-1],old[j],r));
      V tip=add(at,mul(edge,.3f+randf(j*14+k)*1.02f));
      tip.y+=.016f*ripple*sine(time*8+j)-.036f;
      tip.y=maxf(tip.y,field(tip.x,tip.z)+footLift+.015f);
      streak(project(at),project(tip),shroud[(int)clamp((light-16*k)*.125f,1,14)],1);
     }
    }
   }
  }
  for(int j=0;j<COLS;j++){row[j]=next[j];old[j]=cur[j];}
 }
 // The loose, narrower end of the neck cloth follows the same wind
 // with less inertia. It drops down the back in still air.
 for(int s=-1;s<=1;s+=2){
  Sample fore={0},aft={0};
  for(int i=0;i<=20;i++){
   float t=i*.05f;
   int col=s>0?7:1;
   float f=t*(s>0?12:10);int j=minf(11,fl(f));
   V q=lerp(clothP[j][col],clothP[j+1][col],f-j);
   q=lerp(seam(col),q,(s>0?1.31f:1.16f)+.12f*t);
   q.y+=.02f+t*ripple*(.111f*sine(13*t-5.3f*time+s)+.095f);
   q.z-=.047f+.09f*t;
   q=curlHem(q,intro);
   V p=add(anchor,add(mul(side,q.x),mul(front,q.z)));
   p.y+=q.y;
   p.y=maxf(p.y,field(p.x,p.z)+footLift+.04f);
   V e=mul(lerp(side,up,.83f*ripple*(.56f+.44f*cs(time*4-9*t))),(.047f+.006f*s)*(1-.65f*ss(.83f,1,t)));
   float key=56+22*sine(t*13-time*5+s)+11*s;
   Sample left=sample3(sub(p,e),1,t,key-8),rightEdge=sample3(add(p,e),2,t,key+20);
   if(i)skin(fore,aft,rightEdge,left,HEM);
   fore=left;aft=rightEdge;
  }
 }
}
static V gloves[2];
static void wanderer(void){
 if(mode==DEAD&&deadTime>.58f)return;
 fabrics();
 float intro=mode==TITLE?1:ss(1.04f,0,time-bootTime);
 float airborne=thrown&&release>0?sine(PI*release):0;
 float ride=hero.ride,m=runCycle,run=hero.pace,ph=hero.stride;
 float lower=plantingPose(),down=fallen(),bend=lower+.98f*down;
 float yaw=-2.57f*intro+handSide*.65f*lower-.155f*bodyTurn;
 V forward=add(mul(hero.fwd,cs(yaw)),mul(right(hero.fwd),sine(yaw))),side=right(forward);
 if(down>0){
  forward=unit(lerp(forward,v(.951f*fallTurn,0,.307f),down));
  side=right(forward);
 }
 V base=add(hero.p,v(0,footLift,0));
 float bob=m*(.041f+.03f*run)*cs(ph*2-.47f)+.053f*ride*sine(6.2f*time);
 float h=.964f-.009f*intro+bob-.111f*m-.065f*load-.169f*ride-.113f*absf(buck)*ride-.466f*lower-.675f*down+.075f*down*sine(PI*riseProgress)-.117f*stagger;
 V hip=add(base,v(0,h,0));
 hip=add(hip,mul(side,.043f*m*cs(ph-.7f)+.084f*hero.roll));
 hip=add(hip,mul(forward,-.142f*lower-.224f*down-.021f*intro));
 for(int i=0;i<2;i++){
  int s=i?1:-1;float f=swingPhase(s),k=stance();
  float swing=ss(k,1,f),high=sine(PI*sat((f-k)/(1-k)));
  float z=stepLength()*(f<k?1-2*f/k:2*swing-1);
  // Toe-off trails the hip. The heel folds under, then the shin
  // swings past the knee just before the next contact.
  z+=.081f*run*sine(TAU*swing-PI)*sine(PI*swing);
  float lift=high*(.133f+.235f*run)*(.86f+.46f*cs(swing*PI));
  V socket=add(hip,mul(side,s*.101f));
  V foot=add(base,mul(side,s*(.13f+.035f*intro+.16f*ride+.097f*bend)));
  float kneel=lower*(s==handSide?-.33f:.29f)-down*.43f;
  foot=add(foot,mul(forward,mix(s*(.103f+.029f*intro),z,m)+kneel+s*ride*.14f));
  foot=lerp(foot,feet[i].anchor,feet[i].weight*m*(1-bend));
  float slope=clamp(field(foot.x,foot.z)-hero.p.y,-.2f,.2f);
  foot.y=base.y+.095f+m*lift+slope*(1-ride);
  V knee=joint(socket,foot,add(forward,mul(side,s*(.15f+.25f*bend))),.442f);
  tube(socket,knee,.112f,.075f,INK);
  tube(lerp(socket,knee,.21f),lerp(socket,knee,.68f),.116f,.09f,INK);
  V panel=mul(side,s*.097f);
  tube(add(lerp(socket,knee,.20f),panel),add(lerp(socket,knee,.52f),panel),.047f,.041f,LEATHER);
  tube(lerp(socket,knee,.67f),lerp(socket,knee,.75f),.095f,.092f,LEATHER);
  V shin=lerp(knee,foot,.77f);
  tube(lerp(knee,socket,.14f),lerp(knee,foot,.17f),.09f,.087f,INK);
  tube(knee,shin,.086f,.066f,INK);
  V cap=add(knee,mul(forward,.067f));
  tube(add(cap,v(0,.057f,0)),add(cap,v(0,-.047f,0)),.058f,.05f,LEATHER);
  for(int j=0;j<5;j++){
   float t=.23f+j*.105f;
   tube(lerp(knee,foot,t),lerp(knee,foot,t+.054f),.098f-.023f*t,.095f-.023f*t,j==4?LEATHER:INK);
  }
  tube(shin,foot,.078f,.075f,LEATHER);
  // The ribs sit proud of the shin shell, as do the seals at the knee.
  // Each band wraps the cylinder rather than tracking the camera.
  for(int r=0;r<4;r++){
   float where=.202f+r*.118f;
   V a=lerp(knee,foot,where);
   float radius=.093f-.015f*where;
   V left=add(a,mul(side,-radius)),rightLeg=add(a,mul(side,radius));
   V front=add(a,mul(forward,radius*1.92f));
   front.y-=.026f;
   cord(left,front,rightLeg,.0095f,r==0||r==3?LEATHER:INK);
  }
  tube(lerp(socket,knee,.5f),lerp(socket,knee,.554f),.111f,.109f,LEATHER);

  V heel=sub(foot,mul(forward,.051f));
  V outside=mul(side,s*.084f);
  for(int r=0;r<4;r++){
   float t=.209f+r*.117f;
   V a=add(lerp(knee,foot,t),outside);
   streak(project(a),project(add(add(a,mul(forward,.048f)),v(0,.012f,0))),cloth[LEATHER][s>0?4:3],1);
  }
  V toe=add(foot,mul(forward,.164f));
  toe.y-=.03f+m*lift*.32f;
  // Leather toe cap, sole, ankle seals and the sunward seam.
  tube(heel,toe,.084f,.058f,INK);
  tube(add(heel,v(0,.026f,0)),lerp(foot,toe,.76f),.086f,.067f,INK);
  tube(lerp(heel,toe,.65f),lerp(heel,toe,.76f),.079f,.073f,LEATHER);
  V edge=mul(side,s*.079f);
  streak(project(add(edge,heel)),project(add(edge,toe)),cloth[INK][2],1);
  for(int r=0;r<3;r++){
   float t=.71f+.084f*r;
   V root=lerp(knee,foot,t);
   tube(root,lerp(knee,foot,t+.04f),.088f,.087f,r==0?LEATHER:INK);
  }
  tube(add(heel,v(0,-.059f,0)),add(toe,v(0,-.039f,0)),.039f,.038f,INK);
 }
 // Counter-rotation of hips and shoulders. Late, shorter head movement
 // keeps the eyes level while climbing or changing direction.
 float twist=.27f*intro+.249f*armSwing+bodyTurn*.27f+.091f*lower*handSide;
 float pitch=-.025f*intro+leanPitch+.68f*lower+1.34f*down+.197f*down*sine(PI*riseProgress)+.25f*stagger-.58f*airborne+.023f*cs(time*2.2f);
 A=add(mul(side,cs(twist)),mul(forward,-sine(twist)));
 V faceDir=right(mul(A,-1));
 axisY=unit(add(add(mul(up,cs(pitch)),mul(faceDir,sine(pitch))),mul(A,hero.roll*(.16f+.28f*ride)-.13f*storm+.52f*airborne*bank)));
 BZ=unit(cross(A,axisY));A=cross(axisY,BZ);
 origin=hip;
 const Ring suit[]={
  {-.085,.153,.11},{.024,.205,.14,0,0,INK},{.102,.16,.118,0,0,INK},
  {.224,.168,.128,.008,0,INK},{.38,.212,.146,.012,0,INK},
  {.496,.226,.142,.016,0,INK},{.567,.127,.117}};
 loft(suit,N(suit));
 for(int j=0;j<5;j++){
  float t=j*.041f;
  tube(local(0,.14f+t,0),local(0,.16f+t,0),.163f+t*.17f,.166f+t*.18f,INK);
 }
 tube(local(0,.054f,0),local(0,.127f,0),.214f,.195f,LEATHER);
 tube(local(0,.082f,-.187f),local(0,.083f,-.227f),.042f,.037f,BRONZE);
 // Ribbed reservoir and return tubes on the back.
 tube(local(0,.155f,-.138f),local(0,.45f,-.134f),.094f,.128f,INK);
 for(int i=0;i<5;i++){
  float y=.208f+i*.045f;
  tube(local(-.092f,y,-.201f),local(.091f,y,-.201f),.022f,.024f,LEATHER);
 }
 for(int s=-1;s<=1;s+=2){
  tube(local(.165f*s,.48f,-.132f),local(s*.093f,.116f,-.155f),.033f,.041f,LEATHER);
  cord(local(s*.136f,.437f,-.14f),local(s*.399f,-.188f,-.277f),local(s*.131f,.096f,-.14f),.019f,INK);
  tube(local(s*.146f,.01f,-.124f),local(s*.154f,.138f,-.135f),.064f,.06f,LEATHER);
  tube(local(s*.162f,.094f,-.168f),local(s*.162f,.1f,-.207f),.021f,.022f,BRONZE);
  // Crossed tension straps leave the central chest plate visible.
  cord(local(.18f*s,.467f,.076f),local(.144f*s,.322f,.173f),local(.025f*s,.168f,.175f),.021f,LEATHER);
  for(int j=0;j<4;j++){
   float t=.29f+.045f*j;
   tube(local(.013f*s,t-.026f,.159f),local(.141f*s,t,.121f),.012f,.018f,INK);
  }
  tube(local(.146f*s,.019f,.097f),local(.153f*s,.122f,.113f),.06f,.058f,LEATHER);
  tube(local(.146f*s,.087f,.157f),local(.153f*s,.093f,.174f),.016f,.012f,BRONZE);
  V shoulder=local(.218f*s,.487f,0);
  float swing=-s*armSwing;
  V hand=local(s*(.309f+.062f*m),-.13f+.218f*m+.231f*run+(.097f+.119f*run)*swing,.067f+.118f*m+swing*(.318f+.056f*run));
  hand=lerp(hand,local(s*(s>0?.285f:.24f),s>0?.063f:-.082f,s>0?.206f:.179f),intro);
  V brace=add(base,add(mul(side,.373f*s),mul(forward,.607f+.071f*s)));
  brace.y+=.12f+clamp(field(brace.x,brace.z)-hero.p.y,-.07f,.19f);
  if(plantTime>0&&s==handSide){
   float take=ss(.005f,.19f,plantTime),place=ss(.15f,.53f,plantTime);
   V high=add(add(base,mul(right(hero.fwd),handSide*.403f)),mul(hero.fwd,.134f));
   high.y+=1.026f+.032f*sine(place*PI);
   V grip=lerp(high,add(planting,v(0,.536f,0)),place);
   hand=lerp(hand,grip,take*ss(.96f,.627f,plantTime));
   if(plantTime<PLANT_TOUCH&&take>.04f)device(add(hand,v(0,-.536f,0)),0);
  }else{
   hand=lerp(hand,add(base,add(mul(side,s*.394f),add(mul(forward,.16f),v(0,.54f,0)))),lower);
  }
  float draw=ease(equipment);
  if(draw>.001f){
   // Reach back to the belt, draw the two reels and spread the hands.
   float lift=ss(.15f,.82f,draw);
   V stowed=local(s*.214f,.105f,-.12f);
   V spread=local(s*.475f,.227f+.055f*cs(time*3+s),.196f);
   hand=lerp(hand,lerp(stowed,spread,lift),ss(.01f,.24f,draw));
   if(draw>.16f){
    V reel=add(hand,mul(axisY,-.07f));
    V tip=add(hand,add(mul(axisY,.27f*lift),mul(A,s*.17f*lift)));
    tube(reel,tip,.032f,.023f,BRONZE);
    tube(reel,add(reel,mul(A,s*.067f)),.072f,.061f,INK);
    tube(add(reel,mul(A,s*.064f)),add(reel,mul(A,s*.073f)),.057f,.05f,BRONZE);
    V eye=add(tip,mul(A,.063f*s));
    tube(tip,eye,.028f,.021f,LINEN);
    V sag=add(local(s*.47f,-.48f*lift,-.092f),v(0,.046f*sine(6*time+s),0));
    cord(reel,sag,stowed,.015f,LEATHER);
    streak(project(hand),project(tip),cloth[BRONZE][6],1);
   }
  }
  hand=lerp(hand,brace,down*(1+.26f*sine(PI*riseProgress)));
  hand=lerp(hand,local(s*.511f,.228f+.173f*s*hero.roll+.071f*cs(time*5+s),.436f),ride);
  if(beast.state==RIDE){
   // Draw the inside hand toward the hip, let the other follow the line.
   float pull=s*rein*ss(.76f,1.16f,beast.age);
   hand=lerp(hand,local(s*.312f,.178f,-.071f),sat(pull));
   hand=lerp(hand,local(s*.562f,.39f,.52f),sat(-pull)*.8f);
  }
  if(airborne>0)hand=lerp(hand,local(s*.69f,.53f+.27f*s*bank,.077f),airborne);
  // Reach forward at the catch and draw the lines in as the feet land.
  if(beast.state==RIDE&&boarding>.02f){
   float reach=ss(0,.25f,beast.age)*ss(1.06f,.67f,beast.age);
   hand=lerp(hand,local(s*.312f,.584f+.12f*s,.53f),reach);
  }
  gloves[s>0]=hand;
  V elbow=joint(shoulder,hand,add(mul(A,s*(.24f+.5f*bend)),sub(mul(axisY,-.68f-.37f*run),BZ)),.32f);
  tube(shoulder,elbow,.092f,.062f,INK);
  tube(lerp(shoulder,elbow,.16f),lerp(shoulder,elbow,.47f),.094f,.083f,INK);
  tube(lerp(shoulder,elbow,.53f),lerp(shoulder,elbow,.61f),.088f,.086f,LEATHER);
  tube(elbow,hand,.074f,.05f,INK);
  for(int j=0;j<4;j++){
   float t=.19f+j*.165f;
   tube(lerp(elbow,hand,t),lerp(elbow,hand,t+.093f),.084f-.026f*t,.079f-.024f*t,j==3?LEATHER:INK);
  }
  V fingers=add(hand,add(mul(forward,.041f),v(0,-.085f,0)));
  tube(hand,fingers,.058f,.05f,INK);
  if(ride>.94f&&!release){
   V lead=add(base,add(mul(side,2.08f*s),add(v(0,-.27f,0),mul(forward,1.27f))));
   streak(project(hand),project(lead),cloth[LINEN][4],2);
   streak(project(hand),project(add(lead,v(0,-.12f,0))),cloth[INK][1],1);
  }
 }
 mantle(intro,down);
 const Ring collar[]={
  {.412,.214,.195,-.009,.027},{.462,.314,.211,-.026,-.011,WRAP},
  {.511,.324,.201,-.019,.027,WRAP},{.526,.277,.196,-.027,.023,INK},
  {.539,.267,.211,-.004,-.031,LINEN},{.571,.237,.193,-.009,-.013,WRAP},
  {.605,.194,.181,.002,.03,WRAP},{.634,.156,.145,.018,0,LINEN}};
 loft(collar,N(collar));
 V neck=local(0,.579f+.009f*cs(time*2.2f),.032f);
 float glance=.134f*sine(time*.81f)+.43f*headTurn+.23f*intro+.24f*lower*handSide;
 float tilt=.079f+.052f*intro+storm*.17f+.66f*lower+down*.95f+.025f*cs(time*1.7f);
 A=add(mul(side,cs(glance)),mul(forward,-sine(glance)));
 axisY=add(mul(up,cs(tilt)),mul(right(A),-sine(tilt)));
 BZ=cross(A,axisY);origin=neck;
 const Ring hood[]={{-.014,.176,.179,-.012},{.049,.175,.178,-.018,.023,WRAP},
  {.084,.191,.199,-.026,-.017,WRAP},{.146,.172,.189,-.007,.018,WRAP},
  {.226,.168,.199,.012,.015,LINEN},{.274,.144,.15,.002,.018,WRAP},
  {.31,.10,.112,-.012,.008,LINEN},{.34,.04,.069,-.037,-.005,WRAP},
  {.343,.013,.039,-.04,0,LINEN}};
 loft(hood,N(hood));
 tube(local(0,.014f,.112f),local(0,.229f,.13f),.10f,.117f,INK);
 // Fold the brow out over the eye slit and tuck the hood into the scarf.
 cord(local(-.142f,.177f,.133f),local(0,.302f,.29f),local(.145f,.178f,.128f),.028f,WRAP);
 for(int r=0;r<3;r++){
  float h=r*.028f;
  cord(local(-.178f,.008f+h,.046f),local(-.09f,.021f+h,.288f),local(.15f,.004f+h,.076f),.024f,r==2?WRAP:LEATHER);
 }
 tube(local(0,.098f,.175f),local(0,.036f,.175f),.081f,.062f,INK);
 tube(local(0,.107f,.207f),local(0,.071f,.24f),.051f,.034f,LEATHER);
 for(int s=-1;s<=1;s+=2){
  cord(local(s*.126f,.081f,.092f),local(s*.166f,.27f,.187f),local(0,.231f,.212f),.029f,LINEN);
  tube(local(s*.021f,.173f,.236f),local(s*.074f,.171f,.219f),.009f,.007f,LINEN);
  streak(project(local(s*.021f,.177f,.246f)),project(local(s*.063f,.174f,.237f)),tint(0x81cfce,0xffeeb0,day*.25f),1);
  cord(local(s*.152f,.193f,.102f),local(s*.225f,.097f,-.079f),local(s*.047f,.017f,-.204f),.015f,WRAP);
  cord(local(s*.145f,.119f,.105f),local(s*.214f,.054f,-.05f),local(.013f*s,.011f,-.203f),.012f,LINEN);
  tube(local(s*.083f,.084f,.173f),local(s*.136f,.084f,.173f),.041f,.036f,INK);
  tube(local(s*.131f,.084f,.173f),local(s*.146f,.084f,.173f),.03f,.027f,BRONZE);
  cord(local(s*.105f,.06f,.166f),local(s*.244f,-.032f,.03f),local(.143f*s,.087f,-.061f),.014f,INK);
  cord(local(s*.131f,.107f,.088f),local(s*.169f,.022f,-.126f),local(.01f,.066f,-.171f),.012f,WRAP);
 }
 // At a distance the folded brow and the back edge of the cowl
 // are each less than one pixel. Preserve their lit contour.
 if(F/maxf(.1f,depthOf(base))<14){
  S ridge=project(local(0,.284f,-.148f));
  S corner=project(local(.107f,.157f,-.149f));
  ridge.z-=.093f;corner.z-=.093f;
  streak(ridge,corner,cloth[LINEN][6],1);
  dotP(ridge.x,ridge.y-1,ridge.z,cloth[LINEN][7]);
 }

}

// Trace the parts of the figure that actually interrupt the sunlight.
// A one-texel rim on the upper flank, a burnt umber edge in the lee.
// Only fragments of the articulated model take part.
static float sceneZ[PIXEL_CAP];
static void figureLight(void){
 for(int k=0;k<W*H;k++)sceneZ[k]=dep[k];
 wanderer();
 const U rim=tint(highlight,sun,.28f),warm=bounce;
 const U ink=rock[0];
 for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){
  int k=x+y*W;
  if(sceneZ[k]<=dep[k])continue;
  U color=pix[k];
  int up=sceneZ[k-W]<=dep[k-W],right=sceneZ[k+1]<=dep[k+1];
  int down=sceneZ[k+W]<=dep[k+W],left=sceneZ[k-1]<=dep[k-1];
  float cut=dep[k]*.019f+.076f;
  int ridge=!up&&dep[k-W]-dep[k]>cut;
  int turn=!right&&dep[k+1]-dep[k]>cut;
  int bound=up+right+down+left;
  if(bound>=3&&R(color)>132)continue;
  if(up&&right)color=tint(color,rim,.9f);
  else if(right&&!left)color=tint(color,R(color)>146?rim:warm,down?.36f:.76f);
  else if(up&&!down)color=tint(color,rim,left?.31f:.66f);
  else if(left||down)color=tint(color,ink,R(color)>154?.41f:.68f);
  else if((turn||ridge)&&R(color)<150)color=tint(color,warm,ridge&&turn?.64f:.28f);
  pix[k]=color;
 }
}
