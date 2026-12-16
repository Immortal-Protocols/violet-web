#include "game.h"
// Attack frequency, end frequency, length (ms), peak, brushed noise.
static const int timbre[][5]={
 {0},{620,405,33,2800,180},{143,82,53,3500,900},{255,105,55,3400,750},
 {190,100,47,2650,500},{1109,880,192,3200,32},{550,92,106,1800,1200},
 {128,50,84,4450,1500},{415,95,162,3000,150},{660,990,170,3300,25},{495,440,220,3600,45}};
short pcm[12000];static int queued;
void play(int cue){
    if(g.mute||cue<1||cue>CHECK)return;
    const int *s=timbre[cue];int n=s[2]*48,phase=0;unsigned r=31;
    for(int i=0;i<n;i++){
        phase=(phase+mix(s[0],s[1],i,n))%48000;
        int wave=mag(phase-24000)-12000;
        r=1664525*r+1013904223;
        int signal=wave*s[3]/12000+((int)(r>>24)-128)*s[4]/128;
        int env=(n-i)*min(48,i)/n;
        pcm[i]=signal*env*env/2304;
    }
    queued=n;
}
int samples(void){int n=queued;queued=0;return g.mute?0:n;}
