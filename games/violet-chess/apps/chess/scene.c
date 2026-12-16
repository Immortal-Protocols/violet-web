#include "game.h"
#include "encounters.h"
enum {WALK,NOTICE,HESITATE,READY,ACT,HOLD,LEAVE,HOME,REST,COURTESY};
const char *title(int a,int d){return scripts[mag(a)-1][mag(d)-1].name;}
static void beat(Scene *s,int pose,int span,int amount,int cue){
    s->beats[s->count++]=(Beat){.at=s->total,.span=span,.pose=pose,.amount=amount,.cue=cue};
    s->total+=span;
}
static int direction(Scene *s){
    int x=foot(s->from).x-foot(s->to).x;
    return x?x>0?-1:1:file(s->to)<4?1:-1;
}
static Point parking(Scene *s,int actor){
    Point end=foot(s->to);
    if(s->defender){
        int wide=mag(s->attacker)==KNIGHT||mag(s->defender)==KNIGHT;
        end.x+=direction(s)*(actor?-(13+wide*2):12+wide*2);
        end.x=clamp(end.x,30,329);
    }
    return end;
}
void setup(Scene *s,int a,int d,int from,int to,int victim,int castle,int preview){
    *s=(Scene){.attacker=a,.defender=d,.from=from,.to=to,.victim=victim,.castle=castle,.preview=preview};
    Timing key=framesPerBeat;
    int r=mag(a);Point p=foot(from),q=parking(s,1);
    int dx=mag(q.x-p.x),dy=mag(q.y-p.y);
    int dist=max(dx,dy)+min(dx,dy)/3;
    int count=clamp((dist+gait[r][1]/2)/gait[r][1],3,24);
    s->walk=count*gait[r][0];
    beat(s,WALK,s->walk,0,0);
    if(d){
        Script c=scripts[r-1][mag(d)-1];
        beat(s,NOTICE,key.notice,c.reply,0);
        beat(s,HESITATE,c.wait,c.reply,0);
        if(c.gesture==YIELD){
            beat(s,COURTESY,key.side,1,STEP);
            beat(s,HESITATE,key.firstHold,LOOK,0);
            beat(s,COURTESY,key.side,-1,HEEL);
            beat(s,HESITATE,key.secondHold,LOOK,0);
            beat(s,COURTESY,key.side,2,STEP);
        }else{
            beat(s,READY,key.ready+r,c.gesture,0);
            beat(s,ACT,c.gesture==DECREE?key.decree:key.act,c.gesture,r==QUEEN||r==BISHOP?CHIME:r==ROOK?CLACK:WHOOSH);
        }
        beat(s,HOLD,c.hold,c.gesture,0);
        beat(s,LEAVE,c.exit==FOLD?key.bow:key.leave,c.exit,c.exit==TUMBLE?CLACK:FALL);
        beat(s,HOME,key.home,0,STEP);
    }
    beat(s,REST,key.rest,0,0);
}
static Beat now(Scene *s){
    for(int i=0;i<s->count;i++)if(s->frame<s->beats[i].at+s->beats[i].span)return s->beats[i];
    return s->beats[s->count-1];
}
void cues(Scene *s){
    Beat k=now(s);int frame=s->frame-k.at,r=mag(s->attacker);
    if(!frame&&k.cue)play(k.cue);
    if(k.pose==WALK){
        int rate=gait[r][0];
        if(frame%rate==rate/2)play(r==ROOK?CLACK:r==KNIGHT?HEEL:(frame/rate)%2?STEP:TICK);
    }
    if(k.pose==LEAVE&&k.amount==FOLD&&frame==14&&mag(s->defender)==PAWN)play(TICK);
    if(k.pose==ACT&&k.amount==KNOCK&&frame==5)play(CLACK);
}
static Actor idle(int a,Point p,int flip){
    return (Actor){.piece=a,.x=p.x,.y=p.y,.face=a<0,.step=-1,.flip=flip,.id=-1};
}
// Each stride alternates a stationary support foot with a lifted passing foot.
static void walk(Actor *a,Point p,Point q,int f,int n,int count){
    f=clamp(f,0,n);
    int r=mag(a->piece);
    a->x=mix(p.x,q.x,f,n);a->y=mix(p.y,q.y,f,n);
    a->flip=mag(q.x-p.x)*3<mag(q.y-p.y)?(p.x>=180?-1:1):q.x>p.x?1:-1;
    if(f==n)return;
    // Lock the supporting boot to a world-space midpoint. The second boot
    // advances from the previous midpoint to the next over the same interval.
    int k=f*count/n,progress=f*count-k*n;
    a->planted=1;
    for(int i=0;i<2;i++){
        int plant=2*k+1;
        int b=clamp(plant-2,0,2*count),c=clamp(plant+2,0,2*count);
        int coord=i==(k&1)?plant*n:mix(b*n,c*n,progress,n);
        a->stepOffset[i]=(Point){mix(p.x,q.x,coord,2*count*n)-a->x,
            mix(p.y,q.y,coord,2*count*n)-a->y};
    }
    a->step=f*6*count/n%12;
    a->travelX=(q.x-p.x)/count;a->travelY=(q.y-p.y)/count;
    int d=a->step<6?-1:1;
    if(mag(q.x-p.x)>mag(q.y-p.y)/2)a->face=2;
    a->lean=d*gait[r][3];a->turn=a->face==2?gait[r][2]:0;
    if(r==ROOK)a->bend=a->step%6<2?1:0;
    if(r==KNIGHT)a->arm=2+min(a->step%6,6-a->step%6);
    if(r==BISHOP)a->prop=d*2;
    if(r==KING)a->arm=d;
}
static void respond(Actor *d,int reply,int weight){
    int u=weight;
    d->turn=1;
    if(reply==BOW){d->bend=u/2;d->lean=d->flip*u/3;d->prop=u/2;}
    if(reply==REAR){d->arm=u;d->lean=-d->flip*u/3;}
    if(reply==LOOK){d->lean=d->flip*u/4;d->arm=u/3;}
    if(reply==BRACE){d->bend=u/3;d->arm=u/2;}
    if(reply==STARTLE){d->lift=u/3;d->arm=u/2;d->lean=-d->flip*u/3;}
    if(reply==PEEK){d->lean=d->flip*u/3;d->arm=u/3;d->bend=u/4;}
}
static void gesture(Actor *a,int style,int u,int wave){
    int s=a->flip;
    a->turn=1;
    switch(style){
    case YIELD:case SALUTE:a->arm=u/2;a->bend=wave/3;a->prop=-u/3;break;
    case KNOCK:a->prop=wave;a->arm=wave/2;a->lean=s*wave/4;break;
    case VAULT:a->arm=wave;a->lift=wave;a->lean=s*wave/4;a->x+=s*wave;break;
    case STAMP:a->bend=u/2;a->arm=wave;a->lift=wave/2;break;
    case REIN:a->arm=u;a->lean=-s*u/3;a->prop=-u/2;break;
    case PREACH:a->arm=u*2/3;a->prop=-u/2;a->lean=-s*u/4;break;
    case POINT:case DECREE:a->arm=u/2;a->prop=u;a->lean=s*u/5;break;
    case SWEEP:a->arm=wave/2;a->prop=2*u-9;a->lean=s*u/4;break;
    case SHOVE:a->lean=s*u/3;a->arm=u;a->x+=s*u/3;break;
    case RUMBLE:a->bend=wave/2;a->arm=u/2;a->lean=s*(u%3-1);break;
    case CURTSY:a->bend=u/2;a->arm=u/3;a->prop=u/2;break;
    case SPIN:case ORBIT:a->arm=u*2/3;a->face=wave<4?2:wave<8?1:0;a->prop=wave/2;break;
    case COMMAND:a->arm=u;a->lean=s*u/3;break;
    }
}
int actors(Scene *s,Actor *out){
    int sign=direction(s),r=mag(s->attacker),time=s->frame;
    Point p=foot(s->from),q=foot(s->to),ap=parking(s,1),dp=parking(s,0);
    Actor a=idle(s->attacker,ap,sign),d={0};
    Beat b=now(s);int t=time-b.at,n=b.span,u=clamp(t*12/n,0,12),v=12-u;
    int wave=2*min(u,v),show=s->defender&&b.pose!=REST&&b.pose!=HOME;
    Script c={0};
    if(s->defender){
        c=scripts[r-1][mag(s->defender)-1];
        d=idle(s->defender,dp,-sign);d.face=a.face=2;
    }
    if(b.pose==WALK){
        a.face=a.piece<0;
        walk(&a,p,ap,t,n,n/gait[r][0]);
        if(show){
            Point base=foot(s->victim);int f=clamp(t-n+14,0,14);
            d.face=d.piece<0;walk(&d,base,dp,f,14,2);
            d.flip=-sign;
            if(f>1){d.turn=1;d.face=2;}
        }
    }else if(b.pose==NOTICE||b.pose==HESITATE){
        a.bend=b.pose==NOTICE?wave/5:0;
        respond(&d,b.amount,b.pose==NOTICE?u:12);
        if(c.gesture==YIELD&&b.amount==LOOK&&time<s->beats[5].at){a.x+=sign*5;d.x+=sign*5;}
        if(c.gesture==YIELD&&b.amount==LOOK&&time>=s->beats[5].at){a.x-=sign*5;d.x-=sign*5;}
    }else if(b.pose==COURTESY){
        int from=b.amount==1?0:b.amount==-1?5:-5;
        int offset=sign*mix(from,b.amount==2?0:b.amount*5,t,n-1);
        a.x+=offset;d.x+=b.amount==2?sign*mix(-5,6,t,n-1):offset;
        a.step=d.step=t*12/n;a.travelX=d.travelX=sign*(b.amount==1?3:b.amount==-1?-5:4);
        if(b.amount==2&&t>=5){a.x=ap.x;a.step=-1;}
        a.bend=2;d.bend=2;a.prop=-3;d.prop=-3;
    }else if(b.pose==READY){
        respond(&d,c.reply,v);a.bend=u/4;a.lean=-sign*u/4;a.arm=u/3;a.prop=-u/2;
    }else if(b.pose==ACT||b.pose==HOLD){
        int strength=b.pose==ACT?u:12;
        gesture(&a,b.amount,strength,b.pose==ACT?(b.amount==KNOCK?2*min(u%6,6-u%6)*2:wave):0);
        if(c.gesture==YIELD)d.x+=sign*6;
        d.lean=sign*strength/4;d.arm=strength/3;d.turn=-1;
        if(c.exit==FOLD)d.bend=strength/3;
        if(c.exit==HOP)d.lift=strength/3;
    }else if(b.pose==LEAVE){
        gesture(&a,c.gesture,v,0);
        d.lean=sign*v/4;d.arm=v/3;d.turn=-1;
        if(c.gesture==YIELD){d.x+=sign*6;a.arm=5;}
        switch(b.amount){
        case MISS:d.x+=sign*u;d.step=t%12;d.travelX=5*sign;d.lean=sign*4;d.arm=6;d.prop=6;break;
        case HOP:d.lift=v/3+wave;d.x+=sign*u/2;d.arm=8;break;
        case WHEEL:d.flip=t%6<3?-sign:sign;d.face=t%4<2?1:0;d.arm=wave/2;break;
        case FOLD:d.bend=4+u/2;d.lean=-sign*u/2;d.prop=-u;d.arm=-u/2;break;
        case TUMBLE:d.lean=(t%4-2)*2;d.bend=u/2;d.arm=-u/2;break;
        case SHRINK:d.bend=u/2;d.arm=wave/2;break;
        }
        d.finish=b.amount;
        int gone=b.amount==FOLD?8:5;
        d.sink=max(0,t-gone)*54/(n-1-gone);
        if(b.amount==FOLD){
            d.arm=-u/2;d.prop=-u/2;
            if(mag(d.piece)==PAWN){
                // The last salute. The empty helmet stays for a beat, then
                // tips towards the victor before the victor takes the square.
                if(t>=14)d.sink=t<20?34:34+5*(t-20);
                if(t>=9&&t<14)d.sink=(t-8)*3;
                a.arm=t<18?5:2;a.prop=t<18?7:3;
            }
        }
    }else if(b.pose==HOME){
        walk(&a,ap,q,t,n,2);
    }else{
        a=idle(s->attacker,q,file(s->to)>3?-1:1);a.bend=v/5;
    }
    int count=0;
    if(show){
        d.x=clamp(d.x,22,W-23);
        d.lift=min(d.lift,max(0,d.y-l.top-46));
        out[count++]=d;
    }
    a.x=clamp(a.x,22,W-23);a.lift=min(a.lift,max(0,a.y-l.top-46));
    out[count++]=a;
    if(s->castle){
        int left=s->to<s->from,base=rank(s->from)*8;
        Point from=foot(base+(left?0:7)),to=foot(base+(left?3:5));
        Actor rook=idle(s->attacker>0?ROOK:-ROOK,to,left?1:-1);
        int n=s->walk/2;walk(&rook,from,to,clamp(time-s->walk+n,0,n),n,5);
        out[count++]=rook;
    }
    return count;
}
