// BREAKWATER display and input for the VioletOS Moto G Play panel.
#include <errno.h>
#include <fcntl.h>
#include <poll.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

int fight_init(void);
void fight_start(int bench);
void fight_step(void);
void fight_render(uint32_t *);
void fight_key(int key,int down);
void fight_pause(int paused);
int fight_mode(void);
int fight_winner(void);

enum { W=532,H=240,GW=384,GH=216,GX=74,GY=12,S=3,OFFSET=2,MAX_SAMPLES=1280 };
enum { LEFT,RIGHT,UP,DOWN,PUNCH,KICK,SPECIAL };
enum { TITLE,PLAY,PAUSED,RESULT };
enum { NOTHING,PAD,ATTACK,ARENA,MENU };
static const uint32_t ink=0xff151a27,panel=0xff252a38,edge=0xff596172,
    paper=0xfff6ebd1,amber=0xfff5bc59,red=0xfff2806c,mint=0xff88c3b5;
static uint32_t picture[GW*GH],canvas[W*H],last[W*H],shell[W*H],*fb;
static int screen_fd,event_fd,stride,full=1,ui=TITLE,focused=1,done,benchmark,keys,contact,origin_x,origin_y,gesture;
static int touchdown_count,button_count,menu_count,pending_release;
static uint32_t panel_period=16667,last_seq;
static uint64_t frame_mark,window_start,work_accum,work_peak,present_accum,present_peak,seq_skips;
static unsigned gaps[MAX_SAMPLES],ngaps,over25,over34,win_frames,late_starts;
static uint64_t now_us(void) {
    struct timespec n; clock_gettime(CLOCK_MONOTONIC,&n);
    return (uint64_t)n.tv_sec*1000000+n.tv_nsec/1000;
}
static void command(const char *s) {
    int fd=open("/dev/violet/sys",O_RDWR);
    if(fd>=0){(void)write(fd,s,strlen(s));close(fd);}
}
static void note(const char *msg) {
    char s[512];snprintf(s,sizeof s,"log %s\n",msg);command(s);
    // The durable diagnostic log and redirected standard output use the same data.
    puts(msg);fflush(stdout);
}
static void rect(int x,int y,int w,int h,uint32_t color){
    if(x<0){w+=x;x=0;} if(y<0){h+=y;y=0;}
    if(x+w>W)w=W-x;if(y+h>H)h=H-y;
    if(w<=0||h<=0)return;
    for(int j=0;j<h;j++){uint32_t *row=canvas+(y+j)*W+x;for(int i=0;i<w;i++)row[i]=color;}
}
static const char letters[]="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-";
static const uint8_t font[][7]={
 {14,17,17,31,17,17,17},{30,17,17,30,17,17,30},{15,16,16,16,16,16,15},{30,17,17,17,17,17,30},
 {31,16,16,30,16,16,31},{31,16,16,30,16,16,16},{15,16,16,19,17,17,15},{17,17,17,31,17,17,17},
 {31,4,4,4,4,4,31},{7,2,2,2,2,18,12},{17,18,20,24,20,18,17},{16,16,16,16,16,16,31},
 {17,27,21,21,17,17,17},{17,25,25,21,19,19,17},{14,17,17,17,17,17,14},{30,17,17,30,16,16,16},
 {14,17,17,17,21,18,13},{30,17,17,30,20,18,17},{15,16,16,14,1,1,30},{31,4,4,4,4,4,4},
 {17,17,17,17,17,17,14},{17,17,17,17,17,10,4},{17,17,17,21,21,27,17},{17,17,10,4,10,17,17},
 {17,17,10,4,4,4,4},{31,1,2,4,8,16,31},{14,17,19,21,25,17,14},{4,12,4,4,4,4,14},
 {14,17,1,2,4,8,31},{30,1,1,14,1,1,30},{2,6,10,18,31,2,2},{31,16,16,30,1,1,30},
 {14,16,16,30,17,17,14},{31,1,2,4,8,8,8},{14,17,17,14,17,17,14},{14,17,17,15,1,1,14},
 {0,4,4,0,4,4,0},{0,0,0,31,0,0,0}};
