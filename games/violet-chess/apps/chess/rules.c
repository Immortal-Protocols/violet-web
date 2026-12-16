#include "rules.h"

Position start(void){
    Position p={.turn=1,.rights=15,.ep=-1};
    int row[]={ROOK,KNIGHT,BISHOP,QUEEN,KING,BISHOP,KNIGHT,ROOK};
    for(int x=0;x<8;x++){p.b[x]=row[x];p.b[8+x]=1;p.b[48+x]=-1;p.b[56+x]=-row[x];}
    return p;
}
static const I8 dx[]={1,0,-1,0,1,-1,-1,1,1,2,2,1,-1,-2,-2,-1};
static const I8 dy[]={0,1,0,-1,1,1,-1,-1,2,1,-1,-2,-2,-1,1,2};
static int on(int x,int y){return (unsigned)(x|y)<8;}
static int attacked(const Position *p,int t,int by){
    for(int d=0;d<16;d++){
        int x=file(t)+dx[d],y=rank(t)+dy[d];
        for(int r=1;on(x,y);r++,x+=dx[d],y+=dy[d]){
            int a=p->b[sq(x,y)]*by;
            if(d>=8){if(a==KNIGHT)return 1;break;}
            if(!a)continue;
            if(a==QUEEN||a==(d<4?ROOK:BISHOP))return 1;
            if(r==1&&(a==KING||(a==PAWN&&d>=4&&dy[d]==-by)))return 1;
            break;
        }
    }
    return 0;
}
int check(const Position *p){
    for(int i=0;i<64;i++)if(p->b[i]==KING*p->turn)return attacked(p,i,-p->turn);
    return 1;
}
int capture(const Position *p,Move m){
    if(p->b[m.to])return m.to;
    if(mag(p->b[m.from])==PAWN && m.to==p->ep)return m.to-8*p->turn;
    return -1;
}
static int corner(int i){return i==7?1:i==0?2:i==63?4:i==56?8:0;}
Position after(Position p,Move m){
    int f=m.from,t=m.to,c=capture(&p,m),a=mag(p.b[f]),s=p.turn;
    p.half=(c>=0||a==PAWN)?0:p.half+1;
    if(c>=0)p.b[c]=0;
    p.rights&=~(corner(f)|corner(t));
    if(a==KING){
        p.rights&=s>0?12:3;
        if(mag(f-t)==2){
            p.b[(f+t)/2]=s*ROOK;
            p.b[t>f?f+3:f-4]=0;
        }
    }
    p.ep=(a==PAWN&&mag(f-t)==16)?(t+f)/2:-1;
    p.b[t]=m.promo?m.promo*s:p.b[f];p.b[f]=0;p.turn=-s;
    return p;
}
static void add(List *l,const Position *p,int f,int t){
    if(mag(p->b[t])==KING)return;
    Move m={f,t,0};
    Position q=after(*p,m);
    q.turn=p->turn;
    if(check(&q))return;
    if(mag(p->b[f])==PAWN&&(rank(t)==0||rank(t)==7)){
        for(m.promo=QUEEN;m.promo>=KNIGHT;--m.promo)l->m[l->n++]=m;
    }else l->m[l->n++]=m;
}
List legal(const Position *p){
    List l={0};
    int s=p->turn;
    for(int f=0;f<64;f++){
        int a=s*p->b[f];
        if(a<=0)continue;
        if(a==PAWN){
            int t=f+s*8;
            if((unsigned)t>=64)continue;
            if(!p->b[t]){
                add(&l,p,f,t);
                if(rank(f)==(s==1?1:6)&&!p->b[t+s*8])add(&l,p,f,t+s*8);
            }
            for(int i=-1;i<=1;i+=2)if(on(file(f)+i,rank(t))&&
               (s*p->b[t+i]<0||(t+i==p->ep&&p->b[f+i]==-s)))add(&l,p,f,t+i);
            continue;
        }
        for(int d=a==KNIGHT?8:a==BISHOP?4:0;d<(a==KNIGHT?16:a==ROOK?4:8);d++){
            for(int x=file(f)+dx[d],y=rank(f)+dy[d];on(x,y);x+=dx[d],y+=dy[d]){
                int t=sq(x,y);
                if(p->b[t]*s>0)break;
                add(&l,p,f,t);
                if(a==KING||a==KNIGHT||p->b[t])break;
            }
        }
        if(a==KING&&f==(s>0?4:60)&&p->rights&&!attacked(p,f,-s)){
            int rights=p->rights>>(s==1?0:2);
            for(int i=-1;i<=1;i+=2){
                if(!(rights&(i==1?1:2))||p->b[i==1?f+3:f-4]!=s*ROOK)continue;
                if(p->b[f+i]||p->b[f+2*i]||(i<0&&p->b[f-3]))continue;
                if(!attacked(p,f+i,-s))add(&l,p,f,f+2*i);
            }
        }
    }
    return l;
}
static int relevant_ep(const Position *p){
    if(p->ep<0)return -1;
    List l=legal(p);
    for(int i=0;i<l.n;i++)if(l.m[i].to==p->ep&&mag(p->b[l.m[i].from])==PAWN)return p->ep;
    return -1;
}
static int identical(const Position *a,const Position *b){
    if(a->turn!=b->turn||a->rights!=b->rights)return 0;
    for(int i=0;i<64;i++)if(a->b[i]!=b->b[i])return 0;
    return a->ep==b->ep||relevant_ep(a)==relevant_ep(b);
}
static int insufficient(const Position *p){
    int n=0,knights=0,colors=0;
    for(int i=0;i<64;i++){
        int a=mag(p->b[i]);
        if(!a||a==KING)continue;
        if(a!=BISHOP&&a!=KNIGHT)return 0;
        n++;knights+=a==KNIGHT;colors|=1<<((rank(i)+file(i))&1);
    }
    return n<=1||(!knights&&colors!=3);
}
int state(const Position *line,int ply,const List *moves){
    const Position *p=line+ply;
    if(!moves->n)return check(p)?MATE:STALE;
    if(insufficient(p))return MATERIAL;
    if(p->half>=100)return FIFTY;
    int count=1;
    for(int i=ply-2;i>=0&&i>=ply-p->half;i-=2)
        if(identical(line+i,p)&&++count>=3)return REPEAT;
    return PLAY;
}
void san(const Position *p,const List *moves,Move m,char *out){
    int f=m.from,t=m.to,a=mag(p->b[f]),take=capture(p,m)>=0;
    const char letters[]="  NBRQK";
    if(a==KING&&mag(f-t)==2){
        *out++='O';*out++='-';*out++='O';
        if(t<f){*out++='-';*out++='O';}
    }else{
        int other=0,matchFile=0,matchRank=0;
        if(a!=PAWN){
            *out++=letters[a];
            for(int i=0;i<moves->n;i++){
                Move v=moves->m[i];
                if(v.from!=f&&v.to==t&&p->b[v.from]==p->b[f]){
                    other=1;matchFile|=file(v.from)==file(f);matchRank|=rank(v.from)==rank(f);
                }
            }
        }
        if((a==PAWN&&take)||(other&&(!matchFile||matchRank)))*out++='a'+file(f);
        if(matchFile)*out++='1'+rank(f);
        if(take)*out++='x';
        *out++='a'+file(t);*out++='1'+rank(t);
        if(m.promo){*out++='=';*out++=letters[m.promo];}
    }
    Position q=after(*p,m);
    if(check(&q))*out++=legal(&q).n?'+':'#';
    *out=0;
}
