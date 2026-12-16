// Rigid joint fittings over the weighted cloth. All trim, reflected glass,
// straps and seams travel with the corresponding part of the skeleton.
static void axisAt(Joint j){base=j.p;AX=j.x;AY=j.y;AZ=j.z;}
static void strap(Joint b,float y,float h,float r,U c){
 Vec a=off(b.p,b.y,y);
 Ring v[]={{a,r*.93f,r*.95f,c},{off(a,b.y,h*.18f),r,r*1.04f,c},
 {off(a,b.y,h*.86f),r,r*1.04f,c},{off(a,b.y,h),r*.98f,r,c}};
 LOFT(v,b.x,10);
}
static void helmet(Joint b,int id,int chief){
 axisAt(b);
 U ivory=id?(chief?0xffc427:0x8b8a95):0xfff3e6;
 U band=chief?0x34242b:id?0xe6aa5d:LIT|EMBER;
 // Raised shell with a recessed gasket, enamel brow band and smoked glass.
 Ring shell[]={{local(0,-.026f,0),.087f,.11f,COAL},{local(0,.006f,0),.156f,.169f,COAL},
  {local(0,.036f,0),.171f,.189f,ivory},{local(0,.158f,0),.182f,.192f,ivory},
  {local(0,.172f,0),.184f,.196f,PEN},{local(0,.18f,0),.184f,.195f,band},
  {local(0,.217f,0),.163f,.178f,band},{local(0,.226f,0),.154f,.166f,PEN},
  {local(0,.234f,0),.145f,.157f,ivory},{local(0,.28f,-.009f),.072f,.096f,ivory},
  {local(0,.292f,-.009f),.0001f,.001f,ivory}};
 LOFT(shell,AX,16);
 Ring mask[]={{local(0,.018f,.109f),.075f,.078f,COAL},{local(0,.052f,.101f),.142f,.121f,PEN},
  {local(0,.107f,.103f),.161f,.13f,0x19151d},{local(0,.159f,.099f),.164f,.13f,0x24212b},
  {local(0,.181f,.103f),.162f,.114f,PEN},{local(0,.185f,.103f),.062f,.066f,ivory}};
 LOFT(mask,AX,14);
 oval(local(.028f,.078f,.219f),AY,AX,.071f,.036f,.013f,LIT|(id?0x958479:0xf3c9a6));
 oval(local(-.061f,.132f,.221f),AY,AX,.017f,.031f,.012f,LIT|WHITE);
 cube(.003f,.284f,-.014f,.056f,.028f,.137f,COAL);
 cube(.003f,.297f,-.009f,.03f,.019f,.055f,ivory);
 for(int j=-1;j<=1;j+=2){
  oval(local(.172f*j,.097f,.014f),AX,AY,.082f,.03f,.071f,PEN);
  oval(local(.192f*j,.097f,.014f),AX,AY,.054f,.019f,.049f,ivory);
  oval(local(.209f*j,.097f,.014f),AX,AY,.019f,.008f,.022f,COAL);
 }
}
static void streamer(Joint b,Actor*g,float collapse){
 // Each station sees a later phase of the travelling wave. Wind picks up
 // the tail during a run. The forked end drags after a turn.
 float motion=sat(g->pace*.32f),time=(int)(clocktime*20)*.05f;
 Vec prev=map(b,Q(.126f,.327f,-.152f)),lo=prev,hi=prev;
 Vec heading=norm(vmix(Q(-.93f,-.16f,.33f),vm(b.z,-1),.31f+.6f*motion));
 for(int j=0;j<=13;j++){
  float f=j/13.f,sn1=sn(7.3f*time-f*7.8f),sn2=sn(time*10.7f-10*f);
  Vec delta=va(heading,va(vm(b.x,.26f*sn1-.71f*f*g->lean),Q(0,(1-motion)*(-.24f-.18f*f)+.51f*sn2,0)));
  Vec p=j?off(prev,norm(delta),.084f):prev;
  p.y=max(.041f,p.y-collapse*f*.049f);
  Vec w=vm(norm(va(Y,vm(b.x,sn1*.93f))),.081f*(1-.51f*f));
  Vec l=vs(p,w),h=va(p,w);
  if(j==13)l=off(l,heading,-.104f);
  if(j)panel(lo,hi,h,l,LIT|(sn2>.48f?0xff4b26:sn2<-.64f?0xc71c18:0xf62b1b));
  prev=p;lo=l;hi=h;
 }
}
static void suit(Actor*g,int id,Performance *q){
 int chief=g->kind==2;
 Joint b=bones[1],hip=bones[0];
 plate=(U)(id+1)<<24;
 haze=0;under=1;keyPower=.8f;
 flashRed=!id?q->kick*.9f:id==victim?.89f*sat(g->hit*7):0;
 U fabric=chief?0xffb527:id?0x64606b:0xffede0;
 U pad=chief?0xf2c782:id?0x857e7b:0xe7d5cd;
 U trim=chief?0x9a281d:id?0xd99345:LIT|EMBER;
 pigment[0]=fabric;pigment[1]=COAL;pigment[2]=PEN;pigment[3]=COAL;
 pigment[4]=COAL;pigment[5]=pad;pigment[6]=pad;pigment[7]=trim;pigment[8]=fabric;
 SKIN(uniform);SKIN(hands);SKIN(shoes);
 axisAt(b);
 // Gasket, loose upper sleeves, segmented forearms, knee pads and gaiters.
 oval(local(0,.292f,0),AY,AX,.223f,.093f,.196f,PEN);
 oval(local(0,.329f,0),AY,AX,.219f,.067f,.2f,trim);
 for(int k=0;k<2;k++){
  int i=3+5*k,j=k?1:-1;
  Joint arm=bones[i+3],fore=bones[i+4],leg=bones[i],shin=bones[i+1];
  oval(map(arm,Q(0,-.098f,0)),arm.y,arm.x,.096f,.186f,.103f,fabric);
  strap(arm,-.162f,.03f,.098f,trim);
  strap(arm,-.25f,.028f,.083f,COAL);
  oval(map(fore,Q(0,-.092f,0)),fore.y,fore.x,.081f,.153f,.079f,pad);
  strap(fore,-.218f,.073f,.071f,COAL);strap(fore,-.225f,.021f,.073f,0xf9ae54);
  oval(map(leg,Q(.031f*j,-.174f,.018f)),leg.y,leg.x,.108f,.207f,.121f,fabric);
  strap(leg,-.366f,.052f,.105f,PEN);
  oval(map(shin,Q(0,.006f,.071f)),shin.y,shin.x,.091f,.103f,.045f,pad);
  strap(shin,-.089f,.044f,.091f,COAL);
  strap(shin,-.369f,.177f,.091f,0x383041);
  strap(shin,-.241f,.018f,.097f,0x947a61);
  axisAt(leg);cube(j*.111f,-.155f,.019f,.088f,.211f,.149f,pad);
  cube(j*.157f,-.118f,.019f,.016f,.024f,.149f,COAL);
 }
 axisAt(b);
 cube(0,.158f,.146f,.276f,.267f,.084f,COAL);
 for(int j=-1;j<=1;j+=2){
  taper(local(.09f*j,.024f,.201f),local(.15f*j,.273f,.165f),.025f,.019f,0xc78c55);
  for(int i=0;i<3;i++)cube(j*.059f,.083f+i*.064f,.198f,.063f,.021f,.036f,0xf0a441);
 }
 // Rounded life support pack with a metal lip, fasteners and two tanks.
 Ring pack[]={{local(0,-.142f,-.185f),.13f,.085f,COAL},{local(0,-.106f,-.193f),.216f,.127f,COAL},
  {local(0,-.082f,-.197f),.221f,.135f,fabric},{local(0,.271f,-.197f),.214f,.135f,fabric},
  {local(0,.31f,-.184f),.19f,.103f,pad},{local(0,.331f,-.179f),.135f,.08f,pad},
  {local(0,.333f,-.179f),0,0,pad}};
 LOFT(pack,AX,12);
 cube(0,.112f,-.323f,.274f,.288f,.043f,COAL);
 cube(0,.11f,-.338f,.24f,.244f,.038f,pad);
 cube(.001f,.134f,-.36f,.169f,.112f,.03f,trim);
 for(int i=0;i<3;i++)cube(.011f,.138f+i*.025f,-.378f,.119f,.012f,.014f,COAL);
 cube(.069f,.026f,-.365f,.052f,.05f,.024f,COAL);
 for(int j=-1;j<=1;j+=2){
  oval(local(.175f*j,.076f,-.252f),AY,AX,.056f,.219f,.074f,pad);
  cube(.174f*j,.076f,-.264f,.098f,.043f,.132f,COAL);
  oval(map(hip,Q(.176f*j,.019f,.03f)),hip.y,hip.x,.071f,.123f,.083f,COAL);
 }
 helmet(bones[2],id,chief);
 if(!id)streamer(b,g,q->land);
 axisAt(b);
}
