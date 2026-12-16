#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <time.h>
int ww_init(void);int ww_phase(void);void ww_step(void);void ww_render(uint32_t*);void ww_demo(void);void ww_key(int,int);
static uint32_t pixels[384*224];
static double ms(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.+t.tv_nsec*1.e-6;}
static int cmp(const void *a,const void *b){double x=*(const double*)a,y=*(const double*)b;return(x>y)-(x<y);}
int main(void){
    double start=ms();if(!ww_init())return 1;
    ww_render(pixels);if(ww_phase()!=0)return 2;
    ww_key(10,1);ww_key(10,0);ww_key(11,1);ww_key(11,0);if(ww_phase()!=1)return 3;
    ww_render(pixels);ww_key(4,1);ww_key(4,0);if(ww_phase()!=2)return 4;
    ww_demo();double times[7200];
    for(int i=0;i<7200;i++){double t=ms();ww_step();ww_render(pixels);times[i]=ms()-t;}
    qsort(times,7200,sizeof(double),cmp);
    printf("Standalone QuickJS host, 7200 simulation and render frames, CPU p50 %.3f p95 %.3f p99 %.3f max %.3f ms; %.1f ms elapsed\n",times[3600],times[6840],times[7128],times[7199],ms()-start);
}
