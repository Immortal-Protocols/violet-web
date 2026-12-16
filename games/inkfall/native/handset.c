/* Inkfall for VioletOS. The 72px trusted region is reserved in portrait.
   The rest is rotated clockwise for a 1528×720 playfield. */
#include <errno.h>
#include <fcntl.h>
#include <math.h>
#include <poll.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ioctl.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>
#include "ink-raster.h"

extern int ink_init(void), ink_mode(void), ink_score(void), ink_focus_meter(void), ink_errors;
extern int ink_step(double);
extern void ink_contact(int,int,double,double),ink_focus(int),ink_drop_cache(void);
extern uint32_t *ink_render(void);

enum {PANEL=720,LAND=1600,SAFE=72,IW=INK_NATIVE_W,IH=INK_NATIVE_H};
_Static_assert(IW*2==LAND-SAFE && IH*2==PANEL, "Landscape size must match panel");
enum {TITLE=0,PLAY=1,PAUSE=2,BOOK=3,OVER=4,REPLAY=5};
enum {DOWN=1,MOVE=2,UP=3,LIFECYCLE=7,MT_DOWN=10,MT_MOVE=11,MT_UP=12};
struct Event {uint64_t time;uint16_t kind,code;int32_t x,y,value;};
static int screen=-1,events=-1,stride=PANEL,focused=1,quit=0,repaint=1,multitouch=0,changed=1;
static uint32_t *pixels,old[IH*IW];
static uint64_t micros(void){
    struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);
    return (uint64_t)t.tv_sec*1000000+t.tv_nsec/1000;
}
static void present(const uint32_t *frame){
    if(!frame){quit=1;return;}
    int loX=IW,loY=IH,hiX=-1,hiY=-1;
    for(int y=0;y<IH;y++){
        const uint32_t *src=frame+y*IW;
        uint32_t *prev=old+y*IW;
        int dstx=PANEL-2-y*2;
        for(int i=0;i<IW;i+=8){
            int count=i+8<=IW?8:IW-i;
            if(!repaint && !memcmp(src+i,prev+i,4*count))continue;
            for(int x=i;x<i+count;x++){
                uint32_t c=src[x];
                if(!repaint && prev[x]==c)continue;
                prev[x]=c;
                uint32_t *row=pixels+(SAFE+2*x)*stride+dstx;
                row[0]=row[1]=row[stride]=row[stride+1]=c;
                if(x<loX)loX=x;
                if(x>hiX)hiX=x;
                if(y<loY)loY=y;
                if(y>hiY)hiY=y;
            }
        }
    }
    repaint=0;
    if(hiX<loX)return;
#ifndef INK_HOST
    uint32_t rect[6]={PANEL-2-hiY*2,SAFE+loX*2,(hiY-loY+1)*2,(hiX-loX+1)*2,0,0};
    ssize_t n;
    do{n=write(screen,rect,sizeof rect);}while(n<0 && errno==EINTR);
    if(n!=sizeof rect)quit=1;
#endif
}
static void dispatch(struct Event e){
    if(e.kind==LIFECYCLE){
        switch(e.value){
            case 1: focused=1;ink_focus(1);repaint=changed=1;break;
            case 2: focused=0;ink_focus(0);break;
            case 3: quit=1;break;
            case 4: ink_drop_cache();break;
        }
        return;
    }
    if(!focused)return;
    int kind=e.kind,slot=e.code;
    if(kind>=MT_DOWN && kind<=MT_UP){
        kind=kind-MT_DOWN+DOWN;
    }else if(kind>=DOWN && kind<=UP && !multitouch){
        slot=(e.code>=0x100&&e.code<0x10a)?e.code-0x100:10;
    }else return;
    if(kind==DOWN && e.y<SAFE)return;
    double x=(e.y-SAFE+.5)*800.0/PANEL,y=(PANEL-.5-e.x)*800.0/PANEL;
    ink_contact(kind,slot,x,y);
    changed=1;
}
#ifndef INK_HOST
static int enable_touch(void){
    int fd=open("/dev/violet/sys",O_RDWR);
    if(fd>=0){
        const char cmd[]="multitouch 1\n";char reply[64]={0};
        ssize_t n=write(fd,cmd,sizeof(cmd)-1);
        if(n>0)n=read(fd,reply,sizeof(reply)-1);
        close(fd);
        if(n>=2&&reply[0]=='o'&&reply[1]=='k')return 1;
    }
    // Earlier runtimes may tag slots directly on the primary event stream.
    unsigned enabled=1;ioctl(events,0x5618,&enabled);return 0;
}
static void receive_events(int wait){
    struct pollfd p={events,POLLIN,0};
    // Physical touches arrive as both primary and slot events. Simulator
    // taps can arrive only on the primary stream, even after opting in.
    struct Event pending[64];
    static unsigned slots;
    int count=0,got_slots=slots!=0;
    for(int i=0;i<64;i++){
        int n=poll(&p,1,i?0:wait);
        if(n<=0)break;
        struct Event event;
        if(!(p.revents&POLLIN)||read(events,&event,sizeof event)!=sizeof event){quit=1;break;}
        if(event.kind==LIFECYCLE) {
            slots=0;
            count=0;
        }
        if(event.kind>=MT_DOWN && event.kind<=MT_UP) {
            got_slots=1;
            if(event.code<32){
                if(event.kind==MT_UP)slots&=~(1u<<event.code);
                else slots|=1u<<event.code;
            }
        }
        if(multitouch && event.kind>=DOWN && event.kind<=UP){
            pending[count++]=event;
        }else dispatch(event);
    }
    if(count && !got_slots){
        multitouch=0;
        for(int i=0;i<count;i++)dispatch(pending[i]);
        multitouch=1;
    }
}
int main(void){
    screen=open("/dev/violet/screen",O_RDWR);
    events=open("/dev/violet/events",O_RDONLY);
    uint32_t info[6]={0};
    if(screen<0 || events<0 || ioctl(screen,0x5601,info) || info[0]!=PANEL || info[1]!=LAND ||
       info[2]<4*PANEL || info[3]!=1 || info[5]<(size_t)info[2]*LAND)return 2;
    stride=info[2]/4;
    pixels=mmap(NULL,info[5],PROT_READ|PROT_WRITE,MAP_SHARED,screen,0);
    if(pixels==MAP_FAILED)return 3;
    multitouch=enable_touch();
    if(!ink_init())return 4;
    present(ink_render());
    uint64_t last=micros(),last_paint=last;
    while(!quit && !ink_errors){
        if(!focused){receive_events(-1);last=micros();continue;}
        struct {uint32_t seq,period;uint64_t time;} tick={0};
        if(ioctl(screen,0x5604,&tick)<0){
            uint64_t t=micros();
            if(last+16667>t){
                struct timespec nap={0,(long)(last+16667-t)*1000};
                nanosleep(&nap,NULL);
            }
        }
        receive_events(0);
        if(!focused||quit)continue;
        uint64_t t=micros();
        double dt=fmin(.10,(t-last)*1e-6);
        last=t;
        int mode=ink_mode();
        int film_changed=ink_step(dt);
        if(mode!=ink_mode()||changed||mode==PLAY||film_changed||(mode==TITLE&&t-last_paint>=115000)){
            present(ink_render());last_paint=t;changed=0;
        }
    }
    return ink_errors?5:0;
}
#else
#include "host.h"
#endif
