#include "game.h"
// The same coordinates drive painting, touch, pointer and keyboard tooltips.
static int mx,my,hit,painting;
static void area(int x,int y,int w,int h,int cmd){
    if(mx>=x&&mx<x+w&&my>=y&&my<y+h)hit=cmd;
}
static void button(int x,int y,int w,int h,const char *label,int id,int active){
    area(x,y,w,h,id);if(!painting)return;
    box(x,y,w,h,!active);rect(x,y,w,h,0);
    for(int i=0;i<4;i++)dot(x+(i&1?w-1:0),y+(i&2?h-1:0),1);
    center(x+w/2,y+(h-7)/2,label,active);
}
static void chevron(int x,int y,int c){
    for(int i=0;i<3;i++)box(x+i,y+i,5-2*i,1,c);
}
static void emblem(int x,int y){
    const int a[]={224,496,496,7159,8127,7967,3598,1980,4094,4030,3614,3598,0};
    for(int j=0;j<13;j++)for(int i=0;i<13;i++)if(a[j]&(1<<i))dot(x+i,y+j,0);
}
static void tool(int x,int id,int active){
    int y=l.top/2-1,c=active;
    area(x-17,0,34,l.top,id);
    if(!painting)return;
    if(active)box(x-12,y-7,25,15,0);
    if(id==UNDO){
        for(int i=0;i<5;i++)box(x-7+i,y-1-i,1,i*2+1,c);
        box(x-3,y-2,7,2,c);box(x+3,y-1,2,2,c);box(x+4,y,2,4,c);box(x+3,y+4,2,1,c);box(x,y+5,4,1,c);
        if(!g.ply)for(int i=-8;i<=8;i++)for(int k=-6;k<=6;k++)if((i+k)&1)dot(x+i,y+k,1);
    }else if(id==MUTE){
        // Outline the cone and leave a break between the two sound waves.
        int h=l.phone&&!active?9:6, w=l.phone?11:8;
        line(x-w,y-3,x-w+4,y-3,c);line(x-w,y-3,x-w,y+3,c);
        line(x-w,y+3,x-w+4,y+3,c);
        line(x-w+4,y-3,x-1,y-h,c);line(x-1,y-h,x-1,y+h,c);
        line(x-1,y+h,x-w+4,y+3,c);line(x-w+4,y-3,x-w+4,y+3,c);
        if(g.mute){line(x+2,y-3,x+8,y+3,c);line(x+2,y+3,x+8,y-3,c);}
        else for(int r=4;r<=w;r+=w-4){
            line(x+r-2,y-r+1,x+r,y-1,c);line(x+r,y-1,x+r,y+1,c);
            line(x+r,y+1,x+r-2,y+r-1,c);
        }
    }else if(id==FAST){
        for(int k=-6;k<=0;k+=6)for(int i=0;i<6;i++)box(x+k+i,y-5+i,1,11-2*i,c);
    }else if(id==SKIP){
        for(int i=0;i<7;i++)box(x-5+i,y-4+i*2/3,1,9-2*(i*2/3),c);
        box(x+3,y-5,2,11,c);
        if(!g.active)for(int i=-6;i<=6;i++)for(int k=-6;k<=6;k++)if((i+k)&1)dot(x+i,y+k,1);
    }
}
static void menuBar(void){
    int y=l.top/2-4;
    if(painting){box(0,0,W,l.top,1);box(0,l.top-1,W,1,0);}
    if(g.preview){
        int h=l.top-1;
        button(0,0,50,h,"Back",BACK,0);
        button(49,0,65,h,"Scenes",SCENES,0);
        button(113,0,61,h,g.paused?"Play":"Pause",PAUSE,!g.paused);
        button(173,0,55,h,"Step",FRAME,0);
        button(227,0,58,h,"Replay",REPLAY,0);
        tool(304,FAST,g.fast);tool(340,MUTE,g.mute);
    }else{
        area(0,0,102,l.top,GUIDE);area(103,0,46,l.top,GAME);area(149,0,62,l.top,SCENES);
        if(painting){
            emblem(8,y-2);
            int x=24;
            for(const char *s="Violet Chess";*s;s++){char part[2]={*s,0};text(x,y,part,0);text(x+1,y,part,0);x+=width(part)+2;}
            box(102,y-2,1,12,0);
            if(g.menu==MENU)box(103,0,46,l.top-1,0);
            text(109,y,"Game",g.menu==MENU);chevron(137,y+3,g.menu==MENU);
            text(155,y,"Scenes",0);chevron(197,y+3,0);
        }
        tool(233,UNDO,0);tool(267,FAST,g.fast);tool(301,SKIP,0);tool(337,MUTE,g.mute);
    }
}
static const char *status(void){
    if(g.active)return g.scene.attacker>0?"White moves":"Black moves";
    if(g.result==MATE)return pos()->turn>0?"Mate - Black wins":"Mate - White wins";
    if(g.result==STALE)return "Draw - stalemate";
    if(g.result==MATERIAL)return "Draw - material";
    if(g.result==FIFTY)return "Draw - 50 moves";
    if(g.result==REPEAT)return "Draw - repetition";
    if(g.invalid)return "Illegal move";
    if(g.checked)return pos()->turn>0?"White in check":"Black in check";
    if(pos()->turn<0&&g.mode)return "Thinking...";
    return pos()->turn>0?"White to move":"Black to move";
}
static void pulse(int x,int y,int side){
    box(x-4,y-2,9,5,0);box(x-3,y-3,7,7,0);box(x-2,y-4,5,9,0);
    if(side>0){box(x-3,y-1,7,3,1);box(x-2,y-2,5,5,1);box(x-1,y-3,3,7,1);}
}
static void moves(int x,int y,int w,int h,int rows){
    int step=(h-19)/rows;
    int last=max(min(rows,(g.ply+1)/2),(g.ply+1)/2-g.scroll);
    if(painting){
        rect(x,y,w,h,0);box(x,y,w,17,0);
        center(x+18,y+5,"#",1);center(x+w/3,y+5,"White",1);center(x+w*3/4,y+5,"Black",1);
        for(int i=0;i<rows;i++){
            int cy=y+17+i*step,idx=max(0,last-rows)+i;
            if(i)for(int j=x+1;j<x+w-1;j+=3)dot(j,cy,0);
            int ty=cy+step/2-3;
            number(x+18,ty,idx+1,0);
            for(int s=0;s<2;s++){
                int at=idx*2+s;
                center(x+(s?w*3/4:w/3),ty,at<g.ply?g.log[at]:"-",0);
            }
        }
        box(x+35,y,1,h,0);box(x+w*13/24,y,1,h,0);
    }
}
static void footer(void){
    int y=l.strip,space=l.h-y,hh=l.phone?32:18,ty=y+hh/2-4;
    if(painting){box(0,l.base,W,l.h-l.base,1);box(0,y-1,W,1,0);}
    if(g.preview){
        if(painting){
            text(8,ty,names[g.sa],0);text(51,ty,"vs",0);text(70,ty,names[g.sd],0);
            center(192,ty,title(g.sa,g.sd),0);
            pulse(279,ty+3,g.sc);number(301,ty,g.scene.frame+1,0);center(320,ty,"/",0);number(339,ty,g.scene.total,0);
            box(0,y+hh-2,W*(g.scene.frame+1)/g.scene.total,2,0);
        }
        if(space>=hh+130&&painting){
            moves(13,y+hh+57,333,space-hh-69,clamp((space-hh-90)/20,1,6));
        }
        if(space>=hh+50){
            button(13,y+hh+13,105,30,"Other side",g.sc==1?BLACKA:WHITEA,0);
            button(127,y+hh+13,105,30,"Change cast",SCENES,0);
            button(241,y+hh+13,105,30,"Back to game",BACK,1);
        }
        return;
    }
    if(painting){
        pulse(13,ty+3,g.active?g.scene.attacker:pos()->turn);text(23,ty,status(),0);
        if(g.select>=0){
            char a[3]={'a'+file(g.select),'1'+rank(g.select),0};
            center(148,ty,names[mag(pos()->b[g.select])],0);text(172,ty,a,0);
        }else if(g.ply){
            int j=(g.ply-1)&~1;number(135,ty,j/2+1,0);text(146,ty,".",0);
            text(153,ty,g.log[j],0);if(j+1<g.ply)text(205,ty,g.log[j+1],0);
        }else center(178,ty,"Move 1",0);
        if(g.result)text(288,ty,"New game",0);
        else text(278,ty,g.mode?"Computer":"Two players",0);
        chevron(346,ty+3,0);
    }
    area(110,y,149,hh,MOVES);area(264,y,96,hh,NEW);
    int start=y+hh+3,avail=l.h-start;
    if(avail>45){
        int top=l.h-43;
        if(avail>115){
            int size=top-start-9;
            moves(11,start,212,size,clamp((size-19)/20,1,7));
            if(painting){
                rect(231,start,118,size,0);box(231,start,118,17,0);center(290,start+5,"Captured",1);
                for(int side=0;side<2;side++){
                    int y0=start+18+(size-18)*side/2,k=0;
                    if(side)box(232,y0,116,(size-18)/2,0);
                    for(int i=0;i<g.ply;i++){
                        int v=capture(&g.line[i],g.moves[i]);
                        if(v>=0&&(g.line[i].b[v]<0)==side){
                            icon(mag(g.line[i].b[v]),242+13*(k%8),y0+9+(k/8)*13,side);k++;
                        }
                    }
                    if(!k)center(290,y0+(size-18)/4-3,"-",side);
                }
            }
        }
        button(11,top,104,32,"New game",NEW,0);button(127,top,105,32,"Moves",MOVES,0);button(244,top,105,32,"Scenes",SCENES,0);
    }else if(avail>=12&&painting)center(180,start+1,g.checked?"Check":g.fast?"Fast play":"",0);
}
static void panel(int x,int y,int w,int h,const char *label){
    if(painting){
        box(x+3,y+3,w,h,0);box(x,y,w,h,1);rect(x,y,w,h,0);rect(x+2,y+2,w-4,h-4,0);
        for(int j=6;j<17;j+=2)box(x+6,y+j,w-12,1,0);
        box(x+w/2-width(label)/2-6,y+4,width(label)+12,14,1);center(x+w/2,y+8,label,0);
        box(x+4,y+4,16,15,1);rect(x+7,y+6,11,11,0);
        line(x+10,y+9,x+14,y+13,0);line(x+14,y+9,x+10,y+13,0);
        box(x+2,y+21,w-4,1,0);
    }
    area(x,y,w,h,-1);area(x,y,25,23,CLOSE);
}
static void popup(void){
    int mid=l.h/2;
    if(g.menu==MENU){
        int h=l.phone?34:20,y=l.top;
        int id[]={NEW,UNDO,MOVES,FAST,MUTE,GUIDE};
        const char *label[]={"New game","Undo","Move history",g.fast?"Normal speed":"Fast play",g.mute?"Sound on":"Mute","How to play"};
        const char *keys[]={"N","U","H","F","M","?"};
        if(painting){box(100,y+2,112,h*6+3,0);box(98,y,112,h*6+3,1);rect(98,y-1,112,h*6+4,0);}
        for(int i=0;i<6;i++){
            int py=y+h*i;
            area(98,py,112,h,id[i]);
            if(painting){text(107,py+h/2-2,label[i],0);center(197,py+h/2-2,keys[i],0);}
        }
    }else if(g.menu==NEWGAME){
        int y=mid-65;
        panel(61,y,238,130,"New game");
        if(painting)center(180,y+34,g.ply?"Replace the current game?":"Choose your opponent",0);
        button(77,y+52,206,29,"Two players",TWO,!g.mode);
        button(77,y+88,206,29,"Computer plays Black",CPU,g.mode);
    }else if(g.menu==PROMOTE){
        int y=mid-46;
        panel(28,y,304,92,"Promote pawn");
        for(int i=0;i<4;i++){
            int x=41+71*i;
            button(x,y+33,65,46,"",FIRST_P+i,0);
            if(painting){icon(5-i,x+32,y+47,0);center(x+32,y+60,names[5-i],0);}
        }
    }else if(g.menu==CATALOG){
        int y=mid-111;
        panel(29,y,302,222,"Encounter preview");
        if(painting){text(45,y+31,"Attacker",0);text(45,y+80,"Defender",0);}
        for(int row=0;row<2;row++)for(int i=0;i<6-row;i++){
            int x=44+i*46,py=y+43+row*49,k=(row?g.sd:g.sa)==i+1;
            button(x,py,42,31,"",(row?FIRST_D:FIRST_A)+i,k);
            if(painting){icon(i+1,x+21,py+9,k);center(x+21,py+19,names[i+1],k);}
        }
        button(44,y+132,133,26,"White attacks",WHITEA,g.sc>0);
        button(183,y+132,133,26,"Black attacks",BLACKA,g.sc<0);
        if(painting)center(180,y+167,title(g.sa,g.sd),0);
        button(44,y+184,82,26,"Cancel",CLOSE,0);button(135,y+184,181,26,"Play scene",PREVIEW,1);
    }else if(g.menu==HISTORY){
        int y=mid-108;
        panel(59,y,242,216,"Move history");moves(70,y+29,220,140,6);
        button(70,y+177,67,27,"Earlier",OLDER,0);button(146,y+177,67,27,"Later",NEWER,0);
        button(222,y+177,68,27,"Done",CLOSE,1);
    }else if(g.menu==HELP){
        int y=mid-97;
        panel(43,y,274,194,"Violet Chess  v0.1");
        if(painting){
            const char *s[]={"Tap a piece, then its destination.","Dots mark moves. Corners mark captures.","Tap the selected piece again to cancel.","Game changes opponent or opens history.","Scenes lets you replay a capture.","Undo   /   Fast play   /   Skip   /   Sound","Keys    U          F           Space       M"};
            for(int i=0;i<7;i++)center(180,y+34+i*16,s[i],0);
        }
        button(111,y+154,138,27,"Back",CLOSE,1);
    }
}
int controls(int x,int y){
    mx=x;my=y;hit=0;painting=x<0;
    menuBar();footer();
    if(g.menu){hit=0;popup();}
    return hit;
}
int buttonAt(int x,int y){return controls(x,y);}
