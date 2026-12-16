/* 48 kHz mono PCM. Short sounds use fractional read heads to vary pitch,
   with a separate loop for the nearly silent wind and low open fifth. */
#include <stdint.h>
#include <fcntl.h>
#include <sys/ioctl.h>
#include <unistd.h>
#include <math.h>
#include <string.h>
#include <atlas.h>

enum {N_VOICES=14};
typedef struct {
   const int16_t *pcm;
   unsigned len;
   double pos;
   float step,amp;
} Voice;
static Voice v[N_VOICES+1];
static unsigned index_next=0;
static int speaker=-1;
static float target=0;
static double carry=0;
#ifdef INK_HOST
unsigned long long ink_energy=0;
#endif
void audio_prepare(void){
#ifndef INK_HOST
    uint32_t format[4]={48000,1,1,0};
    speaker=open("/dev/violet/audio",O_WRONLY|O_NONBLOCK);
    if(speaker>=0&&ioctl(speaker,0x5610,format)<0){close(speaker);speaker=-1;}
#endif
}
void audio_play(int id,float level,float rate){
    if(id==-1){memset(v,0,sizeof v);target=0;return;}
    if(id==-2){target=0;return;}
    if(id<0||id>=N_CLIPS)return;
    int loop=id==N_CLIPS-1;
    unsigned slot=loop? N_VOICES : index_next++ % N_VOICES;
    const unsigned *cue=clip_info[id];
    v[slot]=(Voice){(const int16_t*)(assets+cue[0]),cue[1],0,rate*cue[2]/48000.f,loop?0:level};
    if(loop)target=.90f;
}
void audio_frame(float elapsed){
#ifndef INK_HOST
    if(speaker<0)return;
#endif
    int any=0;
    for(int j=0;j<=N_VOICES;j++)if(v[j].pcm){any=1;break;}
    if(!any)return;
    carry+=elapsed*48000.0;
    int count=(int)carry;
    carry-=count;
    if(count>4800)count=4800;
    int16_t samples[4800];
    for(int i=0;i<count;i++){
        float sum=0;
        for(int j=0;j<=N_VOICES;j++){
            Voice *voice=v+j;
            const int16_t *s=voice->pcm;
            if(!s)continue;
            if(j==N_VOICES){
                voice->amp+=(target-voice->amp)*(target>0?.00008f:.00051f);
                if(!target && voice->amp<.002f){voice->pcm=0;continue;}
            }
            unsigned at=(unsigned)voice->pos;
            float rem=(float)(voice->pos-at);
            float sample=s[at];
            if(at+1<voice->len)sample+=rem*(s[at+1]-sample);
            sum+=sample*voice->amp;
            voice->pos+=voice->step;
            if(voice->pos>=voice->len){
                if(j==N_VOICES)voice->pos-=voice->len;
                else voice->pcm=0;
            }
        }
        float x=.78f*sum;
        x=x/sqrtf(1+(x/28200.f)*(x/28200.f));
        samples[i]=(int16_t)x;
#ifdef INK_HOST
        ink_energy+=(unsigned)fabsf(x);
#endif
    }
#ifndef INK_HOST
    if(count>0)(void)write(speaker,samples,(size_t)count*2);
#endif
}
