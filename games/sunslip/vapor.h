// Exhaust is a ribbon in the moving normal plane of past engine positions.
// The ground wake is independent. It keeps billowing after the pilot turns.
static void streamer(int j,int side0){
 Racer*r=&team[j];
 U burns[]={0xff0026,0xffb447,0x57f0ee,0xff6343,0xfff3c4};
 U burn=burns[j];
 V last={0},left={0},right={0};
 int first=1;
 float thrust=r->thrust;
 for(int i=0;i<(j?26:TRACE-1);i++){
  Crumb c=behind(r,i);
  Frame f=pose(c);
  V m=side0?at(f,side0*3.19f,-.535f,-1.52f):at(f,0,0,-2.81f);
  P p=project(m);
  if(p.z<0||p.z>1.56f)break;
  if(j&&i>1&&absf(yawCam)<.8f&&p.z>project(ship.p).z*.96f)break;
  if(first){last=m;}
  V direction=first?f.z:norm(sub(last,m));
  V sideways=norm(cross(direction,sub(m,cam)));
  if(first?dot(sideways,f.x)<0:dot(sideways,sub(right,left))<0)sideways=mul(sideways,-1);
  float r0=(.222f+thrust*.109f+.016f*sn(i*.57f+clockT*42))*(1-.91f*ramp(j?3:47,j?25:TRACE,i));
  V a=along(m,sideways,-r0),b=along(m,sideways,r0);
  if(!first){
   if(side0)line(project(last),p,0xfff6eb,inkWidth*(.78f+thrust*.5f),.91f*ramp(52,8,i));
   else{
    quad(left,right,b,a,burn);
    line(project(left),project(a),0x700d2f,inkWidth*.66f,.87f);
    line(project(right),project(b),0x531631,inkWidth*.67f,.95f);
    if(thrust>.035f||i<=2){
     float tap=thrust*ramp(20,0,i)+.65f*ramp(3,0,i);
     quad(between(last,left,tap*.44f),between(last,right,tap*.44f),between(m,b,tap*.37f),between(m,a,tap*.37f),blend(burn,0xffefd1,tap));
    }
   }
  }
  first=0;last=m;left=a;right=b;
 }
}
static void wake(int j){
 Racer*r=&team[j];
 if(j&&absf(r->p.z-cam.z)>148)return;
 V p=r->p;
 V a=ground(p.x+1.22f,p.z-.54f);
 P drop=project(a);
 if(drop.z>0){
  Frame craft=pose(behind(r,0));
  // Project the nose, swept wing, nacelle and tail onto the actual slope.
  const float edge[][2]={{0,4.18f},{.55f,2.41f},{.53f,1.5f},{.7f,.65f},{3.25f,-1.3f},
   {3.19f,-1.76f},{2.31f,-1.79f},{2.21f,-2.04f},{2.09f,-1.79f},{.7f,-1.22f},{.68f,-2.78f},{0,-2.82f}};
  V mid=a;mid.y+=.15f;
  for(int pass=0;pass<2;pass++){
   U shade=blend(soil,0x222035,pass?.57f:.32f);
   for(int s=-1;s<=1;s+=2){
    V last;
    loop(i,COUNT(edge)){
     V b=at(craft,edge[i][0]*s,i>=4&&i<=8?-.54f:0,edge[i][1]);
     b=along(b,v(.65f,0,-.29f),b.y-a.y);
     if(pass)b=between(b,a,.113f);
     b.y=terrain(b.x,b.z)+.094f+.05f*pass;
     if(i)fill(project(mid),project(last),project(b),shade);
     last=b;
    }
   }
  }
 }
 if(j&&r->p.z<ship.p.z-1)return;
 // Sample in metres, independent of speed. Half-overlapping tufts share
 // one warm core, interrupted only by the eddies at the edge of the jet.
 float stride=j?.83f:.263f;
 int count=j?23:94;
 for(int sign=-1;sign<=1;sign+=2){
  for(int i=count;i>=1;i--){
   float path=i*stride,f=path/(max(30,r->speed)*STEP);
   int n=fl(f);if(n>=TRACE-2)continue;
   Crumb a=behind(r,n),b=behind(r,n+1);
   V o=between(a.p,b.p,f-n);
   float yaw=mix(a.yaw,b.yaw,f-n);
   float age=f*STEP;
   float arc0=o.z*.83f;
   float eddy=noise(arc0,17+j*3+sign);
   float curl=noise(arc0*2.13f,42+j*4+sign);
   float n0=mix(.221f,.44f,alpine);
   float radius=(n0+.083f*absf(r->bank)+.072f*r->thrust)*(.95f+.45f*eddy+.32f*curl);
   radius*=ramp(-.28f,2.4f,path)*ramp(j?24:28,j?16:21,path);
   if(radius<.01f)continue;
   V w=along(o,side(dir(yaw)),sign*(1.89f+.74f*age+.071f*curl));
   w.y=terrain(w.x,w.z)+.31f*radius+.72f*age;
   P q=project(w);
   if(q.z<0||q.z>.43f||q.y>1.28f*H||q.x<-.32f*W||q.x>1.32f*W)continue;
   float k=focus*q.z,h=k*radius;
   if(h<.42f)continue;
   U dust=weather(0xffd49a,0xf6be85,0xeef2d9,0xffc888);
   if(j)dust=blend(dust,soil,.28f);
   float width=h*(j?1.85f:1.31f);
   U rim=blend(pen,dust,.46f);
   ball(q,width,h,dust,0,0);
   if(!j){
    q.z*=1.002f;
    if(h>1.8f&&eddy>.23f&&curl>.06f){
     P puff=q;puff.y-=.723f*h;
     ball(puff,width*.74f,h*.57f,blend(dust,0xfff1c6,.22f),0,0);
    }
    if(curl<-.35f){
     P drop0=q;drop0.y-=.72f*h;drop0.x+=h*sign*1.04f;
     ball(drop0,h*.35f,h*.29f,dust,rim,.41f*inkWidth);
    }
   }
  }
 }
}
static void streaks(void){
 float heat0=ship.thrust+kick*.51f;
 if(calm||heat0<=.02f)return;
 loop(i,87){
  float v0=18+rand01(i*45)*55;
  float t=elapsed*v0*.15f+rand01(i*87);
  t-=fl(t);
  float x=signedRand(i*555+43),y=signedRand(i*2+23);
  if(sq(x)+sq(y)<.36f)continue;
  float s=.56f+t*.65f;
  float u=(x*cx),b=(y*cy);
  float len0=.075f+.11f*rand01(i*87);
  line((P){cx+u*s,hz+b*s,.63f},(P){cx+u*(s+len0),hz+b*(s+len0),.63f},0xfff8d3,inkWidth*.73f,heat0*.67f*sn(t*PI));
 }
}
static void sparks(void){
 if(hitT<=0)return;
 float t=1-hitT;
 Crumb c=behind(&ship,min(31,fl(t*118)));
 loop(i,62){
  float k=rand01(i+912)*.8f+.14f;
  V a=along(c.p,v(signedRand(i+3),signedRand(i+93),-2),t*k*18);
  a.y-=8*t*t;
  V q=along(a,sub(a,c.p),.23f);
  line(project(a),project(q),i%2?0xffeb95:0xf85620,1.45f*inkWidth,ramp(.56f,.21f,t));
 }
}
static void racers(void){
 int count=state()==TITLE?1:N;
 int shown[N]={1};
 for(int j=1;j<count;j++){
  P p=project(team[j].p);
  float dz=team[j].p.z-ship.p.z;
  shown[j]=p.z>0&&p.z<.125f&&(dz>-.85f||absf(p.x-cx)>focus*p.z*5.3f||absf(yawCam)>.95f);
 }
 loop(j,count)if(shown[j])wake(j);
 loop(j,count)if(shown[j]){
  streamer(j,0);
  if(!j){streamer(j,1);streamer(j,-1);}
  vessel(j);
 }
 sparks();streaks();
}
