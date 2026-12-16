// Small cut pixel face, then wide custom lettering for the title.
static const B alphabet[][7]={
 {14,17,17,31,17,17,17},{30,17,17,30,17,17,30},{15,16,16,16,16,16,15},{30,17,17,17,17,17,30},
 {31,16,16,30,16,16,31},{31,16,16,30,16,16,16},{15,16,16,19,17,17,15},{17,17,17,31,17,17,17},
 {14,4,4,4,4,4,14},{7,2,2,2,2,18,12},{17,18,20,24,20,18,17},{16,16,16,16,16,16,31},
 {17,27,21,21,17,17,17},{17,25,25,21,19,19,17},{14,17,17,17,17,17,14},{30,17,17,30,16,16,16},
 {14,17,17,17,21,18,13},{30,17,17,30,20,18,17},{15,16,16,14,1,1,30},{31,4,4,4,4,4,4},
 {17,17,17,17,17,17,14},{17,17,17,17,17,10,4},{17,17,17,21,21,27,17},{17,17,10,4,10,17,17},
 {17,17,10,4,4,4,4},{31,1,2,4,8,16,31},
 {14,17,19,21,25,17,14},{4,12,4,4,4,4,14},{30,1,1,14,16,16,31},{30,1,1,14,1,1,30},{2,6,10,18,31,2,2},
 {31,16,16,30,1,1,30},{14,16,16,30,17,17,14},{31,1,2,2,4,4,4},{14,17,17,14,17,17,14},{14,17,17,15,1,1,14},
 {0,0,0,0,0,6,6},{0,6,6,0,6,6,0},{1,1,2,4,8,16,16},{0,0,0,31,0,0,0},{0,4,4,31,4,4,0},{0,0,0,0,0,0,0},
 {10,10,10,10,10,10,10}
};
static inline int glyph(char x){
 return x>='A'&&x<='Z'?x-'A':x>='0'&&x<='9'?x-'0'+26:x=='.'?36:x==':'?37:x=='/'?38:x=='-'?39:x=='+'?40:x=='|'?42:41;
}
static void bar(int x,int y,int end,int bottom,U c){
 x=max(x,0);end=min(W,end);y=max(y,0);bottom=min(H,bottom);
 for(int i=y;i<bottom;i++)for(int j=x;j<end;j++)page[i*W+j]=c|0xff000000;
}
static float textWidth(const char*s,float k,float extra){
 float w=0;for(;*s;s++)w+=(*s==' '?4:6)*k+extra;
 return w-k-extra;
}
static void stamp(const char*s,float x,float y,float k,float extra,int align,U c,float tilt){
 x-=textWidth(s,k,extra)*align*.5f;y-=3.5f*k;
 for(;*s;s++){
  const B *a=alphabet[glyph(*s)];
  for(int i=0;i<7;i++){
   int top=ri(y+i*k),bottom=ri(y+(i+1)*k);
   float u=x+tilt*k*(3-i);
   for(int j=0;j<5;j++)if((a[i]>>(4-j))&1){
    int xx=ri(u+j*k);
    bar(xx,top,max(xx+1,ri(u+(j+1)*k)),max(top+1,bottom),c);
   }
  }
  x+=(*s==' '?4:6)*k+extra;
 }
}
static void text(const char*s,float x,float y,float h,float extra,int align,U ink){
 float k=h*unit/7,ex=extra*unit,w=textWidth(s,k,ex);
 float scale=min(1,W*.92f/max(1,w));
 if((mode==RUN||mode==COUNTDOWN)&&ink==0x1f2032)
  stamp(s,x+.50f*unit,y+1.1f*unit,k*scale,ex*scale,align,0xf4e8de,0);
 stamp(s,x,y,k*scale,ex*scale,align,ink,0);
}
static char phrase[128];static int at0;
static void put(const char*s){while(*s&&at0<118)phrase[at0++]=*s++;phrase[at0]=0;}
static void number(int a){if(a>=10)number(a/10);phrase[at0++]='0'+a%10;phrase[at0]=0;}
static void two(int a){if(a<10)put("0");number(a);}
static char *timer(float t){
 int a=(int)(t*100);at0=0;number(a/6000);put(":");two(a/100%60);put(".");two(a%100);return phrase;
}
static const U ivory=0xfff4dc,punch=0xed2540,slate=0x1f2032;
static void headline(const char*s,float y,float h,U color){
 float k=min(h*unit/7,W*.83f/textWidth(s,1,.3f));
 stamp(s,cx-k*.62f,y+k*.73f,k,.3f*k,1,punch,.24f);
 stamp(s,cx,y,k,.3f*k,1,color,.24f);
}
static const char* logo[11]={
 "  ######### ###    ### ####   ###   ######### ###         ### ######### ",
 " ########## ###    ### ####   ###  ########## ###         ### ##########",
 "###         ###    ### #####  ### ###         ###         ### ###    ###",
 "###         ###    ### ###### ### ###         ###         ### ###    ###",
 "#########   ###    ### ### ## ### #########   ###         ### ###    ###",
 " #########  ###    ### ###  #####  #########  ###         ### ######### ",
 "       ###  ###    ### ###  #####        ###  ###         ### ########  ",
 "       ###  ###    ### ###   ####        ###  ###         ### ###       ",
 "       ###  ###    ### ###   ####        ###  ###         ### ###       ",
 "##########  ########## ###   #### ##########  ##########  ### ###       ",
 "#########    ########  ###    ### #########   ##########  ### ###       "
};
static void nameplate(void){
 float k=min(W*.828f/77.f,H*.129f/11);
 float y=H*(wide?.195f:.209f)-5.5f*k;
 float sweep=calm?99:clockT*.235f;
 int shine=calm?99:fl((sweep-fl(sweep))*255)-46;
 for(int layer0=2;layer0>=0;layer0--){
  for(int j=0;j<11;j++){
   int py=ri(y+(j+.36f*layer0)*k),end=ri(y+(j+1+.36f*layer0)*k);
   for(int yy=py;yy<end;yy++){
    float x=cx-36*k+((y+5.5f*k-yy)*.375f)-layer0*.54f*k;
    const char*s=logo[j];for(int i=0;s[i];i++)if(s[i]=='#'){
     U base=(layer0==2?0xdb1f3a:layer0==1?0xff604e:j<5?0x27243a:0x1b1b2a);
     if(!layer0&&absf(shine-i-.25f*j)<1.25f)base=0x65536b;
     bar(ri(x+i*k),yy,ri(x+(i+1)*k),yy+1,base);
    }
   }
  }
 }
}
enum{NONE,START,HALT,CONTINUE,RETRY,MUTE,MENU,HOME,REPLAY};
typedef struct{float x,y,w,h;} Rect;
static Rect region(int id){
 float h=45*unit,w=216*unit;
 if(id==HOME&&studio&&(mode==TITLE||mode==RESULT||mode==PAUSED))return(Rect){38*unit,27*unit,74*unit,h};
 if(id==START&&mode==TITLE)return(Rect){cx,H*(wide?.36f:.316f),w,h};
 if(id==HALT&&(mode==RUN||mode==COUNTDOWN))return(Rect){W-24*unit,28*unit,48*unit,50*unit};
 if(mode==PAUSED&&id>=CONTINUE&&id<=MENU)
  return(Rect){cx,H*.408f+(id-CONTINUE)*min(53*unit,H*.123f),w,min(h,H*.116f)};
 if(mode==RESULT){
  if(id==REPLAY)return(Rect){cx,H*.768f,w,h};
  if(id==MENU)return(Rect){cx,H*.89f,w,h};
 }
 return(Rect){0};
}
float bounds(int i,int n){
 Rect a=region(i);
 return n==0?(a.x-a.w*.5f)/W:n==1?(a.y-a.h*.5f)/H:n==2?a.w/W:a.h/H;
}
static void choice(int id,const char*s,float h,U col){
 Rect a=region(id);if(!a.w)return;
 int touch=hot==id;
 text(s,a.x,a.y+(pressed==id?unit*1.24f:0),h,touch?1.8f:1.3f,1,touch?punch:col);
}
static void wash(U c,float t){loop(i,W*H)page[i]=blend(page[i],c,t);}
static void help(U c,float y){
 text(mobile?"DRAG TO STEER    SLIDE UP TO BOOST":"A D   STEER     SPACE   BOOST",cx,H*y,9.4f,.27f,1,c);
}
static void dial(void){
 float k=unit;
 if(mode==TITLE){
  nameplate();
  choice(START,mobile?"TAP TO RACE":"SPACE TO RACE",12.25f,slate);
  if(file.record>0){at0=0;char*n=timer(file.record);put("  BEST");text(n,cx,H*(wide?.446f:.378f),9.3f,.76f,1,slate);}
  choice(HOME,"HOME",10.5f,slate);
  return;
 }
 if(mode==PAUSED){
  wash(0x191827,.76f);
  headline("PAUSED",H*.222f,31,ivory);
  choice(CONTINUE,"RESUME",15,0xffcf86);choice(RETRY,"RESTART",12,ivory);
  choice(MUTE,mute?"SOUND OFF":"SOUND ON",12,ivory);choice(MENU,"TITLE",12,ivory);
  choice(HOME,"HOME",10.5f,ivory);
  help(ivory,.9f);return;
 }
 if(mode==RESULT){
  wash(0x191725,.69f);
  const char*pos[]={"","1ST","2ND","3RD","4TH","5TH"};
  headline(pos[place],.225f*H,42,ivory);
  text(timer(ship.done),cx,H*.388f,19,1.12f,1,ivory);
  at0=0;number(ship.passes);put(" / ");number(NG-1);put(" GATES");
  text(phrase,cx,H*.471f,11,1.25f,1,ivory);
  if(high)text("PERSONAL BEST",cx,H*.57f,12,1.53f,1,0xffc389);
  else{timer(file.record);put("  BEST");text(phrase,cx,H*.57f,11,.7f,1,0xffc389);}
  choice(REPLAY,"RACE AGAIN",15,ivory);choice(MENU,"TITLE",11,ivory);choice(HOME,"HOME",10.5f,ivory);
  return;
 }
 if(mode==COAST){if(!calm&&white>0)wash(0xfff6cc,.64f*white);return;}
 U c=dusk>.81f?ivory:slate;
 float base=28*k,left=19*k;
 float x=wide?W-69*k:W-54*k;
 at0=0;number(place);put("/5");stamp(phrase,left,base,2.9f*k,k*.44f,0,c,.18f);
 if(mode==RUN){
  float yTime=base+(studio?(wide?19:16):0)*k;
  text(timer(raceTime),cx,yTime,wide?13.8f:12.1f,.53f,1,c);
  at0=0;number(ri(ship.speed*3.6f));put(" KM/H");text(phrase,x,base,wide?12.5f:10.8f,.18f,2,c);
  float w=min(.29f*W,146*k);
  for(int i=0;i<NG;i++)
   bar(ri(cx+w*(i/(float)NG-.5f)),ri(yTime+14*k),ri(cx+w*((i+1)/(float)NG-.5f)-.56f*k),ri(yTime+17*k),i<ship.next?punch:blend(c,haze,.67f));
  float y=base+20*k;
  text("BOOST",left,y,8.8f,.27f,0,c);
  loop(i,10)bar(ri(left+(i*6.5f)*k),ri(y+9*k),ri(left+(5.4f+i*6.5f)*k),ri(y+13*k),i<ri(ship.energy*10)?(ship.thrust>.1f?0xff5434:punch):blend(c,haze,.6f));
  // The bearing is independent of the craft's bank and camera lag.
  if(ship.next<NG){
   float z=gateZ(ship.next)-ship.p.z,dx=gateX(ship.next)-ship.p.x;
   float b=bounded((dx-ship.vx*min(.34f,z/ship.speed))/max(45,z*.37f),-1,1);
   float ref=H*(wide?.315f:.345f);
   if(absf(dx)>span(ship.next)*.67f&&z<395){
    text(b>0?"RIGHT":"LEFT",cx+b*W*.33f,ref,9.6f,.47f,1,c);
   }
  }
 }
 text("|",W-24*k,base,16.5f,0,1,c);
 if(mode==COUNTDOWN){
  int n=3-fl(stageTime/.84f);
  headline(n==3?"3":n==2?"2":"1",.244f*H,46*(1+.22f*ramp(.24f,0,stageTime-.84f*(3-n))),c);
  help(c,.36f);
  text("FLY BETWEEN THE RED FLAGS",cx,.416f*H,9.2f,.38f,1,c);
 }else{
  const char*note=jet>0?"GO":hitT>.24f?"":checkT>.06f?(mark==2?"PERFECT":mark==1?"CHARGED":"MISSED"):slip>.61f?"DRAFT":tally>.02f?"OVERTAKE":"";
  if(note[0])text(note,cx,H*(studio&&wide?.248f:.202f),jet>0?22:11.2f,1.65f,1,c);
 }
}
