#include "game.h"
#include "sheets.h"
#include "rig.h"
// Local ink buffer keeps the white keyline continuous around overlapping joints.
#define S 84
static U8 ink[S][S];
static int dark,dir;
static void put(int x,int y,int v){
    x+=42;y+=65;if((unsigned)x<S&&(unsigned)y<S)ink[y][x]=v+1;
}
static void stroke(int x,int y,int u,int v,int color){
    int n=max(mag(x-u),mag(y-v));
    for(int i=0;i<=n;i++)put(mix(x,u,i,n),mix(y,v,i,n),color);
}
static void stamp(const Mask *m,int x,int y,int mirror,int slant){
    for(int i=0;i<m->h;i++)for(int j=0;j<m->w;j++){
        char c=m->cells[i*m->w+j];
        if(c=='.')continue;
        int a=(j-m->w/2)*mirror,dy=i-m->h+1;
        int v=c=='o'?1:c=='#'?0:c=='X'?!dark:c=='+'?dark:c=='%'?(dark?((i+2*j)%5==1):((i+j)&1)):
            c=='*'?(!dark||((i+j)&1)):((i+j)&1);
        if(dark&&c=='X'){
            if(m==&horse||m==&charger){
                if((i+2*j)%5==1&&i>5)v=1;
                if(m==&horse&&j==12&&i==5)v=1;
            }else if((m==&mantle||m==&skirt||m==&stone||m==&stoneback||m==&battlement||
                       m==&robe||m==&robeback||m==&pawncoat||m==&pawnback)&&
                     ((i+j*2)%7==0||((i+j*2)%7==1&&j%3==0)))v=1;
        }
        put(x+a-dy*slant/m->h,y+dy,v);
    }
}
static void joint(int x,int y,int u,int v,int w,int fill){
    int n=max(1,max(mag(x-u),mag(y-v)));
    for(int pass=0;pass<=1;pass++)for(int j=0;j<=n;j++){
        int cx=mix(x,u,j,n),cy=mix(y,v,j,n),r=w-pass;
        for(int i=-r;i<=r;i++)for(int k=-r;k<=r;k++)if(i*i+k*k<=r*r+1)put(cx+i,cy+k,pass?fill:0);
    }
}
static void legs(Actor a,int spread,int h,int horse){
    int part=horse?4:2;
    for(int i=0;i<part;i++){
        int sign=i%2?1:-1;
        int phase=a.step<0?0:(a.step+(i==1||i==2?6:0))%12;
        int dx=0,dy=0,raise=0;
        if(a.step>=0){
            int off=phase<6?3-phase:phase-9;
            dx=a.travelX*off/6;dy=a.travelY*off/6;
            if(a.planted){
                Point off=a.stepOffset[i==1||i==2];dx=off.x;dy=off.y;
            }
            if(phase>6)raise=min(phase-6,12-phase);
        }
        int x=horse?sign*spread+(i<2?-2:2):sign*spread;
        int fy=dy-raise-(horse&&i<2?2:0);
        if(horse&&sign==dir)fy-=a.arm>4?a.arm-4:0;
        int knee=x+dx/2+(raise?dir*3:0);
        joint(x,-h,knee,fy-5,2,!dark);
        joint(knee,fy-5,x+dx,fy-2,horse?1:2,1);
        if(horse){
            stroke(x+dx-1,fy,x+dx+2,fy,0);stroke(x+dx-1,fy-1,x+dx+1,fy-1,0);
        }else stamp(&boot,x+dx,fy,sign,0);
    }
}
static void rod(int x,int y,int tilt,int role){
    int base=y+(role==PAWN?11:role==BISHOP?18:9);
    int top=y-(role==PAWN?17:role==BISHOP?16:10);
    int tip=x+tilt;
    joint(x-tilt/2,base,tip,top,1,1);
    if(role==BISHOP)stamp(&crook,tip+dir*2,top,dir,0);
    else if(role==PAWN){
        for(int i=0;i<7;i++)for(int j=-2;j<=2;j++){
            if(mag(j)<=min(i/2,6-i))put(tip+j,top+i-7,j==0&&i>0&&i<6);
        }
        stroke(tip-2,top,tip+2,top,0);
    }else{
        for(int i=-3;i<=3;i++)for(int k=-3;k<=3;k++)
            if(mag(i)+mag(k)<=3)put(tip+i,top+k,mag(i)+mag(k)<3&&(i||k));
    }
}
static void hand(int x,int y,int hx,int hy){
    joint(x,y,(x+hx)/2-dir,y+3,2,!dark);
    joint((x+hx)/2-dir,y+3,hx,hy,2,!dark);
    stamp(&fist,hx,hy+1,dir,0);
}
static void figure(Actor a){
    int role=mag(a.piece),back=a.face==0,side=a.face==2;
    int t=dir,arm=a.arm,slant=a.lean,twist=a.turn*t;
    Rig rig=joints[role];int head=back?rig.nape:rig.face;
    int phase=max(0,a.step),stride=a.step<0?0:(phase<6?1:-1);
    int sway=stride*(phase%6>1&&phase%6<5);
    int b=a.bend-(a.step>=0&&phase%6>=2&&phase%6<=4);
    int x=slant+sway,y=b;
    int hx=0,hy=0;
    switch(role){
    case PAWN:
        legs(a,rig.spread,rig.hip,0);
        stamp(back?&pawnback:&pawncoat,sway,y-rig.coat,t,slant);
        hand(x-6*t,y-16,x-(8+max(0,-arm/2))*t,y-10-stride*2);
        if(!back)stamp(&buckler,x-5*t,y-7,t,0);
        hx=x+t*(10+arm/2);hy=y-rig.hand-arm;
        if(side){hx-=t*3;hy+=1;}
        rod(hx,hy,t*(a.prop+stride),PAWN);hand(x+6*t,y-15,hx,hy);
        stamp(side||twist?&helmside:back?&helmback:&helm,x+twist,y-head,t,twist/2);
        break;
    case BISHOP:
        legs(a,rig.spread,rig.hip,0);
        stamp(back?&robeback:&robe,sway,y-rig.coat,t,slant);
        hand(x-6*t,y-19,x-6*t,y-12-stride);
        hx=x+t*(11+arm/2);hy=y-rig.hand-arm;
        rod(hx,hy,t*(a.prop+stride),BISHOP);hand(x+6*t,y-19,hx,hy);
        stamp(back?&hood:&beard,x+twist,y-head,t,twist);
        stamp(back?&mitreback:&mitre,x+twist,y-rig.crest,t,twist);
        break;
    case ROOK:
        legs(a,rig.spread,rig.hip,0);
        stamp(back?&stoneback:&stone,sway,y-rig.coat,t,slant/2);
        stamp(&battlement,x,y-head,t,slant/2);
        if(back){
            for(int i=-4;i<=4;i++)for(int j=-22;j<=-19;j++)put(x+i,y+j,!dark);
            stroke(x-4,y-21,x+4,y-21,0);
        }
        if(a.face==2||arm||a.bend){
            hand(x+7*t,y-18,x+(12+arm)*t,y-rig.hand-arm);
            hand(x-7*t,y-18,x-11*t,y-14-arm/2);
        }
        break;
    case KNIGHT:
        legs(a,rig.spread,rig.hip,1);
        for(int i=0;i<5;i++)stroke(-t*9,y-16+i,-t*(15+sway)+i*t/2,y-7+i,!i||i==4?0:!dark);
        stamp(&charger,0,y-rig.coat,t,0);
        stamp(back?&riderback:&rider,sway-t,y-16,t,slant);
        stamp(side||twist?&helmside:back?&helmback:&helm,x-2*t+twist,y-head,t,twist);
        stamp(&plume,x-6*t,y-rig.crest,t,-t*stride);
        stamp(&horse,x+8*t,y-14-max(0,arm/2),t,t*(a.prop/2+sway));
        if(!back)stamp(&buckler,x-5*t,y-17,t,0);
        if(dark){stroke(x+5*t,y-24,x+8*t,y-29,1);put(x+11*t,y-24,1);}
        if(arm>1)hand(x+4*t,y-23,x+(6+arm)*t,y-rig.hand-arm);
        break;
    case QUEEN:
        legs(a,rig.spread,rig.hip,0);
        stamp(&skirt,sway,y-rig.coat,t,slant/2);
        stamp(&queen,slant/2,y-12,t,slant/2);
        hand(x-5*t,y-21,x-(7+max(0,arm/2))*t,y-14-max(0,arm));
        hx=x+(10+arm/2)*t;hy=y-rig.hand-arm;
        rod(hx,hy,t*(a.prop+stride),QUEEN);hand(x+5*t,y-21,hx,hy);
        stamp(back?&braid:&hair,x+twist,y-head,t,twist);
        stamp(&tiara,x+twist,y-rig.crest,t,twist);
        break;
    case KING:
        legs(a,rig.spread,rig.hip,0);
        stamp(&mantle,sway,y-rig.coat,t,slant);
        if(!back||arm){
            hand(x-7*t,y-20,x-8*t,y-13);
            hx=x+t*(11+arm/2);hy=y-rig.hand-arm;
            hand(x+7*t,y-20,hx,hy);
            for(int i=-4;i<=4;i++)for(int j=-4;j<=4;j++)if(i*i+j*j<17)put(hx+i,hy-3+j,i*i+j*j<12&&i&&j);
            stroke(hx,hy-6,hx,hy-11,0);stroke(hx-2,hy-9,hx+2,hy-9,0);
        }
        stamp(back?&mane:&kinghead,x+twist,y-head,t,twist);
        stamp(&crown,x+twist,y-rig.crest,t,twist);
        break;
    }
}
void actor(Actor a){
    dark=a.piece<0;dir=a.flip<0?-1:1;
    for(int j=0;j<S;j++)for(int i=0;i<S;i++)ink[j][i]=0;
    int helmet=a.finish==FOLD&&mag(a.piece)==PAWN&&a.sink>=30;
    if(helmet)stamp(&helmside,-dir*2,0,dir,dir*min(4,(a.sink-30)/2));
    else figure(a);
    int w=mag(a.piece)==PAWN?10:13;
    if(a.sink>0)w=w*max(0,50-a.sink)/50;
    for(int i=-w;i<=w;i++)for(int j=-2;j<=2;j++)if(mag(i)+mag(j)*3<=w&&((i+j)&1))dot(a.x+i,a.y+j,0);
    for(int j=1;j<S-1;j++)for(int i=1;i<S-1;i++){
        int xx=i-42,yy=j-65,v=ink[j][i];
        if(!v&&!ink[j-1][i]&&!ink[j+1][i]&&!ink[j][i-1]&&!ink[j][i+1])continue;
        if(a.bend>=4&&yy>0)continue;
        if(a.sink>0){
            if(a.sink>=52)continue;
            int drop=a.sink;
            // Each finish has its own final silhouette. The ground plane
            // clips retreating figures at their actual foot position.
            if(helmet)drop=max(0,a.sink-35);
            else if(a.finish==TUMBLE){
                int course=((xx+42)/5+2*((yy+65)/6))%4;
                drop+=course*min(4,drop/2);
                xx+=((course&1)?1:-1)*min(drop/3,5);
            }else if(a.finish==WHEEL){
                if(mag(xx)>max(0,17-drop/2))continue;
            }else if(a.finish==SHRINK||a.finish==HOP){
                if(mag(xx)>max(0,17-drop/3))continue;
                yy=yy*(52-drop)/52;drop=0;
            }else if(a.finish==FOLD){
                yy=yy*(65-drop)/65;drop=drop/2;
            }
            if(yy+drop>0)continue;
            yy+=drop;
        }
        int x=a.x+xx,y=a.y+yy-a.lift;
        if((unsigned)x>=W||y<l.top||y>=l.h)continue;
        pixels[y][x]=v?v-1:1;
        if(v&&a.id>=0)hits[y][x]=a.id+1;
    }
}
// Small heraldic stamps for the encounter and promotion menus.
void icon(int role,int x,int y,int s){
    static const int marks[][11]={
        {0},{0,112,248,248,112,112,248,248,508,0,0},
        {32,112,248,380,510,462,390,124,252,510,0},
        {32,112,248,216,440,432,248,112,252,510,0},
        {0,438,438,510,252,252,252,252,510,510,0},
        {32,292,372,510,252,252,120,252,510,0,0},
        {32,112,32,252,510,478,252,120,252,510,0}};
    for(int j=0;j<11;j++)for(int i=0;i<10;i++)if(marks[role][j]&(1<<i))dot(x+i-5,y+j-5,s);
}
