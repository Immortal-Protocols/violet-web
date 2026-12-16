// The tail is carried below the dune, including during a catch or a dive.
// A transported frame avoids the twist that a world-up cross product creates
// when the burrower points straight up.
#define JOINTS 94
static V body[JOINTS+1];
static float hideScale(int j,float a,int i){
 return 1+.024f*sine(3*a+i*.072f)+.016f*cs(11*a+i*.16f)+.014f*cs(a*21+.12f*i)+.014f*(randf(328*j+71*(i/4))-.5f);
}
static void shell(int length,float radius,float open){
 Sample old[65],now[65],mouth[65];
 V X=v(1,0,0),Y=up,dir=v(0,0,-1),axis=X;
 int n=mode==TITLE?52:56;
 float bore=0;
 for(int i=0;i<length;i++){
  V p=body[i];
  float z=depthOf(p);
  V f=unit(sub(body[i?i-1:0],body[i+1]));
  if(!i){
   axis=unit(cross(f,up));
   if(dot(axis,axis)<.1f)axis=v(1,0,0);
  }else{
   bore+=len(dist(p,body[i-1]),p.y-body[i-1].y);
   axis=unit(sub(axis,mul(f,dot(axis,f))));
  }
  V x=axis,y=unit(cross(x,f));
  if(!i){X=x;Y=y;dir=f;}
  // Each plate rides a broad swell with an undercut just behind it.
  float band=i*.25f;
  float ring=i%4==1?1.087f:i%4==2?1.019f:i%4==3?.978f:.949f;
  float w=radius*ring*(1-.079f*ss(5,26,bore)+.022f*sine(.4f*bore-time*2.3f));
  if(!i)w=radius;
  int away=p.y<field(p.x,p.z)-radius*1.85f;
  if(i>0&&away&&body[i-1].y<field(body[i-1].x,body[i-1].z)-radius*1.85f){
   // Never join a hidden run to a visible point with a long chord.
   if(i+1<length&&body[i+1].y<field(body[i+1].x,body[i+1].z)-radius*1.85f)continue;
  }
  for(int j=0;j<=n;j++){
   float a=(j%n)*TAU/n;
   V normal=add(mul(x,cs(a)),mul(y,sine(a)));
   float ribs=hideScale(j%n,a,i);
   V e=add(p,mul(normal,w*ribs));
   e=add(e,mul(f,radius*(.025f*sine(5*a+i*.19f)+.019f*cs(12*a+i*.32f))));
   float l=normal.x*.74f+normal.y*.63f+normal.z*.33f;
   float rim=ss(.53f,.015f,absf(dot(normal,unit(sub(cam,e)))));
   float edge=(i%4==1?22:i%4==2?0:i%4==3?-6:-16);
   float key=24+43*ss(-.07f,.83f,l)+10*l+1.02f*edge;
   key+=rim*(9+40*ss(-.13f,.41f,l));
   key+=8*(randf((j%n)*511+i*35)-.5f);
   if(i==0)key=38+63*ss(-.4f,.82f,l);
   now[j]=sample3(e,a*radius,band,key);
   if(!i)mouth[j]=now[j];
   if(j&&i&&z>-radius*1.3f&&!(away&&body[i-1].y<field(body[i-1].x,body[i-1].z)-radius*1.85f)){
    skin(old[j-1],old[j],now[j],now[j-1],PLATE);
    // Broken mineral spines, bright only where the edge catches light.
    if(i%4==1&&randf(j+i*533)>.43f){
     V tip=add(e,sub(mul(normal,radius*.056f),mul(f,radius*.16f)));
     U c=haze(scaleInk[(int)clamp((key+9)*.125f,1,15)],z);
     tri(now[j-1].p,now[j].p,project(tip),c);
    }
   }
  }
  for(int j=0;j<=n;j++)old[j]=now[j];
 }
 V p=body[0];
 float z=depthOf(p);
 if(z<.5f)return;
 // A recessed, scalloped lip. The outermost ring is shared with the hide,
 // so no slivers of sky can show between the throat and the shell.
 V throat=sub(p,mul(dir,radius*1.08f));
 for(int k=0;k<5;k++){
  for(int j=0;j<=n;j++){
   float a=(j%n)*TAU/n;
   V u=add(mul(X,cs(a)),mul(Y,sine(a)));
   float lip=.055f*cs(5*a)+.026f*sine(13*a)+.019f*cs(17*a);
   float depth[]={.106f,.149f,.041f,-.43f,-1.08f};
   float span[]={.939f,.863f,.808f,.682f,.32f};
   float shine[]={68,46,25,12,5};
   float rad=span[k]*(1+.034f*cs(3*a)+.02f*cs(7*a))*mix(1,open,ss(0,2,k));
   V q=add(add(p,mul(dir,radius*(depth[k]+lip))),mul(u,radius*rad));
   float light=shine[k]+(u.x*28+u.y*23+randf(j%n)*26)*(1-.22f*k);
   now[j]=sample3(q,a*radius,(k+1)*.21f,light);
   if(j){
    skin(mouth[j-1],mouth[j],now[j],now[j-1],k<2?PLATE:INNER);
    if(k==4)tri(now[j-1].p,now[j].p,project(throat),haze(0x03070b,z));
   }
  }
  for(int j=0;j<=n;j++)mouth[j]=now[j];
 }
 for(int j=3;j>=0;j--)for(int i=0;i<n*3;i++){
  float a=TAU*(i+.31f*j)/(n*3);
  V u=add(mul(X,cs(a)),mul(Y,sine(a))),ortho=cross(u,dir);
  float uneven=randf(479*j+i);
  float fold=1+.034f*cs(3*a)+.02f*cs(7*a);
  V q=add(p,mul(dir,radius*(.108f-.212f*j+.055f*cs(a*5)+.024f*sine(13*a))));
  V s=add(q,mul(u,radius*(.845f-.063f*j)*open*fold));
  V e=add(add(q,mul(u,radius*(.542f-.065f*j+.229f*uneven)*open)),mul(dir,radius*(.112f+.02f*uneven)));
  e=add(e,mul(ortho,.041f*radius*sine(i*34)));
  V bend=add(lerp(s,e,.55f),mul(dir,radius*.047f));
  S a0=project(s),a1=project(add(s,mul(ortho,radius*.023f))),b=project(e),m=project(bend);
  U color=haze(tint(rock[30],sand[124],(.36f+.64f*randf(i+923*j))*(1-j*.29f)),z);
  tri(a0,a1,m,color);tri(a1,m,b,color);
  if((!j&&i%2==0)||i%3==1)streak(m,b,color,1);
  if(j==0&&i%3==0)streak(a0,m,haze(rock[67],z),1);
 }
}
static void tracks(void){
 for(int i=0;i<N(prints)&&i<nprint;i++){
  Mark a=prints[i];if(!visible(a.p,.3f)||time-a.phase>22)continue;
  float f=ss(22,11,time-a.phase);
  V x=v(a.side*.064f,0,-a.speed*.064f),z=v(a.speed*.139f,0,a.side*.139f);
  V p=a.p;p.y+=.017f+swell(p.x,p.z);
  // Shape the heel, arch and toe separately. At phone portrait angles
  // the trailing footfalls pass very close to the bottom of the lens.
  if(depthOf(p)<.42f)continue;
  const float width[]={.39f,.82f,.84f,.52f,.79f,1,.88f,.35f};
  V left={0},rightEdge={0};
  for(int j=0;j<8;j++){
   V q=add(p,mul(z,j*(2.f/7)-1));
   q.y+=field(q.x,q.z)-field(p.x,p.z);
   V a0=sub(q,mul(x,width[j])),b0=add(q,mul(x,width[j]));
   if(j){
    U c=tint(sand[63],sand[j==7?79:j==4?48:j==1?43:31],f);
    face(left,rightEdge,b0,a0,c);
   }
   left=a0;rightEdge=b0;
  }
 }
 if(life>0)device(lure,ss(.49f,.77f,beat));
 if(locationKnown()||(life>0&&beast.state==SEEK&&!inStorm())){
  int mark=beast.state==LOCK;
  V p=mark?impact:lure;
  float radius=mark?hitRadius:4.1f*(1-beat/.77f);
  for(int i=0;i<270;i++){
   float a=TAU*i/270;
   float r=radius+.18f*randf(i);
   float x=p.x+cs(a)*r,z=p.z+sine(a)*r;
   V b=land(x,z);b.y+=swell(x,z)+.1f+.16f*randf(i+(int)(time*18));
   S q=project(b);
   if(mark&&warningSpan<lockSpan){
    // Let the crest of blowing sand catch light at the final reveal.
    dotP(q.x,q.y+1,q.z,0x904523);
    dotP(q.x,q.y,q.z,i%3?0xffdc91:0xffad59);
   }else dotP(q.x,q.y,q.z,mark?i%2?sand[124]:0xf39e51:sand[121]);
   if(mark&&i%3==0){
    b.y+=.62f*fract(time*2+randf(i));S d=project(b);
    dotP(d.x,d.y,d.z,sand[121]);
   }
  }
 }
}
// The arc follows the terrain where it re-enters. Past either end the
// spine continues down at full diameter, far below the lowest local sand.
static V erupt(float t){
 float distance=t*8.76f*(t<0?.36f:1.f);
 V p=add(impact,mul(strikeDir,distance));
 float floor=field(p.x,p.z),start=field(impact.x,impact.z);

 float h=1.25f+7.16f*sine(t*1.67f)-t*.76f;
 if(t<0)h=1.25f+12*t;
 if(t>1.72f)h=1.92f-(t-1.72f)*13;
 p.y=mix(start,floor,ss(.63f,2.03f,t))+h;
 p.y=minf(p.y,floor+mix(15,-8,ss(1.82f,2.89f,t)));
 if(t<-.52f)p.y=minf(p.y,floor-9*ss(-.52f,-1.33f,t));
 return p;
}
static V breachAxis(void){
 float side=absf(impact.x-hero.p.x)<1.12f&&orbitSide!=0?orbitSide:impact.x>hero.p.x?1:-1;
 // For a strike behind the runner, keep the head in profile as the
 // camera moves out to the side of the wake.
 float rear=ss(1,9,hero.p.z-impact.z);
 float width=mix(.79f,.143f,rear);
 return v(side*width,0,-root(1-width*width));
}
static void bury(int n,float radius){
 // The last few rings are always covered, even when the slope below a
 // trailing ride is steeper than the slope under the head.
 for(int j=n-17;j<=n;j++){
  V *p=body+j;
  float below=field(p->x,p->z)-3.6f*radius;
  p->y=mix(p->y,minf(p->y,below),ss(n-17,n-1,j));
 }
}
// Fans break along both banks where the body parts the surface.
static void spray(V p,float radius,float strength,int amount){
 if(strength<=0||!visible(p,radius*2.8f))return;
 for(int i=0;i<amount;i++){
  float u=randf(i+127),a=randf(i*374)*TAU;
  float k=fract(time*(.51f+randf(47+i)*.79f)+u*5);
  float r=radius*(.72f+k*(.57f+.89f*randf(i+409)));
  V g=land(p.x+cs(a)*r-k*k*2,p.z+sine(a)*r);
  g.y+=.076f+strength*(.22f+randf(i+897)*3.6f)*4*k*(1-k);
  S s=project(g);
  if(s.z<1)continue;
  U c=haze(sand[(int)(44+80*randf(i+31))],s.z);
  dotP(s.x,s.y,s.z,c);
  if(i%5==0&&F/s.z>8)dotP(s.x+1,s.y,s.z,c);
 }
}
// Windblown dust is a bank of small, irregular volumes. Integrate the
// visible chord of each puff, using the first solid surface for the far
// limit. A boot or a rock can pass through the cloud.
static void puff(V p,float size,float lift,float amount,float key,U id){
 if(amount<.02f)return;
 S s=project(p);
 if(s.z<size+.5f)return;
 float w=F*size/s.z,h=w*lift;
 if(w<.76f||s.x+w<0||s.x-w>=W||s.y+h<0||s.y-h>=H)return;
 float rx=1/w,ry=1/h;
 U base=haze(tint(sand[(int)clamp(key,0,118)],fog,.26f),s.z);
 U litEdge=tint(base,sand[125],.62f);
 for(int y=maxf(0,fl(s.y-h));y<minf(H,s.y+h);y++){
  float v=(y+.5f-s.y)*ry;
  float along=1-v*v;
  for(int x=maxf(0,fl(s.x-w));x<minf(W,s.x+w);x++){
   float u=(x+.5f-s.x)*rx;
   float chord=along-u*u;
   if(chord<=0)continue;
   int k=x+W*y;
   if(dep[k]<=s.z-size)continue;
   float turbulent=noise(2.5f*u+id*.75f,2.1f*v+id*.23f);
   float rho=chord+.63f*(turbulent-.61f);
   if(rho<=0)continue;
   float r=root(rho);
   float cover=clamp(r+(dep[k]-s.z)/size,0,2*r)*amount;
   U c=tint(base,litEdge,ss(.07f,.95f,u*.61f-v*.82f+.27f*turbulent));
   pix[k]=tint(pix[k],c,fl(cover*22)/22.f);
  }
 }
}
static void fountains(V p,float radius,float strength){
 if(strength<.06f||depthOf(p)<3)return;
 for(int i=0;i<31;i++){
  float a=TAU*randf(i*697+13);
  float drift=fract(time*(.57f+.61f*randf(i+4))+randf(78+i));
  float width=radius*(.68f+.83f*drift+.19f*randf(i+97));
  V q=land(p.x+width*cs(a)+drift*drift*airX*.141f,p.z+width*sine(a));
  q.y+=strength*drift*(2.2f+randf(i+9)*3.25f);
  float pressure=strength*ss(0,.31f,drift)*ss(1,.48f,drift);
  puff(q,(1.1f+drift*.96f)*(.63f+randf(i+21)*.48f),.52f+randf(i+916)*.7f,.32f*pressure,66+29*cs(a)+17*drift,75+i);
 }
}
// Only sand along an actual exposed crest can be lofted. Each stream
// advances in the same world-space gust as the two ends of the scarf.
static void spindrift(void){
 float energy=ss(1.15f,7.25f,absf(airX));
 if(energy<.01f||storm>.62f)return;
 int startX=(int)fl(cam.x/8),startZ=(int)fl(cam.z/8);
 for(int j=startZ-1;j<=startZ+10;j++)for(int i=startX-10;i<=startX+10;i++){
  U id=hash(i*319+j*47);
  int x=i*8+fl(8*randf(id+137)),z=j*8+fl(8*randf(id+389));
  if(x<-OX+4||x>=MX-OX-4||z<-OZ+4||z>MZ-OZ-4)continue;
  int k=x+OX+(z+OZ)*MX;
  if(curve[k]<72||solid[k]>30||occluded[k]>151)continue;
  V p=land(x,z);float d=depthOf(p);
  float power=energy*ss(6,18,d)*ss(76,46,d);
  if(power<.04f||!visible(p,8))continue;
  for(int q=0;q<3;q++){
   float f=fract(time*(.43f+randf(id+q)*.26f)+randf(id+3)+q/3.f);
   V a=add(p,v(airX*.89f*f,.21f+.68f*sine(f*PI),f*.65f));
   a.y=maxf(a.y,field(a.x,a.z)+.13f);
   puff(a,1.36f+2.21f*f,.16f,power*.174f*sine(f*PI),101,id%241+q);
   // Short gusts lift a few grains into the light, then drop them back.
   if(q==0)for(int j=0;j<13;j++){
    float phase=fract(f+randf(id+19*j));
    float k=phase*phase*(2-phase),lift=sine(PI*phase);
    V b=add(p,v(airX*.89f*k+(randf(id+j)-.5f)*2.1f,
                 lift*(.23f+.68f*randf(31*j+id)),randf(id+41*j)-.4f));
    b.y=maxf(b.y,field(b.x,b.z)+.026f);
    S tip=project(b);
    if(tip.x<1||tip.x>=W-1||tip.y<0||tip.y>=H)continue;
    int index=(int)tip.y*W+(int)tip.x;
    if(dep[index]<tip.z)continue;
    U grain=tint(pix[index],sun,lift*power*(.22f+.43f*randf(id+3*j)));
    dotP(tip.x,tip.y,tip.z,grain);
   }
  }
 }
}
static void worm(void){
 Worm b=beast;
 float intro=time-bootTime;
 if(mode==TITLE||((mode==WALK||mode==PAUSE)&&region==0&&intro<1.25f&&b.state==REST)){
  float t=.66f*sine(.58f*time);
  float dive=mode==TITLE?0:ss(0,1.23f,intro);
  for(int i=0;i<=JOINTS;i++){
   float f=i*(1.f/45);
   V p=v(12.69f-7.66f*portraitMix()+22.5f*f+5.27f*f*f-1.24f*t,7.45f+.78f*t+4.72f*sine(3.56f*f)-7.6f*f*f,30+24*f+2.3f*sine(f*5.11f));
   p.x-=dive*3.37f;p.z-=dive*6;
   p.y-=dive*(19+3*cs(f*5));
   body[i]=p;
  }
  bury(JOINTS,4.05f);
  shell(JOINTS,4.05f,.977f-.15f*dive);
  int end=3;
  while(end<JOINTS&&body[end].y>field(body[end].x,body[end].z))end++;
  fountains(body[end],4.36f,1.19f*(1-dive));
  spray(body[end],4.56f,1.22f*(1-dive),1180);
  if(dive>0)fountains(body[0],4.15f,ss(.1f,.38f,dive)*ss(1,.6f,dive));
 }else if(b.state==RIDE||(b.state==SINK&&retreat==2)){
  for(int j=0;j<=JOINTS;j++){
   V p=seat(j);
   if(b.state==SINK){
    p=add(p,mul(b.dir,b.age*15));
    p.y-=ss(0,1.02f,b.age)*(13+maxf(0,p.y-field(p.x,p.z)));
   }
   p.y-=12*ss(20,57,j);
   if(b.state==RIDE&&b.age<1.04f){
    V from=erupt(ridePhase+b.age*.77f-j*.046f);
    float lead=ss(0,1.04f,b.age);
    p=lerp(from,p,lead);
    // Carry a full turn through the camera-facing side. Interpolating
    // opposing tangents directly would collapse half the shoulder.
    float arc=sine(PI*lead);
    V crosswind=mul(right(strikeDir),strikeDir.x>0?-1:1);
    p=add(p,mul(crosswind,arc*clamp((j-6)*.55f,-4,11)));
    // Lift the shoulder first, letting the tail follow below the sand.
    p.y+=1.63f*arc*ss(25,7,j);
   }
   body[j]=p;
  }
  bury(JOINTS,3.31f);
  shell(JOINTS,3.31f,.92f);
  if(b.state==SINK){
   fountains(body[7],3.53f,ss(1,.34f,b.age));spray(body[7],3.36f,ss(.86f,.17f,b.age),680);
  }else if(b.age<.94f)fountains(impact,3.4f,ss(.94f,.15f,b.age));
  if(b.state==RIDE&&boarding>=.06f){
   int rib=6+(int)(ss(1.52f,2.36f,ridePhase)*18*boarding);
   V hook=add(body[rib],v(0,3.38f,0));
   for(int j=-1;j<=1;j+=2){
    V a=gloves[j>0],c=add(hook,v(j*.91f,0,0));
    V sag=lerp(a,c,.5f);sag.y-=.33f*boarding;
    streak(project(a),project(sag),cloth[LINEN][6],1);
    streak(project(sag),project(c),cloth[LEATHER][6],1);
   }
  }
 }else if((b.state>=BREACH&&!retreat)||(b.state==LOCK&&b.age>lockSpan-.38f)){
  float u=b.state==LOCK?b.age-lockSpan:b.state==BREACH?b.age:ridePhase+b.age*1.45f;
  if(mode==DEAD)u=minf(.607f,deadTime*.76f);
  if(b.state==LOCK)strikeDir=breachAxis();
  for(int j=0;j<=JOINTS;j++){
   float t=u-j*.046f;
   V p=erupt(t);
   if(mode==DEAD){
    p=add(impact,v(0,0,-t*10));
    p.y=field(impact.x,impact.z)+1.05f+2.47f*sine(maxf(-.45f,t)*3.6f)-13*ss(-.11f,-1.35f,t);
   }
   if(b.state==SINK){
    float bury=ss(.12f,1.31f,b.age);
    p.y-=bury*(11+maxf(0,p.y-field(p.x,p.z)));
   }
   body[j]=p;
  }
  float radius=mode==DEAD?4.9f:3.32f;
  bury(JOINTS,radius);
  shell(JOINTS,radius,1);
  if(mode!=DEAD){
   fountains(impact,3.72f,ss(-.18f,.27f,u)*ss(2.95f,1.61f,u));
   fountains(erupt(1.79f),3.55f,ss(1.21f,1.71f,u)*ss(3.31f,2.13f,u));
   spray(impact,3.42f,ss(-.22f,.21f,u)*ss(2.91f,1.22f,u),685);
   spray(erupt(1.79f),3.32f,ss(1.1f,1.77f,u)*ss(3.28f,1.99f,u),740);
  }
 }
 spindrift();
 for(int i=0;i<N(grit);i++)if(grit[i].t>0){
  Grain g=grit[i];S a=project(g.a);if(a.z<.22f)continue;
  float t=g.t/g.ttl;if(g.c==2&&t<.23f)continue;
  int w=clamp(g.size*t*F/a.z,1,g.c==2?2:4);
  U c=sand[(int)clamp(randf(i)*81+38+t*14,8,127)];
  for(int j=0;j<w;j++)for(int k=0;k<w;k++)dotP(a.x+j,a.y+k,a.z,c);
 }
 // Airborne saltation. Following the camera in a wrapping volume keeps
 // individual grains continuous across long traversals.
 for(int i=0;i<315+localWind*800;i++){
  float x=fract(randf(i)+(blownX*(.4f+.2f*randf(i+89))-cam.x)/65)*65-32;
  float z=fract(randf(i+521)+(blownZ*.67f-cam.z)/53)*53;
  V a=land(cam.x+x,cam.z+z);
  a.y+=.11f+randf(i+4126)*(.4f+1.41f*ss(.66f,1,randf(i+73)))+.088f*wind;
  S q=project(a);
  if(q.z>1)dotP(q.x,q.y,q.z,randf(i+28)>.4f?sand[106]:sand[60]);
 }
}
