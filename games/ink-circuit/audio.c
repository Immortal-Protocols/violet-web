#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <sys/ioctl.h>
#include <unistd.h>
#include <sound-index.h>

#define MINIMP3_ONLY_MP3
#define MINIMP3_IMPLEMENTATION
#include "arcade/codec/minimp3.h"

static const int steps[]={7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767};
static const int adjust[]={-1,-1,-1,-1,2,4,6,8};

extern const uint8_t ww_audio_bank[];
struct Effect {int clip,position,value,index;};
struct Music {
    int clip, position, byte_position, priming, cursor, count;
    mp3dec_t decoder;
    int16_t samples[MINIMP3_MAX_SAMPLES_PER_FRAME];
};
static struct Effect voices[5];
static struct Music track;
static int speaker=-1, remainder, sample_clock;
static int music_sample,effect_sample;
static unsigned next_slot;

static int clamp(int v,int l,int h){return v<l?l:v>h?h:v;}

static int effect_next(struct Effect *d){
    if(d->clip<0)return 0;
    int id=d->clip;
    if(d->position>=sound_length[id]){d->clip=-1;return 0;}
    int base=sound_offset[id];
    const uint8_t *p=ww_audio_bank+base+d->position/2;
    int n=(d->position++&1)?*p&15:*p>>4;
    int step=steps[d->index],diff=(step>>3)+(n&1?step>>2:0)+(n&2?step>>1:0)+(n&4?step:0);
    d->index=clamp(d->index+adjust[n&7],0,88);
    return d->value=clamp(d->value+(n&8?-diff:diff),-32768,32767);
}

static void music_start(struct Music *m,int id){
    m->clip=id;
    m->position=m->byte_position=m->cursor=m->count=0;
    m->priming=1105; // LAME 576-sample encoder delay plus 529-sample synthesis delay.
    mp3dec_init(&m->decoder);
}

static int music_next(struct Music *m,int loop){
    int id=m->clip;
    if(id<0)return 0;
    if(m->position>=sound_length[id]){
        if(!loop){m->clip=-1;return 0;}
        music_start(m,id);
    }
    while(m->cursor==m->count){
        int base=sound_offset[id], size=sound_frame[id];
        if(m->byte_position+size>sound_bytes[id]){m->clip=-1;return 0;}
        const uint8_t *p=ww_audio_bank+base+m->byte_position;
        mp3dec_frame_info_t info={0};
        m->count=mp3dec_decode_frame(&m->decoder,p,size,m->samples,&info);
        if(m->count!=576||info.frame_bytes!=size||info.channels!=1||info.hz!=16000){
            m->clip=-1;return 0;
        }
        m->byte_position+=size;
        m->cursor=clamp(m->priming,0,m->count);
        m->priming-=m->cursor;
    }
    m->position++;
    return m->samples[m->cursor++];
}

void audio_prepare(void){
    uint32_t config[4]={48000,1,1,0};
    speaker=open("/dev/violet/audio",O_WRONLY|O_NONBLOCK);
    if(speaker>=0&&ioctl(speaker,0x5610,config)<0){close(speaker);speaker=-1;}
    if(speaker>=0)fprintf(stderr,"WW arcade audio ready\n");
    track.clip=-1;
    for(int i=0;i<5;i++)voices[i].clip=-1;
}
void audio_play(int id){
    if(id<0||id>=WW_CLIPS||sound_frame[id])return;
    struct Effect *voice=voices+next_slot;
    voice->clip=id;
    voice->position=voice->value=voice->index=0;
    next_slot=(next_slot+1)%5;
}
void audio_frame(int bg){
    if(speaker<0||bg<0||bg>=WW_CLIPS||!sound_frame[bg])return;
    if(track.clip!=bg){music_start(&track,bg);music_sample=0;}
    remainder+=480000000;
    int total=remainder/596294;
    remainder%=596294;
    int16_t pcm[808];
    for(int i=0;i<total;i++){
        if(sample_clock%3==0)music_sample=music_next(&track,1)/2;
        if((sample_clock&3)==0){
            effect_sample=0;
            for(int j=0;j<5;j++)effect_sample+=effect_next(voices+j)*3/4;
        }
        pcm[i]=(int16_t)clamp(music_sample+effect_sample,-32768,32767);
        if(++sample_clock==12)sample_clock=0;
    }
    (void)write(speaker,pcm,(size_t)total*sizeof(*pcm));
}
