// VioletOS open app. The compositor owns the first 72 scan lines.
#include "game.h"
#include <stdint.h>
#include <stdio.h>
#include <fcntl.h>
#include <poll.h>
#include <sys/mman.h>
#include <sys/ioctl.h>
#include <time.h>
#include <unistd.h>
#include <string.h>
static long long ms(void){
    struct timespec ts;clock_gettime(CLOCK_MONOTONIC,&ts);
    return (long long)ts.tv_sec*1000+ts.tv_nsec/1000000;
}
static void present(uint32_t *dst,int screen){
    draw();
    for(int y=0;y<l.h;y++){
        uint32_t *a=dst+(72+y*2)*720;
        for(int x=0;x<360;x++)a[2*x]=a[2*x+1]=pixels[y][x]?0xffffffff:0xff000000;
        memcpy(a+720,a,720*4);
    }
    uint32_t region[]={0,72,720,1528,0,0};
    write(screen,region,sizeof(region));
}
static void sound(int audio){
    static short stereo[24000];
    int n=samples();
    if(audio<0||!n)return;
    for(int i=0;i<n;i++)stereo[i*2]=stereo[i*2+1]=pcm[i];
    write(audio,stereo,n*4);
}
int main(void){
    int screen=open("/dev/violet/screen",O_RDWR),input=open("/dev/violet/events",O_RDONLY);
    uint32_t info[6]={0};
    if(input<0||screen<0||ioctl(screen,0x5601,info)!=0||info[0]!=720||info[1]!=1600)return 1;
    uint32_t *dst=mmap(0,info[5],PROT_READ|PROT_WRITE,MAP_SHARED,screen,0);
    if(dst==MAP_FAILED)return 2;
    int audio=open("/dev/violet/audio",O_WRONLY|O_NONBLOCK);
    init(764);present(dst,screen);puts("chess: ready");fflush(stdout);
    struct pollfd pollin={input,POLLIN,0};
    long long next=ms();int focused=1,dirty=0;
    while(1){
        int run=focused&&!g.menu&&((g.active&&!g.paused)||g.invalid||(!g.active&&g.mode&&pos()->turn<0&&!g.result));
        int wait=run?clamp((int)(next-ms()),0,42):-1;
        if(poll(&pollin,1,wait)>0){
            int e[6];if(read(input,e,sizeof(e))!=sizeof(e))break;
            if((e[2]&65535)==7){
                if(e[5]==3)break;
                if(e[5]==2){focused=0;if(audio>=0)close(audio);audio=-1;}
                if(e[5]==1){focused=dirty=1;if(audio<0)audio=open("/dev/violet/audio",O_WRONLY|O_NONBLOCK);}
            }
            if(focused&&(e[2]&65535)==1&&e[4]>=72){
                tap(e[3]/2,(e[4]-72)/2);dirty=1;
            }
        }
        if(focused&&ms()>=next){
            long long now=ms();
            if(now-next>125)next=now;
            do{next+=42;if(run){tick();dirty=1;}}while(next<=now);
        }
        if(focused&&dirty){present(dst,screen);sound(audio);dirty=0;}
    }
    return 0;
}
