// The landscape control deck and display adapter for the VioletOS open-app ABI.
#include <errno.h>
#include <fcntl.h>
#include <poll.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

extern int ww_init(void), ww_phase(void), ww_screen_state(void);
extern void ww_step(void), ww_key(int key,int pressed), ww_render(uint32_t *pixels), ww_tap(int x,int y);

enum {PANEL=720,LAND=1600,IW=384,IH=224};
enum {LEFT,RIGHT,UP,DOWN,LP,MP,HP,LK,MK,HK,COIN,START,MENU};

static uint32_t *pixels,frame[IW*IH],previous[IW*IH];
static int screen=-1,events_fd=-1,stride,focused=1,quit_app,paused,repaint=1,shell_dirty=1;
static int xmin=PANEL,xmax=-1,ymin=LAND,ymax=-1;
static unsigned joy,presses;
#ifdef INK_CIRCUIT
static const uint32_t ink=0xff191919,paper=0xfff2f2f2,gold=0xfff2f2f2;
static const char edition[]="ink";
#else
static const uint32_t ink=0xff151925,panel=0xff252b3b,edge=0xff565f71,paper=0xfff8efd3,gold=0xfff8c058;
static const char edition[]="classic";
#endif
static const char *state_name(int state){
    static const char *const names[]={"attract","select","versus","intro","fight","roundover","victory","bonus","continue","gameover","ending","paused"};
    return state>=0&&state<(int)(sizeof names/sizeof *names)?names[state]:"other";
}
static uint64_t now_us(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return (uint64_t)t.tv_sec*1000000+t.tv_nsec/1000;}
static void sysline(const char *s){int fd=open("/dev/violet/sys",O_RDWR);if(fd>=0){(void)write(fd,s,strlen(s));close(fd);}}
static void logline(const char *s){char line[512];snprintf(line,sizeof line,"log WW %s\n",s);sysline(line);fprintf(stderr,"WW %s\n",s);}
static void dirty(int x0,int y0,int x1,int y1){
    if(x0<xmin)xmin=x0;if(y0<ymin)ymin=y0;if(x1>xmax)xmax=x1;if(y1>ymax)ymax=y1;
}
static void present(void){
    if(xmax<xmin||ymax<ymin)return;
    uint32_t r[6]={(uint32_t)xmin,(uint32_t)ymin,(uint32_t)(xmax-xmin+1),(uint32_t)(ymax-ymin+1),0,0};
    ssize_t wrote;do{wrote=write(screen,r,sizeof r);}while(wrote<0&&errno==EINTR);
    if(wrote!=(ssize_t)sizeof r)quit_app=1;
    xmin=PANEL;xmax=-1;ymin=LAND;ymax=-1;
}
// UI coordinates are 3x pixel units. Game video uses full source resolution.
static void rect(int x,int y,int w,int h,uint32_t color){
    int y0=2+x*3,y1=y0+w*3,x1=PANEL-y*3,x0=x1-h*3;
    if(x0<0)x0=0;if(y0<0)y0=0;if(x1>PANEL)x1=PANEL;if(y1>LAND)y1=LAND;
    if(x0>=x1||y0>=y1)return;
    for(int yy=y0;yy<y1;yy++){uint32_t *p=pixels+yy*stride+x0;for(int i=x0;i<x1;i++)*p++=color;}
    dirty(x0,y0,x1-1,y1-1);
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
enum { SAFE_LEFT=72, STICK_X=78,STICK_Y=185,STICK_R=43,
       PUNCH_X=439,PUNCH_Y=184,KICK_X=493,KICK_Y=168,ATTACK_R=26,PAUSE_X=506,PAUSE_Y=22 };
static unsigned overlay[IW*IH], points[IW*IH];
static int nx[IW+1],ny[IH+1],source_x[LAND],source_y[PANEL],unit_x[IW],unit_y[IH];
static int point_count,phase_shown=-1,knob_x,knob_y,multitouch;
enum { NONE,STICK,ATTACK,START_PAD };
struct contact { int role,dx,dy; unsigned keys; };
static struct contact slots[11];
static unsigned pulse,carry;
static int carry_ticks, punch_flash, kick_flash;
static unsigned bit(int k){return 1u<<k;}
static int clampi(int v,int a,int b){return v<a?a:v>b?b:v;}
static void init_geometry(void){
    // Modest edge expansion preserves the centre of the wide playfield.
    // The 72 physical rows at the left belong to VioletOS.
    for(int x=0;x<=IW;x++){
        int offset=x-IW/2,d=abs(offset);
        int side=d>76?d-76:0;
        int centre=(LAND+SAFE_LEFT)/2;
        int dist=(d*7+1)/2+((LAND-SAFE_LEFT)/2-IW*7/4)*side*side/(116*116);
        nx[x]=centre+(offset<0?-dist:dist);
        if(x)for(int px=nx[x-1];px<nx[x];px++)source_x[px]=x-1;
    }
    for(int i=0;i<IW;i++)unit_x[i]=(nx[i]+nx[i+1])/6;
    for(int y=0;y<=IH;y++){
        ny[y]=(y*PANEL+IH/2)/IH;
        if(y)for(int py=ny[y-1];py<ny[y];py++)source_y[py]=y-1;
    }
    for(int i=0;i<IH;i++)unit_y[i]=(ny[i]+ny[i+1])/6;
}
static void oval(int cx,int cy,int radius,unsigned color){
    int x0=source_x[clampi(3*(cx-radius)-6,SAFE_LEFT,LAND-1)], x1=source_x[clampi(3*(cx+radius)+6,SAFE_LEFT,LAND-1)];
    int y0=source_y[clampi(3*(cy-radius)-5,0,PANEL-1)], y1=source_y[clampi(3*(cy+radius)+5,0,PANEL-1)];
    for(int y=y0;y<=y1;y++){int dy=unit_y[y]-cy,rr=radius*radius-dy*dy;
        for(int x=x0;x<=x1;x++){int dx=unit_x[x]-cx;if(dx*dx<=rr)overlay[y*IW+x]=color;}
    }
}
static void box(int x,int y,int w,int h,unsigned color){
    int x0=source_x[clampi(x*3,SAFE_LEFT,LAND-1)],x1=source_x[clampi((x+w)*3-1,SAFE_LEFT,LAND-1)];
    int y0=source_y[clampi(y*3,0,PANEL-1)],y1=source_y[clampi((y+h)*3-1,0,PANEL-1)];
    for(int row=y0;row<=y1;row++)for(int col=x0;col<=x1;col++)overlay[row*IW+col]=color;
}
static void text_overlay(const char*s,int cx,int cy,unsigned color){
    // Source-pixel glyphs remain legible at the widest side of the panel.
    int start=source_x[clampi(cx*3,SAFE_LEFT,LAND-1)]-((int)strlen(s)*6-1)/2;
    int top=source_y[clampi(cy*3,0,PANEL-1)]-3;
    for(;*s;s++,start+=6){
        const char *g=strchr(letters,*s);if(!g)continue;
        for(int y=0;y<7;y++)for(int x=0;x<5;x++)
            if(font[g-letters][y]&(16>>x))overlay[(top+y)*IW+start+x]=color;
    }
}
static void action_disc(int x,int y,const char *name,int key,unsigned rim){
    bool on=(joy&bit(key))!=0||(key==MP?punch_flash:kick_flash)>0;
#ifdef INK_CIRCUIT
    // Pale outer stroke against dark scenery, black pen stroke against paper.
    (void)rim;
    oval(x,y,ATTACK_R,0xf2f5f5f5);
    oval(x,y,ATTACK_R-1,0xf4181818);
    oval(x,y-1,ATTACK_R-3,on?0xe71a1a1a:0xc6f4f4f4);
    text_overlay(name,x,y,on?0xfff7f7f7:0xff171717);
#else
    oval(x,y,ATTACK_R,on?0xeeffefcc:rim);
    oval(x,y,ATTACK_R-2,on?0xbd783c2e:0x94101722);
    text_overlay(name,x,y,on?0xfffff5db:0xeafcf4dc);
#endif
}
static void build_overlay(int phase){
    memset(overlay,0,sizeof overlay);
#ifdef INK_CIRCUIT
    if(phase==2){
        oval(STICK_X,STICK_Y,STICK_R,0xe9f5f5f5);
        oval(STICK_X,STICK_Y,STICK_R-1,0xe81a1a1a);
        oval(STICK_X,STICK_Y-1,STICK_R-3,0x56f4f4f4);
        box(STICK_X-1,STICK_Y-STICK_R+5,2,6,0xc7232323);
        box(STICK_X-1,STICK_Y+STICK_R-11,2,6,0xc7232323);
        box(STICK_X-STICK_R+5,STICK_Y-1,6,2,0xc7232323);
        box(STICK_X+STICK_R-11,STICK_Y-1,6,2,0xc7232323);
        int kx=STICK_X+knob_x,ky=STICK_Y+knob_y;
        oval(kx,ky,16,0xecf6f6f6);
        oval(kx,ky,15,0xf11d1d1d);
        oval(kx,ky-1,13,(knob_x||knob_y)?0xbf747474:0xd6e5e5e5);
        action_disc(PUNCH_X,PUNCH_Y,"PUNCH",MP,0);action_disc(KICK_X,KICK_Y,"KICK",MK,0);
    }
    if(phase==0){
        box(235,190,63,19,0xf21d1d1d);box(236,191,61,16,0xeaf2f2f2);
        text_overlay("START",266,199,0xff161616);
    }
    oval(PAUSE_X,PAUSE_Y,12,0xe9f5f5f5);
    oval(PAUSE_X,PAUSE_Y,11,0xf2181818);
    oval(PAUSE_X,PAUSE_Y,9,0xe6f5f5f5);
    box(PAUSE_X-4,PAUSE_Y-4,2,9,0xff181818);box(PAUSE_X+2,PAUSE_Y-4,2,9,0xff181818);
#else
    if(phase==2){
        oval(STICK_X,STICK_Y,STICK_R,0xacf4ebce);oval(STICK_X,STICK_Y,STICK_R-2,0x60101824);
        box(STICK_X-1,STICK_Y-STICK_R+5,2,6,0x9fe3ebe3);box(STICK_X-1,STICK_Y+STICK_R-11,2,6,0x9fe3ebe3);
        box(STICK_X-STICK_R+5,STICK_Y-1,6,2,0x9fe3ebe3);box(STICK_X+STICK_R-11,STICK_Y-1,6,2,0x9fe3ebe3);
        oval(STICK_X+knob_x,STICK_Y+knob_y,16,0xd7f9edcf);
        oval(STICK_X+knob_x,STICK_Y+knob_y,14,(knob_x||knob_y)?0xc0385d61:0x973b454e);
        action_disc(PUNCH_X,PUNCH_Y,"PUNCH",MP,0xc6ffd083);
        action_disc(KICK_X,KICK_Y,"KICK",MK,0xcff29a85);
    }
    if(phase==0){
        box(235,190,63,19,0xa319202c);text_overlay("START",266,199,0xffffe7b4);
    }
    oval(PAUSE_X,PAUSE_Y,12,0x8c10141e);
    box(PAUSE_X-4,PAUSE_Y-4,2,9,0xdff9ebd8);box(PAUSE_X+2,PAUSE_Y-4,2,9,0xdff9ebd8);
#endif
    point_count=0;for(int i=0;i<IW*IH;i++)if(overlay[i])points[point_count++]=i;
    shell_dirty=0;phase_shown=phase;
}
static void composite(int phase){
    if(shell_dirty||phase!=phase_shown)build_overlay(phase);
    for(int j=0;j<point_count;j++){
        unsigned i=points[j],fg=overlay[i],bg=frame[i],a=(fg>>24)+1,b=256-a;
        frame[i]=0xff000000|((((bg&0xff00ffu)*b+(fg&0xff00ffu)*a)>>8)&0xff00ffu)|
                 ((((bg&0xff00u)*b+(fg&0xff00u)*a)>>8)&0xff00u);
    }
}
static void pause_card(void){
#ifdef INK_CIRCUIT
    rect(177,74,180,100,ink);rect(176,73,180,100,ink);rect(177,74,178,97,paper);
    rect(180,77,172,1,ink);rect(180,168,172,1,ink);
    label("PAUSED",266,86,2,ink);
    rect(196,110,140,25,ink);label("RESUME",266,119,1,paper);
    rect(196,145,140,21,ink);rect(197,146,138,19,paper);label("HOME",266,153,1,ink);
#else
    rect(176,73,180,100,edge);rect(177,74,178,98,panel);label("PAUSED",266,81,2,gold);
    rect(196,110,140,25,gold);label("RESUME",266,119,1,ink);
    rect(196,145,140,24,edge);label("HOME",266,153,1,paper);
#endif
}
static void refresh_chrome(void){repaint=1;shell_dirty=1;}
static int copy_frame(void){
    int minx=IW,miny=IH,maxx=-1,maxy=-1;
    for(int y=0;y<IH;y++){
        uint32_t *src=frame+y*IW,*old=previous+y*IW;
        int dstx=PANEL-ny[y+1],h=ny[y+1]-ny[y];
        for(int x=0;x<IW;x+=8){
            if(!repaint&&!memcmp(src+x,old+x,8*sizeof *src))continue;
            for(int k=x;k<x+8;k++){
                uint32_t color=src[k];if(!repaint&&old[k]==color)continue;old[k]=color;
                for(int sy=nx[k];sy<nx[k+1];sy++){
                    uint32_t *dest=pixels+sy*stride+dstx;dest[0]=color;dest[1]=color;dest[2]=color;
                    if(h==4)dest[3]=color;
                }
                if(k<minx)minx=k;if(k>maxx)maxx=k;if(y<miny)miny=y;if(y>maxy)maxy=y;
            }
        }
    }
    repaint=0;if(maxx<minx)return 0;
    dirty(PANEL-ny[maxy+1],nx[minx],PANEL-ny[miny]-1,nx[maxx+1]-1);return 1;
}
static void update_keys(void){
    unsigned keys=pulse|carry;
    for(int i=0;i<11;i++)keys|=slots[i].keys;
    unsigned changed=joy^keys;if(!changed)return;
    if(changed&keys&bit(MP))punch_flash=4;
    if(changed&keys&bit(MK))kick_flash=4;
    // Bridge fast stick sweeps between perpendicular cardinals through their diagonal.
    unsigned old_d=joy&15u,new_d=keys&15u;
    bool bridge=(old_d&&new_d)&&!(old_d&(old_d-1))&&!(new_d&(new_d-1))&&((old_d&3u)!=(new_d&3u))&&((old_d&12u)!=(new_d&12u));
    if(bridge){
        for(int i=0;i<=DOWN;i++)if((changed&bit(i))&&(keys&bit(i)))ww_key(i,1);
        for(int i=0;i<=DOWN;i++)if((changed&bit(i))&&!(keys&bit(i)))ww_key(i,0);
        for(int i=LP;i<=START;i++)if(changed&bit(i))ww_key(i,!!(keys&bit(i)));
    }else{
        for(int i=0;i<=START;i++)if(changed&bit(i))ww_key(i,!!(keys&bit(i)));
    }
    joy=keys;shell_dirty=1;
}
static void release_all(void){
    memset(slots,0,sizeof slots);pulse=carry=0;carry_ticks=knob_x=knob_y=punch_flash=kick_flash=0;update_keys();shell_dirty=1;
}
static void toggle_pause(void){
    release_all();if(!paused||ww_phase()==3){ww_key(MENU,1);ww_key(MENU,0);}
    paused=!paused;refresh_chrome();if(paused){pause_card();present();}logline(paused?"paused":"resumed");
}
static bool within(int x,int y,int cx,int cy,int r){int dx=x-cx,dy=y-cy;return dx*dx+dy*dy<=r*r;}
static unsigned button_at(int x,int y){
    if(within(x,y,PUNCH_X,PUNCH_Y,ATTACK_R+4))return bit(MP);
    if(within(x,y,KICK_X,KICK_Y,ATTACK_R+4))return bit(MK);
    return 0;
}
static void move_stick(struct contact *s,int x,int y){
    int dx=clampi(x-STICK_X,-160,160),dy=clampi(y-STICK_Y,-160,160);
    int ax=abs(dx),ay=abs(dy),maximum=ax>ay?ax:ay,minimum=ax<ay?ax:ay;
    int length=maximum+3*minimum/8;
    int xx=length>27?dx*27/length:dx,yy=length>27?dy*27/length:dy;
    if(xx!=knob_x||yy!=knob_y){knob_x=xx;knob_y=yy;shell_dirty=1;}
    s->dx=xx;s->dy=yy;s->keys=0;
    if(dx*dx+dy*dy<49)return;
    if(5*ax>=2*ay)s->keys|=bit(dx<0?LEFT:RIGHT);
    if(5*ay>=2*ax)s->keys|=bit(dy<0?UP:DOWN);
}
static void touch(int kind,unsigned code,int px,int py){
    bool tagged=code>=0x100&&code<0x10a;
    int index=tagged?(int)(code-0x100):10;
    int lx=clampi(py,0,LAND-1),ly=clampi(PANEL-1-px,0,PANEL-1),x=lx/3,y=ly/3;
    struct contact *s=&slots[index];
    if(kind==3){
        if(s->role==STICK){
            if(!tagged){carry=s->keys;carry_ticks=9;}
            knob_x=knob_y=0;shell_dirty=1;
        }else if(s->role==ATTACK||s->role==START_PAD)pulse|=s->keys;
        *s=(struct contact){0};update_keys();return;
    }
    if(kind==1){
        presses++;
        if(paused){
            if(x>=196&&x<=336){
                if(y>=106&&y<=138)toggle_pause();
                else if(y>=143&&y<=171){sysline("home\n");quit_app=1;}
            }
            return;
        }
        if(within(x,y,PAUSE_X,PAUSE_Y,16)){toggle_pause();return;}
        *s=(struct contact){0};
        int phase=ww_phase();
        if(phase==0){s->role=START_PAD;s->keys=bit(START);update_keys();return;}
        if(phase==1){ww_tap(source_x[lx],source_y[ly]);return;}
        if(within(x,y,STICK_X,STICK_Y,STICK_R+10)){
            carry=0;carry_ticks=0;s->role=STICK;move_stick(s,x,y);
        }else if(button_at(x,y)){s->role=ATTACK;s->keys=button_at(x,y);}
        else if(lx>=SAFE_LEFT){s->role=START_PAD;s->keys=bit(START);}
    }else if(kind==2&&!paused){
        unsigned atk=button_at(x,y);
        if(s->role==STICK&&atk&&!tagged){
            carry=s->keys;carry_ticks=9;knob_x=knob_y=0;shell_dirty=1;s->role=ATTACK;s->keys=atk;
        }else if(s->role==STICK)move_stick(s,x,y);
        else if(s->role==ATTACK&&!tagged&&within(x,y,STICK_X,STICK_Y,STICK_R+5)){
            carry=0;carry_ticks=0;s->role=STICK;move_stick(s,x,y);
        }else if(s->role==ATTACK)s->keys=atk;
    }
    update_keys();
}
static void after_step(void){
    if(punch_flash&&!--punch_flash)shell_dirty=1;
    if(kick_flash&&!--kick_flash)shell_dirty=1;
    if(pulse){pulse=0;update_keys();}
    if(carry_ticks&&!--carry_ticks){carry=0;update_keys();}
}
struct event {uint64_t time;uint16_t kind,code;int32_t x,y,value;};
static void events(int timeout){
    struct pollfd p={events_fd,POLLIN,0};
    for(int n=0;n<32&&poll(&p,1,n?0:timeout)>0;n++){
        struct event e;
        if(!(p.revents&POLLIN)||read(events_fd,&e,sizeof e)!=sizeof e)break;
        if(e.kind==7){
            if(e.value==1){logline("focused");focused=1;refresh_chrome();if(paused){pause_card();present();}}
            if(e.value==2){logline("background");focused=0;release_all();if(!paused&&ww_phase()==2)toggle_pause();}
            if(e.value==3)quit_app=1;
        }else if(focused&&e.kind>=1&&e.kind<=3)touch(e.kind,e.code,e.x,e.y);
    }
}
static struct {
    uint64_t from,last,cpu,display,late,frames,changes;
    unsigned gaps[1200],count,over25,over34,worst,seq;
} stats;
static int order(const void *a,const void *b){unsigned x=*(const unsigned*)a,y=*(const unsigned*)b;return (x>y)-(x<y);}
static void observe(uint64_t tick,uint64_t cpu,uint64_t display,unsigned seq,int changed,int state){
    if(!stats.from){stats.from=tick;stats.last=tick;}
    else{
        unsigned d=(unsigned)(tick-stats.last);
        if(stats.count<1200)stats.gaps[stats.count++]=d;
        if(d>25000)stats.over25++;
        if(d>34000)stats.over34++;
        if(d>stats.worst)stats.worst=d;
    }
    if(stats.seq&&seq>stats.seq+1)stats.late+=seq-stats.seq-1;
    stats.last=tick;stats.seq=seq;stats.cpu+=cpu;stats.display+=display;stats.frames++;stats.changes+=changed;
    if(tick-stats.from<10000000||!stats.count)return;
    qsort(stats.gaps,stats.count,sizeof stats.gaps[0],order);
    char line[480];
    snprintf(line,sizeof line,"live phase=%d ms=%llu frames=%llu changed=%llu gap_us p50=%u p95=%u p99=%u max=%u gt25=%u gt34=%u seqskip=%llu cpu_us=%llu output_us=%llu touch=%u edition=%s state=%s end_us=%llu",ww_phase(),
        (unsigned long long)((tick-stats.from)/1000),(unsigned long long)stats.frames,(unsigned long long)stats.changes,
        stats.gaps[(stats.count-1)/2],stats.gaps[(stats.count-1)*95/100],stats.gaps[(stats.count-1)*99/100],stats.worst,stats.over25,stats.over34,
        (unsigned long long)stats.late,(unsigned long long)(stats.cpu/stats.frames),(unsigned long long)(stats.display/stats.frames),presses,edition,state_name(state),(unsigned long long)tick);
    logline(line);memset(&stats,0,sizeof stats);
}
int main(void){
    uint32_t info[6]={0};
    screen=open("/dev/violet/screen",O_RDWR);events_fd=open("/dev/violet/events",O_RDONLY);
    if(screen<0||events_fd<0||ioctl(screen,0x5601,info)||info[0]!=PANEL||info[1]!=LAND||info[2]<PANEL*4||info[3]!=1)return 2;
    stride=info[2]/4;pixels=mmap(NULL,info[5],PROT_READ|PROT_WRITE,MAP_SHARED,screen,0);
    if(pixels==MAP_FAILED)return 3;
    unsigned enable_contacts=1;multitouch=ioctl(events_fd,0x5618,&enable_contacts)==0;
    logline(multitouch?"touch=multi":"touch=scalar carry=9");init_geometry();
    rect(-1,0,535,240,ink);refresh_chrome();label("LOADING",266,116,2,gold);present();
    if(!ww_init()){logline("initialization failed");return 4;}
    refresh_chrome();logline("ready");
    double next=0;
    const double step_us=1000000.0/59.629403;
    int last_state=-1,last_phase=-1;
    while(!quit_app){
        if(!focused||paused){events(-1);next=0;memset(&stats,0,sizeof stats);continue;}
        struct {uint32_t seq,period;uint64_t timestamp;} vs={0};
        if(ioctl(screen,0x5604,&vs)<0&&next){
            uint64_t now=now_us();
            if(next>now){struct timespec ts={0,(long)(next-now)*1000};nanosleep(&ts,NULL);}
        }
        uint64_t tick=now_us();events(0);
        if(!focused||paused||quit_app)continue;
        if(!next||tick>next+100000)next=tick;
        int steps=0;
        while(steps<4&&tick+500>=next){
            ww_step();next+=step_us;steps++;
            after_step();
        }
        if(!steps&&!repaint&&!shell_dirty)continue;
        ww_render(frame);int phase=ww_phase();composite(phase);int changed=copy_frame();
        int state=ww_screen_state();
        if(last_phase!=phase||last_state!=state){
            char line[110];snprintf(line,sizeof line,"phase=%d edition=%s state=%s",phase,edition,state_name(state));
            logline(line);last_phase=phase;last_state=state;memset(&stats,0,sizeof stats);
        }
        uint64_t painted=now_us();present();
        observe(tick,painted-tick,now_us()-painted,vs.seq,changed,state);
    }
    return 0;
}
