// Short mono voices. Envelopes and noise are generated at playback time.
typedef struct{int id;float age,vol,rate,low,phase;} Voice;
static Voice voices[16];static int channel;
static float air,low,ambience,duck;
static U seed=77392;
static float noise(void){seed=seed*1664525+1013904223;return (int)seed/2147483648.f;}
static void silence(void){memset(voices,0,sizeof voices);duck=0;}
static void sound(int id,float volume){
 if(mute)return;
 if(id==OUCH)duck=.315f;
 float scale=(id==TAKE||id==SWISH)?beat.voice:1;
 voices[(channel++)%16]=(Voice){id,0,volume,scale*(1+.05f*noise()),0,0};
}
static int16_t samples[8192];
int16_t *audio(int count,int rate){
 float step=1.f/rate;
 for(int i=0;i<count;i++){
  float n=noise();air+=.24f*(n-air);low+=.007f*(n-low);
  ambience+=step;if(ambience>2)ambience-=2;
  float sum=(air*.035f+low*.18f+sn(ambience*TAU*51)*.009f)*(!level?.81f:level<3?.39f:.51f);
  // Leave room for the first thump. Restore the room tone and footsteps
  // on the audio clock so slow frames never prolong the muffled tail.
  float damp=ease(duck,0,.245f);
  duck=max(0,duck-step);sum*=1-.78f*damp;
  for(int j=0;j<16;j++){
   Voice*v=voices+j;if(!v->vol)continue;
   float t=v->age;v->age+=step*v->rate;
   v->low+=(n-v->low)*.16f;
   float a=0;
   switch(v->id){
    case FOOT:{
     float f=t*(level==1?1.045f:.981f);
     float roll=sm(f*115)*sq(sat(1-f*9.5f));
     a=(.28f*v->low+.076f*sn(f*TAU*(99-180*f)))*roll+
       .095f*v->low*sm((f-.023f)*38)*sq(sat(1-(f-.027f)*9));
     break;
    }
    case STEP:
     a=(.361f*v->low+.103f*sn(t*TAU*(125-311*t)))*sq(sat(1-8*t))+.021f*n*sat(1-t*24);break;
    case SCUFF:{
     float grain=sm(t*64)*sq(sat(1-6.75f*t));
     a=(.31f*v->low+.038f*n+.097f*sn(TAU*t*(132-217*t)))*grain;break;
    }
    case CLOTH:
     a=(.24f*v->low+.032f*n)*sq(sat(1-absf(t-.069f)*9))+
       (.135f*v->low+.021f*n)*sq(sat(1-absf(t-.169f)*8.5f));break;
    case SWISH:a=(.51f*v->low+.123f*n+.027f*sn(t*TAU*(1130-2470*t)))*sq(sat(1-absf(t-.118f)*7.76f));break;
    case HAUL:a=(.15f*air+.18f*sn(t*TAU*(44+7*sn(t*2.3f))))*sat(1-absf(t-.67f)*1.48f);break;
    case GRAB:a=(.51f*v->low+.12f*sn(t*TAU*71))*sq(sat(1-absf(t-.076f)*9));break;
    case THUD:a=(.82f*v->low+.49f*sn(t*TAU*(68-61*t)))*sq(sat(1-3.4f*t));break;
    case TAKE:
     a=(.51f*n+.32f*v->low)*sq(sat(1-t*51))+.18f*n*sq(sat(1-absf(t-.048f)*18))+
        .55f*sn(t*TAU*(112-232*t))*sq(sat(1-t*4.2f))+.73f*v->low*sat(1-absf(t-.063f)*31);break;
    case SHOT:
     a=.71f*n*sq(sat(1-t*18))+.92f*v->low*sq(sat(1-t*2))+.61f*sn(t*TAU*(122-271*t))*sq(sat(1-t*5))+.16f*n*sq(sat(1-absf(t-.079f)*14));break;
    case NOTICE:
     a=.185f*sn(t*TAU*(545+t*1395))*sq(sat(1-absf(t-.05f)*7));break;
    case OUCH:{
     // Short snap, a pitch fall with a phone-speaker harmonic, then the
     // delayed shuffle as the character catches their balance.
     float phase=t*TAU*(103-105*t);
     float body=sn(phase)*.71f+sn(phase*2.035f)*.247f+sn(phase*3.06f)*.176f;
     float ring=sn(TAU*t*(936-107*t))*.074f*sq(sat(1-t*2.63f));
     a=(.37f*n+.52f*v->low)*sq(sat(1-53*t))+
       body*sq(sat(1-3.74f*t))+.53f*v->low*sq(sat(1-7*t))+ring+
       (.46f*v->low+.17f*sn(TAU*t*131))*sq(sat(1-absf(t-.143f)*13));
     break;
    }
    case BEEP:a=.17f*sn(t*TAU*840)*sq(sat(1-t*21));break;
    case SLIDE:a=(.52f*v->low+.065f*sn(t*TAU*69))*sat(1-absf(t-.29f)*3.5f);break;
    case FINISH:case DING:{
     float key=v->id==DING?784:293.66f;
     a=(.29f*sn(t*TAU*key)+.13f*sn(t*TAU*key*2.014f))*sq(sat(1-t*.94f));
     if(t>.14f)a+=.18f*sn((t-.14f)*TAU*key*1.5f)*sq(sat(1-(t-.14f)*.86f));break;
    }
   }
   float gain=v->id==OUCH?1:v->id==SHOT?1-.44f*damp:1-.65f*damp;
   sum+=a*v->vol*sat(650*t)*gain;
   if(t>(v->id==HAUL||v->id==DING||v->id==FINISH?1.4f:v->id==BEEP||v->id==FOOT||v->id==STEP?.15f:.62f))v->vol=0;
  }
  if(absf(sum)>.91f){
   float over=absf(sum)-.91f;
   sum=(sum<0?-1:1)*(.91f+over/(1+3.15f*over));
  }
  samples[i]=(mute||mode==PAUSE)?0:clamp(sum*25100,-31000,31000);
 }
 return samples;
}