static void label(const char *s,int cx,int y,int size,uint32_t color){
    int x=cx-((int)strlen(s)*6-1)*size/2;
    for(;*s;s++,x+=6*size){
        const char *g=strchr(letters,*s);if(!g)continue;
        for(int h=0;h<7;h++)for(int w=0;w<5;w++)if(font[g-letters][h]&(16>>w))rect(x+w*size,y+h*size,size,size,color);
    }
}
static void keycap(int cx,int cy,int w,int h,const char*s,uint32_t accent,int active){
    rect(cx-w/2,cy-h/2,w,h,edge);rect(cx-w/2+1,cy-h/2+1,w-2,h-2,active?accent:panel);
    rect(cx-w/2+2,cy-h/2+1,w-4,1,accent);label(s,cx,cy-3,1,active?ink:paper);
}
static void arrow(int cx,int cy,int dir,int active){
    uint32_t color=active?ink:paper;
    rect(cx-9,cy-9,19,19,active?mint:panel);
    for(int v=0;v<6;v++){int wide=v*2+1;
        if(dir==LEFT)rect(cx-4+v,cy-v,1,wide,color);
        if(dir==RIGHT)rect(cx+4-v,cy-v,1,wide,color);
        if(dir==UP)rect(cx-v,cy-4+v,wide,1,color);
        if(dir==DOWN)rect(cx-v,cy+4-v,wide,1,color);}
}
static void bezel(void){
    rect(0,0,W,H,ink);
    for(int i=0;i<6;i++){rect(7+4*i,11,2,7,edge);rect(W-9-4*i,H-18,2,7,edge);}
    rect(GX-2,GY-2,GW+4,GH+4,edge);
    rect(GX-1,GY-1,GW+2,GH+2,0xff080e16);
    label("MOVE",37,197,1,mint);label("HOLD AWAY",37,210,1,paper);label("TO GUARD",37,220,1,paper);
    label("TAP ARENA: PUNCH   SWIPE SIDE: KICK   UP: JUMP   DOWN: SURGE",266,232,1,paper);
    keycap(495,28,56,22,"PAUSE",edge,0);
    // Artwork and buttons occupy separate areas of the screen.
    keycap(495,80,56,34,"PUNCH",amber,0);keycap(495,125,56,34,"KICK",red,0);keycap(495,170,56,34,"SURGE",mint,0);
    arrow(12,151,LEFT,0);arrow(62,151,RIGHT,0);arrow(37,125,UP,0);arrow(37,177,DOWN,0);
    rect(30,144,15,15,edge);rect(31,145,13,13,panel);
    memcpy(shell,canvas,sizeof canvas);
}
static void overlay(void){
    int h=ui==TITLE?129:147;
    rect(151,62,230,h,0xff0d1420);rect(153,64,226,h-4,edge);rect(154,65,224,h-6,ink);
    rect(155,65,222,2,amber);
    const char *title=ui==TITLE?"BREAKWATER":ui==PAUSED?"PAUSED":
        fight_winner()==0?"VELA WINS":fight_winner()==1?"BRASS WINS":"DRAW";
    label(title,266,76,3,amber);
    label(ui==TITLE?"BREAKER PIER  -  ARCADE":ui==PAUSED?"BREAKER PIER":"FIRST TO TWO",266,108,1,paper);
    keycap(266,143,153,23,ui==TITLE?"START FIGHT":ui==PAUSED?"RESUME":"REMATCH",amber,1);
    keycap(266,170,153,21,ui==PAUSED?"RESTART FIGHT":"BENCHMARK",edge,0);
    if(ui!=TITLE)keycap(266,198,153,19,"HOME",edge,0);
}
static void compose(void){
    memcpy(canvas,shell,sizeof canvas);
    fight_render(picture);
    for(int y=0;y<GH;y++)memcpy(canvas+(y+GY)*W+GX,picture+y*GW,GW*4);
    if(keys){if(keys&1)arrow(12,151,LEFT,1);if(keys&2)arrow(62,151,RIGHT,1);
        if(keys&4)arrow(37,125,UP,1);if(keys&8)arrow(37,177,DOWN,1);
        if(keys&16)keycap(495,80,56,34,"PUNCH",amber,1);
        if(keys&32)keycap(495,125,56,34,"KICK",red,1);
        if(keys&64)keycap(495,170,56,34,"SURGE",mint,1);}
    if(ui!=PLAY)overlay();
}
static void present(void){
    int xmin=W,xmax=-1,ymin=H,ymax=-1;
    // Scan for changed groups of eight pixels, then touch only the changed
    // pixels in each group. Each embedded framebuffer pixel is a 3x3 block.
    for(int y=0;y<H;y++){
        uint32_t *src=canvas+y*W,*prev=last+y*W;
        for(int x=0;x<W;){
            int n=W-x<8?W-x:8;
            if(full||memcmp(src+x,prev+x,n*4)){
                for(int i=x;i<x+n;i++){
                    if(!full && src[i]==prev[i])continue;
                    uint32_t col=prev[i]=src[i];int px=720-S*(y+1),py=OFFSET+S*i;
                    uint32_t *d=fb+py*stride+px;
                    for(int k=0;k<S;k++,d+=stride){d[0]=col;d[1]=col;d[2]=col;}
                    if(i<xmin)xmin=i;if(i>xmax)xmax=i;if(y<ymin)ymin=y;if(y>ymax)ymax=y;
                }
            }
            x+=n;
        }
    }
    if(xmax<0)return;
    uint32_t r[6]={(uint32_t)(720-S*(ymax+1)),(uint32_t)(OFFSET+S*xmin),
        (uint32_t)(S*(ymax-ymin+1)),(uint32_t)(S*(xmax-xmin+1)),0,0};
    if(write(screen_fd,r,sizeof r)!=(ssize_t)sizeof r){if(errno!=EINTR)done=1;}
    full=0;
}
static void setkeys(int wanted){
    int delta=keys^wanted;
    for(int i=0;i<7;i++)if(delta&(1<<i))fight_key(i,!!(wanted&(1<<i)));
    if(delta&112&wanted)button_count++;
    keys=wanted;
}
static void clear_input(void){setkeys(0);contact=NOTHING;gesture=0;pending_release=0;}
static void reset_stats(void){
    frame_mark=window_start=now_us();work_accum=work_peak=present_accum=present_peak=seq_skips=0;
    ngaps=win_frames=over25=over34=late_starts=0;last_seq=0;
}
static void start(int bench){
    clear_input();benchmark=bench;fight_start(bench);ui=PLAY;menu_count++;
    note(bench?"BW start BENCH":"BW start PLAY");reset_stats();
}
static void pause_play(void){clear_input();fight_pause(1);ui=PAUSED;note("BW pause");}
static void resume_play(void){clear_input();fight_pause(0);ui=PLAY;note("BW resume");reset_stats();}
static void menu_action(int x,int y){
    if(x<181||x>351)return;
    if(y>=129&&y<=155){if(ui==PAUSED)resume_play();else start(0);}
    else if(y>=156&&y<=183){if(ui==PAUSED)start(0);else start(1);}
    else if(ui!=TITLE&&y>=185&&y<=211){command("home\n");done=1;}
}
static int pad_mask(int x,int y){
    int dx=x-37,dy=y-151,mask=0;
    if(dx< -9)mask|=1<<LEFT;if(dx>9)mask|=1<<RIGHT;
    if(dy< -10)mask|=1<<UP;if(dy>10)mask|=1<<DOWN;
    return mask;
}
static int atk_mask(int y){return y<103?(1<<PUNCH):y<148?(1<<KICK):(1<<SPECIAL);}
static void touch(int kind,int x,int y){
    if(kind==1){
        touchdown_count++;origin_x=x;origin_y=y;gesture=0;
        if(ui!=PLAY){contact=MENU;menu_action(x,y);return;}
        if(x>457&&y<47){pause_play();return;}
        if(x<GX&&y>80){contact=PAD;setkeys(pad_mask(x,y));return;}
        if(x>=GX+GW&&y>=49&&y<=197){contact=ATTACK;setkeys(atk_mask(y));return;}
        if(x>=GX&&x<GX+GW){contact=ARENA;return;}
        contact=NOTHING;return;
    }
    if(ui!=PLAY)return;
    if(kind==2&&contact==PAD){setkeys(pad_mask(x,y));}
    else if(kind==2&&contact==ATTACK&&y>=49&&y<=197){setkeys(atk_mask(y));}
    else if(kind==2&&contact==ARENA&&!gesture){
        int dx=x-origin_x,dy=y-origin_y;
        if(abs(dx)>=10||abs(dy)>=10){
            int direction=dx< -5?(1<<LEFT):dx>5?(1<<RIGHT):0;
            const int m=abs(dx)>abs(dy)?direction|(1<<KICK):dy<0?direction|(1<<UP):1<<SPECIAL;
            setkeys(m);gesture=1;
        }
    }else if(kind==3){
        if(contact==ARENA&&!gesture){setkeys(1<<PUNCH);pending_release=1;}
        else if(keys)pending_release=1; // Preserve a tap released before its first game step.
        contact=NOTHING;
    }
}
struct event {uint64_t time;uint16_t kind,code;int32_t x,y,value;};
static void events(int timeout){
    struct pollfd pf={event_fd,POLLIN,0};
    for(int count=0;count<32&&poll(&pf,1,count?0:timeout)>0;count++){
        struct event e;
        if(!(pf.revents&POLLIN)||read(event_fd,&e,sizeof e)!=(ssize_t)sizeof e)break;
        if(e.kind==7){
            if(e.value==1){focused=1;full=1;reset_stats();}
            if(e.value==2){focused=0;if(ui==PLAY)pause_play();else clear_input();}
            if(e.value==3)done=1;
        }else if(focused && e.kind>=1&&e.kind<=3){
            int x=(e.y-OFFSET)/S,y=(719-e.x)/S;
            if(e.kind==1 && pending_release){setkeys(0);pending_release=0;}
            touch(e.kind,x,y);
        }
    }
}
static int compare(const void*a,const void*b){unsigned x=*(const unsigned*)a,y=*(const unsigned*)b;return(x>y)-(x<y);}
static unsigned percentile(unsigned p){return ngaps?gaps[((ngaps-1)*p+50)/100]:0;}
static void record(uint64_t tick,uint64_t work,uint64_t display,uint32_t seq){
    if(!frame_mark){window_start=tick;frame_mark=tick;}
    else{
        uint64_t dt=tick-frame_mark;frame_mark=tick;if(ngaps<MAX_SAMPLES)gaps[ngaps++]=(unsigned)dt;
        over25+=dt>25000;over34+=dt>34000;
        if(seq&&last_seq&&seq-last_seq>1)seq_skips+=seq-last_seq-1;
    }
    last_seq=seq;win_frames++;work_accum+=work;present_accum+=display;
    if(work>work_peak)work_peak=work;if(display>present_peak)present_peak=display;
    late_starts+=work+display>panel_period;
    if(tick-window_start<15000000)return;
    qsort(gaps,ngaps,sizeof(*gaps),compare);
    char s[440];
    snprintf(s,sizeof s,"BW %s elapsed_ms=%llu n=%u gap_us p50=%u p95=%u p99=%u max=%u gt25=%u gt34=%u seqskip=%llu cost_over=%u cpu_us=%llu/%llu display_us=%llu/%llu touch=%d hitsent=%d menu=%d",
        benchmark?"BENCH":"PLAY",(unsigned long long)((tick-window_start)/1000),ngaps,percentile(50),percentile(95),percentile(99),percentile(100),over25,over34,
        (unsigned long long)seq_skips,late_starts,(unsigned long long)(work_accum/win_frames),(unsigned long long)work_peak,
        (unsigned long long)(present_accum/win_frames),(unsigned long long)present_peak,touchdown_count,button_count,menu_count);
    note(s);
    window_start=tick;ngaps=over25=over34=late_starts=0;win_frames=0;work_accum=work_peak=present_accum=present_peak=seq_skips=0;
}
int main(void){
    uint32_t info[6]={0};screen_fd=open("/dev/violet/screen",O_RDWR);event_fd=open("/dev/violet/events",O_RDONLY);
    if(screen_fd<0||event_fd<0||ioctl(screen_fd,0x5601,info)||info[0]!=720||info[1]!=1600||info[2]<2880||info[3]!=1)return 2;
    stride=info[2]/4;fb=mmap(NULL,info[5],PROT_READ|PROT_WRITE,MAP_SHARED,screen_fd,0);
    if(fb==MAP_FAILED)return 3;
    note("BW loading");if(!fight_init())return 4;
    bezel();compose();present();note("BW ready");
    uint64_t step_clock=0;int previous_ui=ui;
    while(!done){
        if(!focused||ui!=PLAY){
            if(previous_ui!=ui||full){compose();present();previous_ui=ui;}
            events(-1);step_clock=0;continue;
        }
        struct {uint32_t seq,period;uint64_t timestamp;} vs={0};
        if(ioctl(screen_fd,0x5604,&vs)<0){
            // Older runtimes without a vsync interface still run at 60 Hz.
            uint64_t n=now_us();if(step_clock>n){uint64_t wait=step_clock-n;struct timespec delay={0,(long)wait*1000};nanosleep(&delay,NULL);}
        }
        if(vs.period>12000&&vs.period<22000)panel_period=vs.period;
        uint64_t tick=now_us();events(0);
        if(ui!=PLAY||!focused||done){previous_ui=PLAY;continue;}
        if(!step_clock||tick>step_clock+100000)step_clock=tick;
        unsigned steps=0;
        while(tick+2000>=step_clock&&steps<5){
            fight_step();if(pending_release){setkeys(0);pending_release=0;}step_clock+=16667;steps++;
        }
        if(fight_mode()==2){
            if(benchmark){fight_start(1);}
            else{ui=RESULT;clear_input();}
        }
        compose();uint64_t drawn=now_us();present();uint64_t displayed=now_us();
        if(ui==PLAY)record(tick,drawn-tick,displayed-drawn,vs.seq);
        previous_ui=ui;
    }
    clear_input();return 0;
}
