#pragma once
#include "rules.h"
#define W 360
#define MAXH 784
#define FPS 24
#define LIMIT 9000
enum {BLACK=0,WHITE=1};
typedef struct {int x,y;} Point;
typedef struct {int h,top,edge[9],foot[8],base,strip,phone;} Layout;
typedef struct {int piece,x,y,face,turn,step,travelX,travelY,bend,arm,lean,prop,lift,sink,flip,id,planted,finish;Point stepOffset[2];} Actor;
typedef struct {int at,span,pose,a,d,amount,cue;} Beat;
typedef struct {
    int attacker,defender,from,to,victim,castle,side,preview;
    int frame,total,walk,count; Beat beats[16];
} Scene;
enum {MISS,FOLD,HOP,WHEEL,SHRINK,TUMBLE};
enum {NONE,MENU,NEWGAME,PROMOTE,CATALOG,HISTORY,HELP};
enum {TAP=1,STEP,HEEL,TICK,CHIME,WHOOSH,CLACK,FALL,BELL,CHECK};
typedef struct {
    Position line[LIMIT+1];Move moves[LIMIT];char log[LIMIT][12];
    List legal;int ply,result,checked,select,hover,keyboard,menu,mode,mute,fast,wait,invalid,scroll;
    int sa,sd,sc,pending,paused,active,preview,savedSelection,drag;
    Scene scene;
} Game;
extern Game g;
extern Layout l;
extern U8 pixels[MAXH][W], hits[MAXH][W];
extern int rank_y[9];
static inline int min(int a,int b){return a<b?a:b;}
static inline int max(int a,int b){return a>b?a:b;}
static inline int clamp(int n,int a,int b){return min(max(a,n),b);}
static inline int mix(int a,int b,int t,int length){return a+((b-a)*t+(b>a?1:-1)*length/2)/max(1,length);}
static inline void dot(int x,int y,int v){if((unsigned)x<W&&(unsigned)y<(unsigned)l.h)pixels[y][x]=v;}
static inline Position *pos(void){return &g.line[g.ply];}
void box(int x,int y,int w,int h,int c);
void line(int x,int y,int u,int v,int color);
void rect(int x,int y,int w,int h,int c);
void shade(int x,int y,int w,int h,int step);
int width(const char *s);
void text(int x,int y,const char *s,int color);
void center(int x,int y,const char *s,int color);
void number(int x,int y,int n,int c);
void layout(int h);
Point foot(int square);
int squareAt(int x,int y);
void ground(void);
void mark(int s,int style);
void actor(Actor a);
void icon(int role,int x,int y,int s);
void setup(Scene *s,int attacker,int defender,int from,int to,int victim,int castle,int preview);
int actors(Scene *s,Actor *stack);
void cues(Scene *s);
const char *title(int attacker,int victim);
void play(int cue);
extern short pcm[12000];
int samples(void);
void fresh(int mode);
void init(int h);
void action(int command);
void tap(int x,int y);
void hover(int x,int y);
void tick(void);
void draw(void);
void commit(Move m);
void restartPreview(void);
int target(int x,int y);
extern const char names[7][8];
enum {GAME=1,SCENES,UNDO,MUTE,FAST,SKIP,NEW,CLOSE,TWO,CPU,PREVIEW,BACK,PAUSE,FRAME,REPLAY,MOVES,OLDER,NEWER,GUIDE,WHITEA,BLACKA,FIRST_A=30,FIRST_D=40,FIRST_P=50};
int controls(int x,int y);
int buttonAt(int x,int y);
void refresh(void);
void choose(int s);
void arrow(int x,int y);
void enter(void);
