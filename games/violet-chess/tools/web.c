#include "game.h"
typedef __SIZE_TYPE__ size_t;
void *memcpy(void *d,const void *s,size_t n){
    U8 *a=d;const U8 *b=s;for(size_t i=0;i<n;i++)a[i]=b[i];return d;
}
void *memset(void *p,int v,size_t n){
    U8 *a=p;for(size_t i=0;i<n;i++)a[i]=v;return p;
}
U8 *screen(void){draw();return pixels[0];}
short *wave(void){return pcm;}
int frames(void){return g.scene.frame;}
int stateOf(int n){
    int x[]={g.active,g.preview,g.paused,g.menu,g.ply,g.result,g.checked,g.select,g.scene.frame,g.scene.total,g.mute,g.fast,g.mode,g.hover,g.invalid};
    return n>=0&&n<15?x[n]:-1;
}
int pieceAt(int s){return s>=0&&s<64?pos()->b[s]:0;}
int point(int s){Point p=foot(s);return p.x+p.y*1024;}
int keyAction(int k){
    if(k==27){action(CLOSE);return 1;}
    if(k==32){action(g.preview?PAUSE:SKIP);return 1;}
    if(k==13){enter();return 1;}
    if(g.menu==PROMOTE){
        int r=k=='q'?0:k=='r'?1:k=='b'?2:k=='n'?3:-1;
        if(r>=0)action(FIRST_P+r);return r>=0;
    }
    if(k=='m')action(MUTE);
    else if(k=='f')action(FAST);
    else if(k=='n')action(NEW);
    else if(k=='u')action(UNDO);
    else if(k=='s')action(SCENES);
    else if(k=='r')action(REPLAY);
    else if(k=='h')action(MOVES);
    else if(k=='?')action(GUIDE);
    else if(k=='.')action(FRAME);
    else return 0;
    return 1;
}
