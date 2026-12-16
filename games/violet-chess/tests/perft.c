#include <stdio.h>
#include <assert.h>
#include <string.h>
#include "../apps/chess/rules.h"
static Position fen(const char *s){
    Position p={.ep=-1};int i=56;
    while(*s!=' '){
        char c=*s++;
        if(c=='/')i-=16;
        else if(c>='1'&&c<='8')i+=c-'0';
        else {int a=1;while(" pnbrqk"[a]!=(c|32))a++;p.b[i++]=(c>='a'?-1:1)*a;}
    }
    p.turn=s[1]=='w'?1:-1;
    s+=3;
    const char *flags="KQkq";
    while(*s!=' '){char c=*s++;if(c!='-')p.rights|=1<<(strchr(flags,c)-flags);}
    if(s[1]!='-')p.ep=sq(s[1]-'a',s[2]-'1');
    return p;
}
static int nodes(Position p,int d){
    List l=legal(&p);if(d==1)return l.n;
    int n=0;for(int i=0;i<l.n;i++)n+=nodes(after(p,l.m[i]),d-1);return n;
}
static void verify(Position p,int d,int want){
    int n=nodes(p,d);printf("%d plies  %d / %d\n",d,n,want);assert(n==want);
}
int main(void){
    verify(start(),5,4865609);
    verify(fen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -"),4,4085603);
    verify(fen("8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -"),5,674624);
    verify(fen("r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -"),4,422333);
    verify(fen("rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -"),3,62379);
}
