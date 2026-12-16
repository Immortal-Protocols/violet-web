#include "game.h"
Layout l;
static U8 backdrop[MAXH][W];
static int edgeX(int f,int y){
    int depth=l.edge[8]-l.edge[0];
    return W/2+(f-4)*(33*depth+8*(y-l.edge[0]))/depth;
}
Point foot(int s){
    int j=7-rank(s),y=l.foot[j];
    return (Point){(edgeX(file(s),y)+edgeX(file(s)+1,y))/2,y};
}
int squareAt(int x,int y){
    if(y<l.edge[0]||y>=l.edge[8]||x<edgeX(0,y))return -1;
    for(int i=0;i<8;i++)if(x<edgeX(i+1,y)){
        int j=0;while(j<7&&y>=l.edge[j+1])j++;
        return sq(i,7-j);
    }
    return -1;
}
static unsigned seed;
static int rnd(int n){seed=seed*1664525u+1013904223u;return (seed>>9)%n;}
static void spire(int x,int y,int w,int h){
    box(x-w,y,w*2+1,l.edge[0]-y,0);
    for(int r=0;r<h;r++)box(x-w*r/h,y-h+r,1+2*(w*r/h),1,0);
    for(int r=y+2;r<l.edge[0]-3;r+=8)for(int i=x-w+2;i<x+w-1;i+=4)
        if(rnd(3))box(i,r,1,3,1);
    line(x,y-h-7,x,y-h,0);
    if(w>4)for(int i=0;i<7;i++)box(x+i,y-h-7+i/4,1,3-i/4,0);
}
static void city(void){
    int horizon=l.edge[0],sky=horizon-l.top;
    seed=599;
    box(0,l.top,W,sky,1);
    if(sky>55){
        int y0=l.top;
        for(int y=y0;y<horizon-35;y++)for(int x=0;x<W;x++){
            int light=(y-y0)*16/max(sky-38,1);
            const int d[16]={0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5};
            dot(x,y,d[4*(y&3)+(x&3)]<max(0,light*2-15));
        }
        for(int i=0;i<115;i++){
            int x=rnd(W),y=l.top+2+rnd(sky-23);
            dot(x,y,1);
            if(i%13==0){line(x-1,y,x+1,y,1);line(x,y-2,x,y+2,1);}
        }
        int cy=l.top+min(sky/3,43),r=min(21,sky/6);
        for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++)
            if(i*i+j*j<=r*r)dot(178+i,cy+j,1);
        for(int n=0;n<20;n++){
            int x=rnd(W);int y=l.top+rnd(sky/2)+sky/4;
            for(int i=0;i<4;i++)box(x+rnd(12),y+2*i,6+rnd(30),1,1);
        }
        for(int x=0;x<W;x+=3+rnd(7))spire(x,horizon-12-rnd(sky/5),3+rnd(4),4+rnd(17));
        for(int k=0;k<2;k++){
            int sign=k?-1:1;
            for(int i=0;i<5;i++){
                int x=180+sign*(75+i*19);
                spire(x,horizon-sky/3-rnd(sky/6),6+rnd(5),12+rnd(18));
            }
        }
    }
    box(0,horizon-14,W,15,1);
    for(int y=horizon-14;y<horizon;y+=8) {
        line(0,y,W-1,y,0);
        for(int x=(y&1)*9;x<W;x+=18)line(x,y,x,y+8,0);
    }
    box(0,horizon-18,W,4,0);line(0,horizon-17,W-1,horizon-17,1);
    for(int x=0;x<W;x+=16){box(x,horizon-23,10,6,0);box(x+1,horizon-22,7,4,1);}
}
static void colonnade(void){
    int y0=l.top,h=l.edge[0]-y0;
    for(int k=0;k<2;k++){
        int dir=k?-1:1;
        int end=k?359:0;
        for(int p=0;p<3;p++){
            int x=end+dir*(p*15+3),y=y0+h+21-11*p,w=7-p;
            box(x-w,y0,2*w+1,y-y0,0);box(x-w+2,y0,w+1,y-y0,1);
            line(x-w+4,y0,x-w+4,y,0);
            for(int i=0;i<3;i++){
                rect(x-w-2+i,y-5+i*3,2*w+5-2*i,4,0);
                box(x-w-1+i,y-4+i*3,2*w+3-2*i,2,1);
            }
            for(int j=y0+5;j<y-6;j+=11)line(x-w,j,x+w,j,0);
        }
        int x=end+dir*18;
        int len=max(22,h*2/3);
        box(x-7,y0,15,len,0);
        for(int i=0;i<8;i++)box(x-7+i,y0+len,15-i*2,8-i,0);
        line(x-6,y0,x-6,y0+len,1);line(x+6,y0,x+6,y0+len,1);
        int y=y0+len-10;
        for(int i=-4;i<=4;i++){int v=max(0,2-mag(i)/2);box(x-v,y+i,2*v+1,1,1);}
        dot(x,y,0);dot(x,y-7,1);dot(x,y+7,1);
    }
}
static void paint(void){
    box(0,0,W,l.h,1);
    city();
    int top=l.edge[0],bottom=l.edge[8];
    for(int y=top;y<bottom;y++){
        int j=0;while(j<7&&y>=l.edge[j+1])j++;
        for(int x=0;x<W;x++){
            int sep=12+(y-top)*8/(bottom-top);
            int z=(mag(x-180)+sep/2)/sep;
            int v=!((z+(y-top)/10)%2==0&&(x+2*y)%4==0&&y%2==0);
            dot(x,y,(y-top)%10==0||mag(x-180)%sep==sep/2?0:v);
        }
        for(int f=0;f<8;f++){
            int left=edgeX(f,y),right=edgeX(f+1,y);
            for(int x=left;x<right;x++){
                int v=1;
                if((f+j)&1){
                    int a=x-left,b=y-l.edge[j];
                    v= (x+y*2)%11==0 || ((x+y*2)%11==1 && (x+3*y)%5<2);
                    if(b==0||a==0||x==right-1||y==l.edge[j+1]-1)v=0;
                }
                dot(x,y,v);
            }
        }
        for(int i=0;i<2;i++){
            int x=edgeX(8*i,y)+(i?0:-10);
            box(x,y,10,1,0);dot(x+1,y,1);dot(x+8,y,1);
        }
    }
    for(int j=0;j<8;j++){
        int y=(l.edge[j]+l.edge[j+1])/2;
        for(int i=0;i<2;i++){int x=edgeX(8*i,y)+(i?5:-5);box(x-4,y-4,9,9,0);number(x,y-3,8-j,1);}
    }
    colonnade();
    int x=edgeX(0,bottom);
    box(x-10,bottom,W-2*x+20,14,0);
    box(x-8,bottom+1,W-2*x+16,1,1);
    box(x-8,bottom+12,W-2*x+16,1,1);
    for(int i=0;i<8;i++){
        char f[]={'a'+i,0};int cx=(edgeX(i,bottom)+edgeX(i+1,bottom))/2;
        center(cx,bottom+3,f,1);
        if(i)dot(edgeX(i,bottom),bottom+7,1);
    }
    for(int y=0;y<l.h;y++)for(int x=0;x<W;x++)backdrop[y][x]=pixels[y][x];
}
void layout(int h){
    l.h=clamp(h,286,MAXH);l.phone=l.h>=392;
    l.top=l.phone?36:20;
    int extra=l.h-286;
    int grow=min(121,extra*2/5);
    int horizon=55+min(132,(extra-grow)*2/5)+(l.phone?16:0);
    const int normal[9]={0,21,47,67,87,108,131,161,195};
    for(int i=0;i<=8;i++)l.edge[i]=horizon+normal[i]+grow*i/8;
    for(int j=0;j<8;j++)l.foot[j]=l.edge[j+1]-max(4,(l.edge[j+1]-l.edge[j])/4);
    l.base=l.edge[8]+14;l.strip=l.base+3;
    paint();
}
void ground(void){
    for(int y=0;y<l.h;y++)for(int x=0;x<W;x++){pixels[y][x]=backdrop[y][x];hits[y][x]=0;}
}
void mark(int s,int style){
    if(s<0)return;
    int j=7-rank(s),f=file(s),c=(j+f)&1;
    int start=l.edge[j],end=l.edge[j+1];
    for(int y=start+1;y<end-1;y++){
        int a=edgeX(f,y),b=edgeX(f+1,y),v=min(end-y-1,y-start);
        if(style==2){
            for(int x=a+1;x<b-1;x++)if(!((x+y)&1))dot(x,y,c);
        }
        int len=style==4?1:2;
        if(v<=6||style==4||style==3){
            if(style==3&&y%3==0)continue;
            int k=v<=len?(style>=3?b-a-3:8):len;
            box(a+1,y,k,1,c);box(b-1-k,y,k,1,c);
        }
    }
    if(style==1){
        int x=foot(s).x,y=(start+end)/2;
        for(int i=-4;i<=4;i++)for(int k=-4;k<=4;k++)if(i*i+k*k<=14)dot(x+i,y+k,c);
    }
}
