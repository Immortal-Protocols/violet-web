#include "rules.h"
// Small local opponent. Three plies plus a recapture search.
static const int value[]={0,100,315,330,500,900,20000};
static int score(const Position *p){
    int total=0;
    for(int i=0;i<64;i++){
        int a=mag(p->b[i]),s=p->b[i]>0?1:-1;
        if(!a)continue;
        int mid=14-mag(file(i)*2-7)-mag(rank(i)*2-7);
        int adv=s==1?rank(i):7-rank(i);
        int weight=a==KING?(adv?-22:file(i)==6||file(i)==2?35:0):
            a==PAWN?adv*5+mid*2:a==KNIGHT||a==BISHOP?mid*4:mid;
        total+=s*(value[a]+weight);
    }
    return total*p->turn;
}
static int order(const Position *p,Move m){
    int c=capture(p,m);
    return value[(int)m.promo]+(c<0?0:value[mag(p->b[c])]*10-value[mag(p->b[m.from])]);
}
static int search(const Position *p,int depth,int alpha,int beta){
    int stand=score(p);
    if(depth<0)return stand;
    List l=legal(p);
    if(!l.n)return check(p)?-30000-depth:0;
    int quiet=depth==0&&!check(p);
    if(quiet&&stand>=beta)return stand;
    if(quiet&&stand>alpha)alpha=stand;
    for(int i=0;i<l.n;i++){
        int best=i;
        for(int j=i+1;j<l.n;j++)if(order(p,l.m[j])>order(p,l.m[best]))best=j;
        Move m=l.m[best];l.m[best]=l.m[i];l.m[i]=m;
        if(quiet&&capture(p,m)<0&&!m.promo)continue;
        Position q=after(*p,m);
        int r=-search(&q,depth-1,-beta,-alpha);
        if(r>=beta)return r;
        if(r>alpha)alpha=r;
    }
    return alpha;
}
Move computer(const Position *p,List l){
    int alpha=-32000;Move result=l.m[0];
    for(int i=0;i<l.n;i++){
        Position q=after(*p,l.m[i]);
        int v=-search(&q,2,-32000,-alpha);
        if(v>alpha){alpha=v;result=l.m[i];}
    }
    return result;
}
