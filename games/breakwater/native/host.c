#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
int fight_init(void);
void fight_start(int);void fight_step(void);void fight_render(uint32_t*);
static uint32_t pixels[384*216];
static int compare(const void *a,const void *b){double x=*(const double*)a,y=*(const double*)b;return (x>y)-(x<y);}
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1000.+t.tv_nsec/1e6;}
int main(void){
    if(!fight_init())return 1;
    fight_start(1);double samples[3600];
    for(int i=0;i<3600;i++){
        double before=now();fight_step();fight_render(pixels);samples[i]=now()-before;
        if(i==438){
            FILE *f=fopen("work/native/frame.ppm","wb"); if(!f)return 1;
            fprintf(f,"P6\n384 216\n255\n");
            for(unsigned j=0;j<384*216;j++){uint32_t p=pixels[j];fputc(p>>16,f);fputc(p>>8,f);fputc(p,f);}
            fclose(f);
        }
    }
    qsort(samples,3600,sizeof(double),compare);
    printf("Host native simulation+render 3600 frames: p50 %.3f p95 %.3f p99 %.3f max %.3f ms\n",samples[1800],samples[3420],samples[3564],samples[3599]);
}
