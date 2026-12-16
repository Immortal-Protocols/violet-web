#include "game.h"
Game g;
const char names[7][8]={"","Pawn","Knight","Bishop","Rook","Queen","King"};
void refresh(void){
    g.legal=legal(pos());g.result=state(g.line,g.ply,&g.legal);g.checked=check(pos());
    g.select=g.hover=g.drag=-1;g.scroll=0;g.invalid=0;g.wait=0;
}
void fresh(int mode){
    g.ply=0;g.line[0]=start();g.mode=mode;g.preview=g.active=g.menu=g.paused=g.keyboard=0;
    refresh();
}
void init(int h){layout(h);g.sa=1;g.sd=1;g.sc=1;fresh(0);}
static int cpu(void){return !g.preview&&g.mode&&pos()->turn==-1&&!g.result;}
static void endScene(void){
    if(g.preview){g.paused=1;g.scene.frame=g.scene.total-1;return;}
    g.active=0;
    if(g.checked||g.result)play(g.result?BELL:CHECK);
    g.wait=12;
}
void commit(Move m){
    // Commit once, before presentation. The renderer reads the preceding snapshot.
    if(g.ply>=LIMIT||g.preview||g.active||g.result)return;
    Position *before=pos();int victim=capture(before,m);
    int a=before->b[m.from],d=victim<0?0:before->b[victim];
    san(before,&g.legal,m,g.log[g.ply]);g.moves[g.ply]=m;
    g.line[++g.ply]=after(*before,m);refresh();
    setup(&g.scene,a,d,m.from,m.to,victim,mag(a)==KING&&mag(m.from-m.to)==2,0);
    g.active=1;g.menu=0;g.paused=0;
}
static void jump(int delta){
    Scene *s=&g.scene;
    while(delta-->0&&g.active){
        if(s->frame+1>=s->total){endScene();break;}
        s->frame++;cues(s);
    }
}
void tick(void){
    if(g.invalid>0)g.invalid--;
    if(g.menu)return;
    if(g.active){if(!g.paused)jump(g.fast?4:1);return;}
    if(cpu()){
        if(g.wait>0)g.wait--;
        else commit(computer(pos(),g.legal));
    }
}
void restartPreview(void){
    if(!g.preview)g.savedSelection=g.select;
    int from=sq(2,g.sc>0?2:5),to=sq(3,g.sc>0?4:3);
    setup(&g.scene,g.sa*g.sc,-g.sd*g.sc,from,to,to,0,1);
    g.preview=g.active=1;g.menu=g.paused=g.invalid=0;g.select=g.hover=-1;
}
static void leavePreview(void){
    g.active=g.preview=g.menu=g.paused=0;g.select=g.savedSelection;
}
void action(int command){
    if(command<1)return;
    if(command==MUTE){if(g.menu==MENU)g.menu=0;g.mute=!g.mute;if(!g.mute)play(TAP);return;}
    if(command==FAST){if(g.menu==MENU)g.menu=0;g.fast=!g.fast;play(TAP);return;}
    if(command==CLOSE){
        if(g.menu){if(g.menu==CATALOG&&g.preview){g.sa=mag(g.scene.attacker);g.sd=mag(g.scene.defender);g.sc=g.scene.attacker>0?1:-1;}g.menu=0;}
        else if(g.preview)leavePreview();
        else {g.select=-1;g.keyboard=0;}
        return;
    }
    if(command==SKIP&&g.active){g.menu=0;endScene();return;}
    if(g.preview){
        if(!g.menu&&(command==WHITEA||command==BLACKA)){g.sc=-g.sc;restartPreview();return;}
        if(command==BACK){leavePreview();return;}
        if(command==PAUSE){if(g.scene.frame+1>=g.scene.total)restartPreview();else g.paused=!g.paused;return;}
        if(command==FRAME){g.paused=1;jump(1);return;}
        if(command==REPLAY){restartPreview();return;}
    }
    if(command==SCENES){if(g.active&&!g.preview)endScene();g.menu=CATALOG;return;}
    if(g.menu==CATALOG){
        if(command>=FIRST_A&&command<FIRST_A+6)g.sa=command-FIRST_A+1;
        if(command>=FIRST_D&&command<FIRST_D+5)g.sd=command-FIRST_D+1;
        if(command==WHITEA||command==BLACKA)g.sc=command==WHITEA?1:-1;
        if(command==PREVIEW)restartPreview();
        return;
    }
    if(g.preview)return;
    if(command==GAME){g.menu=g.menu==MENU?NONE:MENU;return;}
    if(command==NEW){g.menu=NEWGAME;return;}
    if(command==TWO||command==CPU){fresh(command==CPU);return;}
    if(command==UNDO){
        g.menu=0;
        if(g.ply){
            g.active=g.paused=0;--g.ply;
            if(g.mode&&pos()->turn==-1&&g.ply)--g.ply;
            refresh();play(TICK);
        }
        return;
    }
    if(command==MOVES){g.menu=HISTORY;g.scroll=0;return;}
    if(command==OLDER||command==NEWER){
        g.scroll=clamp(g.scroll+(command==OLDER?6:-6),0,max(0,(g.ply+1)/2-1));return;
    }
    if(command==GUIDE){g.menu=HELP;return;}
    if(command>=FIRST_P&&command<FIRST_P+4&&g.menu==PROMOTE){
        int r=QUEEN-(command-FIRST_P);
        for(int i=0;i<g.legal.n;i++){
            Move m=g.legal.m[i];
            if(m.from==g.select&&m.to==g.pending&&m.promo==r){commit(m);return;}
        }
    }
}
static int indexOf(int s){
    if(s<0||g.select<0)return -1;
    for(int i=0;i<g.legal.n;i++)if(g.legal.m[i].from==g.select&&g.legal.m[i].to==s)return i;
    return -1;
}
int target(int x,int y){
    if((unsigned)x>=W||(unsigned)y>=(unsigned)l.h)return -1;
    int body=hits[y][x]-1,tile=squareAt(x,y);
    if(tile>=0&&pos()->b[tile]&&mag(y-foot(tile).y)<=3&&mag(x-foot(tile).x)<13&&
       (g.select<0||indexOf(tile)>=0||indexOf(body)<0))return tile;
    if(indexOf(body)>=0&&pos()->b[body])return body;
    if(indexOf(tile)>=0)return tile;
    // A click in the foot strip belongs to that rank even under an overhang.
    if(tile>=0&&pos()->b[tile]*pos()->turn>0&&
       (body<0||pos()->b[body]*pos()->turn<0||mag(y-foot(tile).y)<=3))return tile;
    if(body>=0)return body;
    return tile;
}
void hover(int x,int y){if(!g.keyboard&&!g.menu&&!g.active)g.hover=target(x,y);}
void choose(int s){
    if(g.active||cpu()||g.result||s<0)return;
    int idx=indexOf(s);
    if(idx>=0){
        Move m=g.legal.m[idx];
        if(m.promo){g.pending=m.to;g.menu=PROMOTE;}else commit(m);
    }else if(s==g.select)g.select=-1;
    else if(pos()->b[s]*pos()->turn>0){g.select=s;g.invalid=0;play(TAP);}
    else g.invalid=21;
}
void tap(int x,int y){
    g.keyboard=0;
    int cmd=buttonAt(x,y);
    if(cmd){action(cmd);return;}
    if(g.menu){action(CLOSE);return;}
    if(y>=l.top&&y<l.base)choose(target(x,y));
}
void arrow(int dx,int dy){
    if(g.menu||g.active)return;
    if(!g.keyboard||g.hover<0)g.hover=g.select>=0?g.select:pos()->turn>0?12:52;
    else g.hover=sq(clamp(file(g.hover)+dx,0,7),clamp(rank(g.hover)+dy,0,7));
    g.keyboard=1;
}
void enter(void){if(g.menu==CATALOG)restartPreview();else if(g.preview)action(PAUSE);else if(g.keyboard&&!g.menu)choose(g.hover);}
static void boardActors(void){
    Actor stack[36];int n=0;
    Scene *s=&g.scene;
    Position *base=g.active&&!g.preview?pos()-1:pos();
    if(!g.preview)for(int i=0;i<64;i++){
        int a=base->b[i];if(!a)continue;
        if(g.active&&(i==s->from||i==s->victim||
          (s->castle&&i==rank(s->from)*8+(s->to<s->from?0:7))))continue;
        Point p=foot(i);
        Actor v={.piece=a,.x=p.x,.y=p.y,.face=a<0,.step=-1,.flip=file(i)>3?-1:1,.id=i};
        if(!g.active&&g.select==i){v.arm=2;v.turn=1;}
        if(!g.active&&g.checked&&a==KING*pos()->turn){v.arm=3;v.turn=1;}
        stack[n++]=v;
    }
    if(g.active)n+=actors(s,stack+n);
    // Rank then foot depth. Neighbours give the encounter room at the lip of a tile.
    for(int i=1;i<n;i++){
        Actor a=stack[i];int j=i;
        while(j&&stack[j-1].y>a.y){stack[j]=stack[j-1];--j;}
        stack[j]=a;
    }
    for(int i=0;i<n;i++)actor(stack[i]);
}
void draw(void){
    ground();
    if(!g.active){
        if(g.ply){Move last=g.moves[g.ply-1];mark(last.from,3);mark(last.to,3);}
        if(g.checked)for(int i=0;i<64;i++)if(pos()->b[i]==pos()->turn*KING)mark(i,2);
        if(g.hover>=0&&!g.menu&&(g.keyboard||indexOf(g.hover)>=0||pos()->b[g.hover]*pos()->turn>0))mark(g.hover,4);
        if(g.select>=0){
            mark(g.select,2);
            for(int i=0;i<g.legal.n;i++){
                Move m=g.legal.m[i];if(m.from==g.select)mark(m.to,capture(pos(),m)<0?1:0);
            }
        }
    }
    boardActors();
    controls(-1,-1);
}
