// The two machines share construction. One waits at the landing. The
// other banks through the pass beyond the perimeter, trailing a stream
// sampled along its recent trajectory.
static void fairing(float a,float b,float y,float z,float w,float d,U color){
 Ring skin[]={
  {local(a,y,z),w*.51f,d*.54f,COAL},
  {local(mix(a,b,.061f),y,z),w*.9f,d*.88f,color},
  {local(mix(a,b,.16f),y,z),w,d,color},
  {local(mix(a,b,.82f),y,z),w,d,color},
  {local(mix(a,b,.87f),y,z),w*.99f,d,PEN},
  {local(mix(a,b,.904f),y,z),w*.95f,d*.97f,color},
  {local(b,y,z),w*.74f,d*.75f,color},
  {local(b+.019f,y,z),.001f,.001f,color}};
 LOFT(skin,AY,12);
}
static void skiff(Vec centre,V bearing,float roll,int ride){
 Vec side=lift(perp(bearing),0);
 float s=ride?1.31f:.892f;
 base=centre;
 AX=vm(lift(bearing,0),s);AY=vm(va(vm(Y,cs(roll)),vm(side,sn(roll))),s);
 AZ=vm(va(vm(side,cs(roll)),vm(Y,-sn(roll))),s);
 U gold=ride?0xd5c4ac:0xffce08;
 // Narrow bridge between insulated casings.
 cube(.054f,.032f,0,2.37f,.27f,.431f,PEN);
 cube(.209f,.095f,0,1.81f,.247f,.451f,0x976249);
 fairing(-1.29f,-.267f,.017f,0,.335f,.323f,0x514956);
 fairing(-1.09f,-.39f,.061f,0,.366f,.357f,gold);
 fairing(.231f,1.561f,.024f,0,.372f,.329f,gold);
 fairing(1.559f,1.62f,.024f,0,.283f,.272f,PEN);
 fairing(1.612f,1.661f,.024f,0,.181f,.194f,0x786153);
 cube(.935f,.341f,0,1.02f,.1f,.361f,gold);
 for(int j=-1;j<=1;j+=2){
  cube(.041f,-.021f,j*.42f,.094f,.083f,.59f,COAL);
  cube(.121f,-.139f,j*.626f,1.23f,.051f,.181f,gold);
  fairing(-.572f,.446f,-.108f,j*.625f,.081f,.077f,0x63535b);
  fairing(.216f,.786f,-.109f,j*.625f,.068f,.076f,gold);
  cube(-.756f,.149f,j*.321f,.497f,.194f,.118f,gold);
  if(shadowPass)continue;
  cube(-.737f,.152f,j*.38f,.263f,.115f,.071f,PEN);
  cube(.871f,.009f,j*.318f,.962f,.251f,.108f,gold);
  cube(1.162f,.008f,j*.376f,.314f,.178f,.029f,PEN);
  for(int k=-2;k<=2;k++){
   cube(1.161f+k*.053f,.009f,j*.397f,.022f,.144f,.018f,0x867659);
   cube(-.739f+k*.046f,.153f,j*.422f,.021f,.088f,.013f,0x988670);
  }
  cube(.651f,.047f,.382f*j,.259f,.103f,.018f,0xd5371b);
  cube(.579f,.047f,.396f*j,.062f,.057f,.011f,WHITE);
  cube(.697f,-.101f,.383f*j,.457f,.024f,.016f,COAL);
  for(int k=0;k<3;k++){
   float h=-.103f+.066f*k;
   taper(local(-.577f,h,j*.27f),local(.435f,h,j*.27f),.023f,.023f,k==0?0xd27e41:PEN);
  }
  taper(local(-.192f,.031f,j*.244f),local(.141f,-.081f,j*.583f),.029f,.026f,PEN);
  taper(local(.372f,.215f,j*.199f),local(.202f,.524f,j*.259f),.026f,.039f,COAL);
  taper(local(-.43f,.276f,j*.204f),local(-.765f,.851f,j*.196f),.018f,.006f,PEN);
 }
 if(shadowPass)return;
 cube(.685f,.407f,.012f,.44f,.054f,.237f,COAL);
 for(int j=0;j<5;j++)cube(.538f+.07f*j,.434f,0,.034f,.023f,.241f,gold);
 cube(-.151f,.229f,0,.611f,.098f,.327f,0x392836);
 cube(-.388f,.268f,0,.12f,.193f,.417f,0xac3e25);
 for(int j=-1;j<=1;j+=2){
  for(int i=0;i<6;i++){
   float u=.466f+i*.148f;
   cube(u,.128f,.376f*j,.023f,.023f,.023f,PEN);
   cube(u,.343f,.159f*j,.022f,.023f,.022f,PEN);
  }
  for(int i=0;i<5;i++){
   float u=-.931f+i*.111f;
   cube(u,.255f,.289f*j,.032f,.041f,.036f,PEN);
   taper(local(u,.373f,.142f*j),local(u,.313f,.243f*j),.011f,.008f,PEN);
  }
  taper(local(-.93f,.411f,.079f*j),local(-.59f,.409f,.079f*j),.014f,.012f,COAL);
  cube(1.394f,.344f,j*.141f,.077f,.059f,.074f,PEN);
  cube(.351f,.29f,j*.219f,.095f,.149f,.065f,0xad7823);
  taper(local(-1.14f,.131f,.171f*j),local(-1.32f,.202f,.19f*j),.022f,.021f,PEN);
  oval(local(-1.35f,.196f,.177f*j),AX,AY,.073f,.021f,.068f,LIT|EMBER);
 }
 cube(-.016f,.286f,0,.457f,.026f,.222f,0x67403b);
 for(int j=0;j<5;j++)cube(j*.076f-.198f,.302f,0,.021f,.018f,.233f,COAL);
 cube(.916f,.395f,0,.021f,.026f,.355f,PEN);
 if(ride){
  Vec hip=local(-.191f,.371f,0),neck=local(.091f,.829f,0);
  taper(hip,neck,.182f,.248f,0x873339);
  oval(local(.179f,.989f,0),AY,AZ,.173f,.196f,.165f,COAL);
  cube(.263f,1.029f,0,.213f,.05f,.321f,0xe99b50);
  for(int j=-1;j<=1;j+=2){
   Vec knee=local(.189f,.369f,j*.234f),elbow=local(-.025f,.614f,j*.304f);
   taper(hip,knee,.112f,.093f,COAL);
   taper(knee,local(.044f,-.071f,j*.351f),.087f,.066f,COAL);
   taper(neck,elbow,.113f,.071f,0xcb4226);
   taper(elbow,local(.219f,.51f,j*.283f),.073f,.051f,0xac3e27);
  }
 }
}
static Vec course(float t){
 float u=24.01f-t*12.071f;
 float v=-6.372f+1.12f*sn(t*2.1f)+.32f*cs(t*4.05f);
 return lift(inverse(u,v,0),.85f+.24f*sn(6*t)+.92f*interval(t,1.127f,1.593f,1.657f,2.13f));
}
static void cloud(Vec pos,float size,U key,U pigment){
 if(size<.015f||px(flat(pos))<-zoom*size*2||px(flat(pos))>W+zoom*size*2)return;
 for(int j=0;j<4;j++){
  float t=grain(key+j*19);
  float r=(.47f+t*.42f)*size;
  Vec c=va(pos,Q(size*(grain(key+j)-.5f)*1.7f,size*(t-.4f),size*(grain(key+17*j)-.5f)*1.65f));
  oval(c,Y,X,r,r*(.66f+.28f*t),r*.94f,LIT|pigment);
 }
}
static void flight(void){
 if(!level&&onstage(P(24.006f,16.53f),1.981f)){
  object(230);
  for(int i=1;i>=0;i--){
   shadowPass=i;
   skiff(Q(24.006f,.483f+.021f*sn(cel()*2.83f),16.53f),unit(P(.941f,-.373f)),.04f*sn(cel()*1.94f),0);
  }
 }
 float t=cel()+.535f+level*.68f;
 t-=7.55f*(int)(t/7.55f);
 if(t>5.44f)return;
 Vec h=course(t),dir0=norm(vs(course(t+.021f),h));
 V dir=unit(flat(dir0));float roll=.34f*cs(t*2.97f);
 object(231);
 for(int i=1;i>=0;i--){shadowPass=i;skiff(h,dir,roll,1);}
 Vec prev[3],normal[3];
 for(int j=0;j<=40;j++){
  float u=t-.091f-.038f*j;
  Vec point=course(u);
  V side=perp(unit(flat(vs(course(u+.01f),point))));
  for(int k=-1;k<=1;k++){
   int ix=k+1;
   Vec p=off(point,lift(side,0),k*.797f);
   if(k)p.y=p.y*.545f-.066f;
   Vec axis=vm(norm(va(Y,lift(side,.61f))),k?.026f:.143f*(1-j*.011f));
   if(j){
    object(k?236:235);
    panel(vs(prev[ix],normal[ix]),va(prev[ix],normal[ix]),va(p,axis),vs(p,axis),LIT|(k?0xfff4de:0xff2412));
   }
   prev[ix]=p;normal[ix]=axis;
  }
  if(j%2==0){
   object(237);
   Vec dust=point;dust.y=.063f+j*.011f;
   cloud(dust,(.187f+j*.017f)*ease(j,39,18),salt((int)(u*20+600)),0xffdfa7);
  }
 }
}
