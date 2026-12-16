#include <fcntl.h>
#include <math.h>
#include <stdint.h>
#include <sys/ioctl.h>
#include <unistd.h>

// Short mono one-shots are synthesized once. A busy device may drop a sound
// instead of making a playable frame wait for the speaker.
enum { COUNT=10, MAX_SAMPLES=7680 };
typedef struct {float start,end,ms,noise;} Tone;
static const Tone tones[COUNT]={
    {225,450,95,0},{470,825,110,0},{170,46,160,.16},{125,265,70,0},
    {410,85,43,.65},{150,530,83,.08},{530,130,79,.21},
    {365,177,49,.24},{130,40,93,.6},{200,52,68,.52}
};
static int16_t samples[COUNT][MAX_SAMPLES];
static int length[COUNT], speaker=-1;
void audio_prepare(void){
    speaker=open("/dev/violet/audio",O_WRONLY|O_NONBLOCK);
    if(speaker<0)return;
    uint32_t format[]={48000,1,1,0};
    if(ioctl(speaker,0x5610,format)<0){close(speaker);speaker=-1;return;}
    uint32_t random=77123;
    for(int k=0;k<COUNT;k++){
        Tone t=tones[k];int n=(int)(t.ms*48);length[k]=n;float phase=0;
        for(int i=0;i<n;i++){
            float a=(float)i/n;
            phase+=(t.start+(t.end-t.start)*a)/48000.f;
            if(phase>=1)phase-=1;
            random=1664525*random+1013904223;
            float noise=(float)(random>>16)/32768.f-1;
            float tri=4*fabsf(phase-.5f)-1;
            float env=(1-a)*(1-a)*fminf(1.f,i/55.f);
            samples[k][i]=(int16_t)(6500*env*(tri*(1-t.noise)+noise*t.noise));
        }
    }
}
void audio_play(int k){
    if(speaker>=0 && k>=0 && k<COUNT)(void)write(speaker,samples[k],length[k]*sizeof(int16_t));
}
