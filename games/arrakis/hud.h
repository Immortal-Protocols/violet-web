static const U ivory=0xffefd2,coal=0x2a160d;
static char textBuf[128];static int indexBuf;
static void put(const char*s){
 while(*s&&indexBuf<120)textBuf[indexBuf++]=*s++;
 textBuf[indexBuf]=0;
}
static void num(int val){
 if(val>9)num(val/10);
 textBuf[indexBuf++]='0'+val%10;textBuf[indexBuf]=0;
}
static char* format(const char*s,int n,const char*t){
 indexBuf=0;put(s);num(n);put(t);return textBuf;
}
#include "inscription.h"
static void wash(U c,float op){int a=256*sat(op);loop(i,W*H)page[i]=over(page[i],c,a);}
static int noHud,hover=-1,saveSize;
static int tapZone(float x,float y){
 if(mode==CONFIRM)return y>H*.205f&&y<H*.49f?1:2;
 if(mode!=PAUSE)return 0;
 if(y<H*.26f)return 1;
 if(y>H*.837f)return x<CX?7:6;
 if(y>H*.676f)return x<W*.333f?3:x<W*.667f?4:5;
 return 0;
}
static void menu(void){
 float u=wide?max(.48f,unit):W/654.f,small=bounded(wide?17*u:22*u,10,42);
 wash(0x1e110c,.74f);
 if(mode==CONFIRM){
  label(CX,H*.31f,55*u,5*u,"NEW HUNT?",1,1,1,ivory);
  label(CX,H*.415f,small,2*u,"START AGAIN AT 18 M",0,1,1,ivory);
  label(CX,H*.635f,small,2*u,"CANCEL",0,1,1,ivory);return;
 }
 label(CX,H*.146f,54*u,5*u,"RESUME",1,1,1,ivory);
 label(CX,H*.286f,small,1.5f*u,touch?"STEER LEFT OR RIGHT   /   UP TO SURGE":"A D   STEER      W S   SPEED",0,1,1,ivory);
 if(!wide){
  label(CX,H*.349f,small,1.5f*u,touch?"PULL DOWN TO DIVE":"HOLD SPACE TO DIVE",0,1,1,ivory);
  label(CX,H*.383f,small,1.5f*u,"RELEASE TO BREACH",0,1,.94f,ivory);
 }else label(CX,H*.359f,small,1.5f*u,touch?"PULL DOWN TO DIVE   /   RELEASE TO BREACH":"HOLD SPACE TO DIVE   /   RELEASE TO BREACH",0,1,1,ivory);
 if(!wide&&touch){
  label(CX,H*.435f,small,1.46f*u,"HUNT SMALLER WORMS",0,1,1,0xffc17c);
  label(CX,H*.476f,small,1.46f*u,"DIVE TO EVADE LARGER ONES",0,1,1,0xffc17c);
 }else if(!wide){
  label(CX,H*.435f,small,1.46f*u,"V  CHANGE VIEW     C  FRONT VIEW",0,1,1,0xffc17c);
  label(CX,H*.476f,small,1.46f*u,"H  HIDE HUD",0,1,1,0xffc17c);
 }else label(CX,H*.458f,small,1.5f*u,touch?"HUNT SMALLER WORMS   /   DIVE TO EVADE LARGER ONES":"V   CHANGE VIEW     C   FRONT VIEW     H   HIDE HUD",0,1,1,0xffc17c);
 if(!wide){
  label(CX,H*.54f,small*.94f,.75f*u,"36 M TRUCKS    68 M HARVESTERS",0,1,.94f,ivory);
  label(CX,H*.576f,small*.94f,.75f*u,"116 M HEAVIES",0,1,.94f,ivory);
 }else label(CX,H*.54f,small*.93f,.75f*u,"36 M TRUCKS   68 M HARVESTERS   116 M HEAVIES",0,1,.94f,ivory);
 indexBuf=0;num(total());put(" EATEN     ");num(largest);put(" BEST CHAIN     ");num((int)distRun);put(" M TRAVELLED");
 label(CX,H*(wide?.604f:.643f),small*.88f,1.49f*u,textBuf,0,1,.96f,ivory);
 label(W*.172f,H*.75f,small,1.7f*u,mute?"SOUND OFF":"SOUND ON",0,1,1,ivory);
 label(CX,H*.75f,small,1.7f*u,eye==2?"FRONT VIEW":eye?"FIRST PERSON":"CHASE VIEW",0,1,1,ivory);
 label(W*.825f,H*.75f,small,1.7f*u,reduced?"CALM CAMERA":"CAMERA SWAY",0,1,1,ivory);
 indexBuf=0;put(skyName[phaseOfDay]);put("   >");
 label(W*.277f,H*.91f,small,1.07f*u,textBuf,0,1,1,0xffcf94);
 label(W*.751f,H*.91f,small,2.0f*u,"NEW HUNT",0,1,1,0xffbc88);
}
// Measure the actual sky or land behind a label. Select warm bone or
// brown-black ink with hysteresis so lettering survives changes in elevation.
static float readings[8];static int bright[8];
static U ink(int n,float cx,float cy,float w){
 float l=0;
 loop(j,3)loop(i,13){
  int x=bounded(cx+w*(i/12.f-.5f),0,W-1),y=bounded(cy+unit*12*(j-1),0,H-1);
  U p=page[y*W+x];l+=.34f*((p>>16)&255)+.56f*((p>>8)&255)+.10f*(p&255);
 }
 readings[n]=mix(readings[n],l/39,readings[n]&&!webTurns?.72f:1);
 bright[n]=readings[n]>(webTurns?139:bright[n]?116:136);
 return bright[n]?coal:ivory;
}
static void decimal(float v){
 int n=(int)(v*10+.5f);
 num(n/10);put(".");num(n%10);
}
static void bearing(V to,const char*what,int isWorm,float size){
 float a=angle(arc(to.x,to.z)-heading);
 indexBuf=0;if(a<-.066f)put(a<-.82f?"<<   ":"<   ");
 if(isWorm){num((int)size);put(" M  ");}
 put(what);put("    ");num((int)len(to));put(" M");
 if(a>.066f)put(a>.82f?"   >>":"   >");
}
// Ray-shaded recessed metal dish and rounded moving cap. The same radius
// drives the input thresholds, including the pull-down detent.
static void thumbstick(void){
 if(!touch||mode!=PLAY||noHud||dying>0)return;
 float r=padRadius();
 float x=pressed?stickX:wide?W*.154f:CX;
 float y=pressed?stickY:wide?H*.767f:H*.837f;
 float alpha=pressed?.93f:.62f;
 float cx=x+.71f*r*padX,cy=y+.71f*r*padY;
 for(int j=max(0,y-r*1.21f);j<min(H,y+r*1.21f);j++)for(int i=max(0,x-r*1.21f);i<min(W,x+r*1.21f);i++){
  float dx=(i-x)/r,dy=(j-y)/r,d=root(dx*dx+dy*dy);
  float u=(i-cx)/(.356f*r),w=(j-cy)/(.356f*r),m=root(u*u+w*w);
  U c=page[j*W+i];
  if(d<1.08f){
   float lit=.48f-.34f*dx-.44f*dy;
   c=blend(c,0x261608,.46f*alpha*ramp(1.08f,.98f,d));
   c=blend(c,blend(0x1c120a,0xa68255,.25f*(1-lit)),.42f*alpha*ramp(.99f,.88f,d));
   float rim=ramp(.91f,.96f,d)*ramp(1.025f,.982f,d);
   U edge=blend(0x8b663c,0xffedc4,.25f+.84f*lit);
   if(dy>.56f&&absf(dx)<.37f)edge=blend(0xffe2a7,0xfffadd,charge);
   c=blend(c,edge,alpha*rim);
   float bevel=ramp(.886f,.907f,d)*ramp(.932f,.907f,d);
   c=blend(c,0x2d190b,bevel*.61f*alpha);
   if(held&&absf(dx)<.71f&&dy>0)c=blend(c,0xffde9c,alpha*ramp(.079f,.01f,absf(d-.831f))*charge);
  }
  c=blend(c,0x231509,ramp(1.36f,.78f,root(sq(u-.06f)+sq(w-.186f)))*alpha*.59f);
  if(m<1.04f){
   float normal=root(max(0,1-m*m));
   float k=.18f+.65f*normal-.24f*u-.34f*w;
   U cap=blend(0x51311f,0xdfb175,k);
   cap=blend(cap,0xffebbb,.69f*sq(sat(k))+.33f*ramp(.84f,.96f,m));
   cap=blend(cap,0x75492c,.39f*ramp(.09f,0,absf(m-.754f)));
   c=blend(c,cap,alpha*ramp(1.04f,.91f,m));
  }
  page[j*W+i]=c;
 }
}
static void hud(void){
 float u=wide?unit:W/680.f;
 if(mode==COVER){
  float x=wide?.23f*W:CX;
  float y=wide?.129f*H:.13f*H;
  float tracking=(wide?.0094f:.0188f)*W;
  float px=W*(wide?min(.077f,.154f*H/W):min(.149f,.132f*H/W));
  label(x,y,px,tracking,"ARRAKIS",1,1,1,coal);
  float s=wide?max(10,min(H*.024f,W*.013f)):min(.035f*W,.023f*H);
  label(x,y+min(.109f*H,px*1.08f),s,s*.184f,saveSize?"CONTINUE":touch?"TAP TO BEGIN":"PRESS SPACE TO BEGIN",0,1,.86f+.14f*sn(now*2.2f),coal);
  return;
 }
 if(mode==LOST){
  wash(0x1d1009,.67f);
  label(CX,H*.32f,67*u,7*u,"DEVOURED",1,1,1,ivory);
  indexBuf=0;num((int)worms[slayer].size);put(" M SANDWORM     /     ");decimal(mass);put(" M AT THE END");
  label(CX,H*.432f,19*u,1.92f*u,textBuf,0,1,1,ivory);
  indexBuf=0;num(total());put(" EATEN     /     ");num((int)distRun);put(" M TRAVELLED");
  label(CX,H*.51f,17*u,1.6f*u,textBuf,0,1,.88f,ivory);
  label(CX,H*.714f,22*u,2.3f*u,touch?"TAP FOR A NEW HUNT":"SPACE   /   NEW HUNT",0,1,1,ivory);return;
 }
 if(webTurns&&mode==CONFIRM){
  wash(0x1d1009,.68f);
  label(CX,H*.45f,61*u,4*u,"NEW HUNT?",1,1,1,ivory);
  label(CX,H*.55f,26*u,1.2f*u,"CURRENT PROGRESS WILL BE LOST",0,1,1,ivory);return;
 }
 if(mode>=PAUSE){menu();return;}
 if(noHud||scene.type||dying>0||(!reduced&&intro<.17f))return;
 float edge=wide?38*u:W*.057f,base=wide?47*u:W*.102f;
 if(!wide)u=W/642.f;
 float small=max(10.8f,(wide?18.0f:22.5f)*u);
 U l=ink(0,edge+74*u,base+12*u,151*u);
 indexBuf=0;decimal(shownSize);put(" M");
 label(edge,base,(28+2.5f*chew)*u,1.27f*u,textBuf,0,0,1,l);
 const char*next=level==0?"TRUCKS AT 36 M":level==1?"HARVESTERS AT 68 M":level==2?"HEAVIES AT 116 M":level==3?"ELDER AT 195 M":"ELDER";
 label(edge,base+35*u,small*.9f,1.38f*u,next,0,0,.98f,ink(6,edge+77*u,base+35*u,154*u));
 if(!webTurns)label(W-edge,base,28*u,2*u,"II",0,2,1,ink(1,W-edge,base,42*u));
 float top=wide?base+8*u:base+108*u;
 U c=ink(2,CX,top,254*u);
 int danger=threat>=0&&dive<.65f;
 if(danger){
  Rival*r=worms+threat;
  bearing(sub(r->p,head),"WORM",1,r->size);
  float beat=.5f+.5f*sn(now*8.21f);
  label(CX,top,small*1.08f,1.91f*u,textBuf,0,1,1,c);
  label(CX,top+32*u,small*.91f,2.3f*u,webTurns?"DIVE TO EVADE":touch?"PULL DOWN TO EVADE":"HOLD SPACE TO EVADE",0,1,.78f+.22f*beat,c);
 }else if(warning>0){
  label(CX,top,small,1.8f*u,format("NEEDS ",limit[nextStage]," M"),0,1,ramp(0,.26f,warning),c);
 }else if(banner<=0){
  float range=target<0?1e5f:len(sub(folk[target].p,head));
  if(quarry>=0&&len(sub(worms[quarry].p,head))<range*1.25f)
   bearing(sub(worms[quarry].p,head),"WORM",1,worms[quarry].size);
  else if(target>=0)bearing(sub(folk[target].p,head),kind[folk[target].type],0,0);
  else textBuf[0]=0;
  label(CX,top,small*.97f,1.71f*u,textBuf,0,1,.94f,c);
 }
 if(banner>0){
  float a=3.12f-banner,k=1-sq(1-ramp(0,.89f,a)),t=ramp(0,.29f,a)*ramp(0,.58f,banner);
  float y=H*(wide?(danger?.307f:.217f):.307f)+(1-k)*24*u;
  float px=(42+8*k)*u;
  U color=ink(3,CX,y,365*u);
  const char*name=level==1?"SPICE TRUCKS":level==2?"HARVESTERS":level==3?"HEAVY HARVESTERS":"ELDER";
  label(CX,y,px,(1+4.6f*k+1.57f*a)*u,name,1,1,t,color);
  label(CX,y+51*u,small*.91f,(1.7f+.46f*a)*u,format("",(int)limit[level+2],level==4?" M     /     FULL GROWN":" M     /     NEW PREY"),0,1,t*ramp(.15f,.57f,a),color);
 }
 if(till>0){
  float k=ramp(1.46f,1.07f,till),t=ramp(0,.49f,till);
  float y=(wide?.542f:.512f)*H-(k*27+(1.46f-till)*9)*u;
  indexBuf=0;put("+");decimal(lastMass);put(" M");
  U hit=ink(4,CX,y,119*u);
  label(CX,y,(26+9*(1-k))*u,1.64f*u,textBuf,0,1,t,hit);
  indexBuf=0;put(kind[recent]);if(chain>1){put("    ");num(chain);put("X");}
  label(CX,y+32*u,small*.85f,1.7f*u,textBuf,0,1,t,hit);
 }
 if(webTurns){
  if(diving)label(CX,H-39*u,small,1.64f*u,"TAP BREACH TO SURFACE",0,1,1,ink(5,CX,H-39*u,288*u));
  return;
 }
 thumbstick();
 float bottom=touch&&!wide?H*.718f:H-49*u;
 U help=ink(5,CX,bottom,283*u);
 if(diving)label(CX,bottom,small,2.12f*u,charge>.95f?"RELEASE TO BREACH":"DIVING",0,1,1,help);
 else if(elapsed<4.1f)label(CX,bottom,small,1.69f*u,touch?"SLIDE LEFT OR RIGHT TO STEER":"A D   STEER      W S   SPEED",0,1,ramp(4.1f,3.4f,elapsed),help);
 else if(!learned&&elapsed<13)label(CX,bottom,small,1.39f*u,touch?"PULL DOWN TO DIVE   /   RELEASE TO BREACH":"HOLD SPACE TO DIVE   /   RELEASE TO BREACH",0,1,ramp(5.5f,6.1f,elapsed)*ramp(13,12.4f,elapsed),help);
}

void studioLabels(void){studioFace=1;}
static void violetText(void){
 if(!studioFace||mode==PLAY||mode==CONFIRM)return;
 U c=mode==COVER?coal:ivory;
 inscription(W*.0556f,H*.0336f,W*.037f,W*.0032f,"HOME",0,0,1,c,W*.182f);
 if(mode!=LOST)inscription(W*.9444f,H*.0336f,W*.037f,W*.0032f,"INK",0,2,1,c,W*.225f);
}
