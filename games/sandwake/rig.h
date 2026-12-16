// Foot contacts are stored in the world. A quick turn, a slide or a
// change of slope releases a planted foot before it can drag the knee.
typedef struct { V anchor; float weight; int locked; } Contact;
static Contact feet[2];
static float clothYaw,clothVel;
static float swingPhase(int s){return fract(hero.stride/TAU+.25f+(s>0?.5f:0));}
static float stance(void){return .39f-.135f*hero.pace+.045f*load;}
static float stepLength(void){return (1.23f+.55f*hero.pace-.25f*load)*stance();}
static V landing(int s){
 V p=add(add(hero.p,mul(right(hero.fwd),s*.117f)),mul(hero.fwd,stepLength()));
 return land(p.x,p.z);
}
static float fallen(void){return knocked?ss(.01f,.29f,fallAge)*(1-ease(riseProgress)):0;}
// Shoulder-space cloth. Gravity and drag act on the free vertices.
// The moving hem keeps its momentum as a gust passes or the runner stops.
#define ROWS 13
#define COLS 9
static V clothP[ROWS][COLS],clothLast[ROWS][COLS];
static float airX,airZ;
static int draped;
static void thread(V *a,V *b,float distance,float free,float tension){
 V d=sub(*b,*a);
 float r=root(dot(d,d));
 V change=mul(d,tension*(1-distance/maxf(.0001f,r)));
 *b=sub(*b,mul(change,1-free));
 if(free)*a=add(*a,mul(change,free));
}
static V seam(int j){
 float s=(j-4)*.25f;
 return v(.243f*s,.028f*s-.012f*s*s,-.054f+.077f*s*s);
}
static void drape(float dt){
 float intro=mode==TITLE?1:ss(1.04f,0,time-bootTime);
 // Long lulls separate gusts from opposite directions. Riding and
 // walking add apparent wind even on an otherwise still dune.
 float pulse=sine(.485f*time+.018f*hero.p.z-.54f);
 float lift=ss(.51f,.94f,absf(pulse));
 float speed=(pulse>0?1:-1)*lift*(6.7f+2*wind);
 float x=mix(speed,8.1f+wind,intro)*(1-storm)+storm*(10+7*gust);
 float z=(1-intro)*lift*sine(time*.39f+.94f)*1.88f;
 airX=x;airZ=z;blownX+=dt*airX;blownZ+=dt*airZ;
 V vel=sub(v(x,0,z),hero.vel);
 V forward=hero.fwd;
 if(intro>0)forward=add(mul(forward,cs(-2.57f*intro)),mul(right(forward),sine(-2.68f*intro)));
 float across=dot(vel,right(forward))+.53f*clothYaw;
 float back=dot(vel,forward)-11*hero.ride;
 float power=sat(len(across,back)/9.f);
 if(back>0)back*=.26f;
 if(!draped){
  for(int i=0;i<ROWS;i++)for(int j=0;j<COLS;j++){
   float t=i/12.f;
   V q=add(seam(j),v(.011f*(j-4)*t,-1.10f*t,-.11f*t));
   clothP[i][j]=clothLast[i][j]=q;
  }
  draped=1;
 }
 for(int j=0;j<COLS;j++)clothP[0][j]=seam(j);
 for(int i=1;i<ROWS;i++)for(int j=0;j<COLS;j++){
  float t=i/12.f,s=(j-4)*.25f;
  float wave=sine(6.9f*time-5.72f*t+.91f*s)+.43f*sine(10.4f*time-8*t+s*2.11f);
  V p=clothP[i][j],d=mul(sub(p,clothLast[i][j]),.935f);
  float drag=2.29f+.56f*wave;
  float forceY=-12.9f+power*(5.55f+11.7f*wave+(6+7*intro)*s*(across>0?1:-1))+1.07f*runCycle*cs(hero.stride*2-4*t);
  V accel=v(across*drag+.51f*s,forceY,back*drag-.96f+1.23f*cs(s*10)+power*(3.93f*cs(4*s-4*t+time*4.3f)));
  clothLast[i][j]=p;clothP[i][j]=add(add(p,d),mul(accel,dt*dt));
 }
 for(int k=0;k<5;k++)for(int i=1;i<ROWS;i++)for(int order=0;order<COLS;order++){
  int j=k%2?order:COLS-1-order;
  V *p=&clothP[i][j];float free=i==1?0:.5f;
  float t=i/12.f;
  thread(&clothP[i-1][j],p,.092f,free,.99f);
  if(j>0){
   thread(&clothP[i][j-1],p,.061f+.025f*t,.5f,.85f);
   thread(&clothP[i-1][j-1],p,.111f+.012f*t,free,.32f);
  }
  if(j<COLS-1)thread(&clothP[i-1][j+1],p,.111f+.012f*t,free,.32f);
  if(i>1)thread(&clothP[i-2][j],p,.183f,i==2?0:.5f,.37f);
  // Keep the cloth outside the stillsuit and the back reservoir.
  float limit=-.106f-.034f*sine(PI*t)+.12f*ss(.11f,.31f,absf(p->x));
  p->z=minf(p->z,limit);
 }
}
static void motionRig(float dt){
 drape(dt);
 float pace=hero.pace,m=hero.moving;
 load=mix(load,quiet&&hasInput?m:0,dt*9);
 leanPitch=mix(leanPitch,(.118f+.242f*pace)*m+storm*(.11f+.07f*gust)+.24f*hero.ride,dt*10);
 runCycle=mix(runCycle,m*(1-hero.ride),dt*19);
 armSwing=mix(armSwing,runCycle*sine(hero.stride+.52f+.335f*pace),dt*27);
 bodyTurn=mix(bodyTurn,hero.roll,dt*9);
 headTurn=mix(headTurn,hero.roll,dt*17);
 clothVel+=dt*(55*(hero.roll-clothYaw)-10*clothVel);clothYaw+=clothVel*dt;
 for(int i=0;i<2;i++){
  int s=i?1:-1;Contact*c=feet+i;
  float f=swingPhase(s);
  if(f>=stance()||m<.28f||knocked||plantTime||hero.ride>0||absf(hero.roll)>.5f){
   c->weight=maxf(0,c->weight-18*dt);c->locked=0;
  }else{
   if(!c->locked){
    c->anchor=add(landing(s),mul(hero.fwd,-2*stepLength()*f/stance()));
    c->locked=1;
   }
   c->weight=minf(1,c->weight+dt*33)*ss(.64f,.5f,dist(hero.p,c->anchor));
  }
 }
}
