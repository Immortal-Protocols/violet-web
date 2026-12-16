#include <assert.h>
#include <stdio.h>
#include <string.h>
#include "../apps/chess/game.h"
static int square(const char *s){return sq(s[0]-'a',s[1]-'1');}
static void click(const char *s){
    draw();int i=square(s);Point p=foot(i);
    assert(target(p.x,p.y)==i);tap(p.x,p.y);
}
static void step(const char *move,int mode){
    int last=g.ply;
    click(move);click(move+2);
    assert(g.ply==last+1&&g.active);
    if(mode==2)action(SKIP);
    else {
        g.fast=mode;
        for(int i=0;g.active&&i<400;i++){draw();tick();samples();}
    }
    assert(!g.active);
}
static int same(Position a,Position b){
    return !memcmp(a.b,b.b,64)&&a.turn==b.turn&&a.ep==b.ep&&a.half==b.half&&a.rights==b.rights;
}
static void opening(int h){
    Position old[10];char log[10][12];Move m[10];layout(h);
    const char moves[][6]={"e2e4","d7d5","e4d5","d8d5"};
    for(int mode=0;mode<3;mode++){
        fresh(0);
        for(int i=0;i<4;i++){
            step(moves[i],mode);assert(!g.result);
            if(!mode){old[i]=*pos();m[i]=g.moves[i];strcpy(log[i],g.log[i]);}
            else {assert(same(old[i],*pos()));assert(!strcmp(g.log[i],log[i]));assert(!memcmp(&g.moves[i],m+i,sizeof(Move)));}
        }
        assert(pos()->b[square("d5")]==-QUEEN&&pos()->turn==1&&!strcmp(g.log[3],"Qxd5"));
        for(int i=2;i>=-1;i--){action(UNDO);assert(g.ply==i+1&&same(*pos(),i<0?start():old[i]));}
    }
    printf("360x%d  e4 d5 exd5 Qxd5, normal / fast / skip and undo OK\n",h);
    fresh(0);g.fast=0;
    const char line[][6]={"e2e4","e7e5","g1f3","b8c6","b1c3","g8f6","c3d5","f6d5"};
    for(int i=0;i<8;i++)step(line[i],0);
    assert(!strcmp(g.log[7],"Nxd5")&&g.scene.attacker==-KNIGHT&&g.scene.defender==KNIGHT);
    assert(pos()->b[square("d5")]==-KNIGHT);
    printf("360x%d  e4 e5 Nf3 Nc6 Nc3 Nf6 Nd5 Nxd5 OK\n",h);
}
static void composition(int a,int k,int b){
    fresh(0);*pos()=(Position){.turn=1,.ep=-1};
    pos()->b[a]=KING;pos()->b[k]=-KING;if(b>=0)pos()->b[b]=QUEEN;refresh();
}
static void specials(void){
    fresh(0);
    const char line[][6]={"e2e4","a7a6","e4e5","d7d5","e5d6"};
    for(int i=0;i<5;i++)step(line[i],0);
    assert(!pos()->b[square("d5")]&&pos()->b[square("d6")]==1&&g.scene.victim==square("d5"));
    action(UNDO);assert(pos()->ep==square("d6")&&pos()->b[square("d5")]==-1);
    for(int side=-1;side<=1;side+=2)for(int way=-1;way<=1;way+=2){
        composition(4,60,-1);pos()->turn=side;int x=side==1?4:60,rook=x+(way<0?-4:3);
        pos()->b[rook]=ROOK*side;pos()->rights=side>0?3:12;refresh();
        Position orig=*pos();choose(x);choose(x+way*2);
        assert(g.active&&g.scene.castle&&pos()->b[x+way]==side*ROOK&&pos()->b[x+2*way]==side*KING);
        while(g.active){draw();tick();}action(UNDO);assert(same(orig,*pos()));
    }
    composition(4,60,-1);pos()->b[7]=ROOK;pos()->b[61]=-ROOK;pos()->rights=1;refresh();
    choose(4);choose(6);assert(g.ply==0);
    for(int side=-1;side<=1;side+=2)for(int i=0;i<4;i++){
        composition(4,60,-1);int a=side>0?48:8;
        pos()->b[a]=side;pos()->turn=side;refresh();Position before=*pos();
        choose(a);choose(a+side*8);assert(g.menu==PROMOTE&&g.ply==0);draw();
        tap(65+i*71,l.h/2);
        assert(pos()->b[a+side*8]==side*(5-i));action(UNDO);assert(same(before,*pos()));
    }
    puts("En passant, both castles on both sides, attacked transit and eight promotions OK");
    fresh(0);step("f2f3",2);step("e7e5",2);step("g2g4",2);step("d8h4",2);
    assert(g.checked&&g.result==MATE&&!strcmp(g.log[3],"Qh4#")&&pos()->b[4]==KING&&pos()->b[60]==-KING);
    action(UNDO);assert(!g.result);
    composition(square("c6"),square("a8"),square("b6"));pos()->turn=-1;refresh();assert(g.result==STALE);
    composition(0,63,-1);assert(g.result==MATERIAL);
    composition(0,63,12);pos()->half=100;refresh();assert(g.result==FIFTY);
    fresh(0);for(int i=0;i<2;i++){step("g1f3",2);step("g8f6",2);step("f3g1",2);step("f6g8",2);}
    assert(g.result==REPEAT);action(UNDO);assert(!g.result);
    puts("Check, mate, stalemate, bare kings, 50 moves, threefold repetition OK");
}
static void encounters(void){
    fresh(0);step("e2e4",2);step("c7c5",2);click("d2");int selected=g.select;
    Position keep=*pos();int count=0;
    for(int side=-1;side<=1;side+=2)for(int a=1;a<=6;a++)for(int d=1;d<=5;d++){
        action(SCENES);assert(g.menu==CATALOG);draw();
        int y=l.h/2-111;
        tap(55+(a-1)*46,y+58);tap(55+(d-1)*46,y+107);
        tap(side>0?100:225,y+143);tap(201,y+197);
        assert(g.preview&&g.scene.attacker==a*side&&g.scene.defender==-d*side);
        action(PAUSE);tick();assert(g.scene.frame==0);action(FRAME);assert(g.scene.frame==1);
        action(REPLAY);assert(!g.paused&&g.scene.frame==0);
        while(!g.paused){draw();tick();count++;}
        assert(g.scene.frame==g.scene.total-1);action(BACK);
        assert(same(*pos(),keep)&&g.ply==2&&g.select==selected&&!strcmp(g.log[1],"c5"));
    }
    printf("60 encounter previews, %d ticks, pause / single-step / replay / return / unchanged game OK\n",count);
}
static void interaction(void){
    fresh(0);draw();
    for(int i=0;i<64;i++){
        Point p=foot(i);assert(squareAt(p.x,p.y)==i);
        if(!pos()->b[i])continue;
        int body=0;
        for(int y=l.top;y<p.y-7;y++)for(int x=p.x-15;x<p.x+15;x++)
            if(hits[y][x]==i+1&&target(x,y)==i)body++;
        assert(body>4&&target(p.x,p.y)==i);
    }
    click("e2");tap(180,l.edge[2]);assert(g.ply==0);
    action(MUTE);play(BELL);assert(samples()==0);action(MUTE);assert(samples()>0);
    tap(124,10);assert(g.menu==MENU);tap(120,l.top+8);assert(g.menu==NEWGAME);
    tap(180,l.h/2+36);assert(g.mode==1);
    step("e2e4",2);for(int i=0;i<32&&g.ply==1;i++)tick();
    assert(g.ply==2&&g.active&&pos()->turn==1);action(UNDO);assert(same(*pos(),start())&&g.ply==0);
    puts("Tap targets, illegal move, mute / unmute, computer reply, undo pair OK");
}
int main(void){
    init(286);opening(286);specials();interaction();encounters();opening(764);interaction();
    for(int i=286;i<=784;i+=11){layout(i);for(int n=0;n<=HELP;n++){g.menu=n;draw();}}
    puts("Layout sweep OK");return 0;
}
