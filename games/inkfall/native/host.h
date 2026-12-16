// Host harness uses the exact embedded game and landscape contact mapping.
#include <assert.h>
#include <atlas.h>
extern int ink_cel(int);
extern unsigned long long ink_energy;
static uint32_t phone[LAND*PANEL];
static const double middle=(LAND-SAFE)*400.0/PANEL;
static const double width=(LAND-SAFE)*800.0/PANEL;
static void touch(int kind,int id,double x,double y){
    struct Event event={0,kind+9,id,PANEL-1-(int)(y*PANEL/800),SAFE+(int)(x*PANEL/800),0};
    dispatch(event);
}
static void tap(double x,double y){touch(DOWN,2,x,y);touch(UP,2,x,y);}
static void save(const char *name){
    uint32_t *px=ink_render();
    assert(!ink_errors && px);
    present(px);
    char path[120];
    snprintf(path,sizeof(path),"build/%s.ppm",name);
    FILE *f=fopen(path,"wb");assert(f);
    fprintf(f,"P6\n%d %d\n255\n",IW,IH);
    int white=0,black=0;
    for(int y=0;y<IH;y++)for(int x=0;x<IW;x++){
        uint32_t c=px[y*IW+x];
        int rotated=(SAFE+2*x)*PANEL+PANEL-2-y*2;
        assert(phone[rotated]==c && phone[rotated+1+PANEL]==c);
        if((c&255u)>230)white++;
        if((c&255u)<30)black++;
        unsigned char rgb[3]={c>>16,c>>8,c};
        fwrite(rgb,1,3,f);
    }
    assert(white>2000&&black>300);
    for(int i=0;i<SAFE*PANEL;i++)assert(phone[i]==0);
    fclose(f);
    printf("%s: mode %d, score %d, meter %d\n",name,ink_mode(),ink_score(),ink_focus_meter());
}
static void replay_check(int from) {
    int score=ink_score();
    tap(middle,from==PAUSE?490:511);
    save(from==PAUSE?"replay":"last");assert(ink_mode()==REPLAY);
    tap(99,733);ink_render();tap(width-198,733);ink_render();
    touch(DOWN,0,middle,734);touch(MOVE,0,359,734);touch(UP,0,359,734);ink_render();
    tap(222,734);
    for(int i=0;i<128;i++){ink_step(1.0/12.0);ink_render();assert(!ink_errors);}
    tap(222,734);ink_render();tap(width-80,733);save("panel");
    tap(middle,300);ink_render();
    tap(width-82,78);ink_render();assert(ink_mode()==from && ink_score()==score);
}
static int cmp(const void *a,const void *b){
    uint64_t x=*(const uint64_t*)a,y=*(const uint64_t*)b;
    return (x>y)-(x<y);
}
int main(void){
    pixels=phone;multitouch=1;
    uint64_t start=micros();
    assert(ink_init());
    printf("Native game initialized in %.2f ms\n",(micros()-start)/1000.);
    for(int i=0;i<N_CELS;i++){
        int id=ink_cel(i);
        assert(id>=0 && ink_surface_width(id)==cell_info[i][2] && ink_surface_height(id)==cell_info[i][3]);
        const uint32_t *p=ink_surface_pixels(id);
        unsigned visible=0;
        for(int n=0;n<cell_info[i][2]*cell_info[i][3];n++)visible+=(p[n]>>24)>0;
        assert(visible>0);
    }
    ink_drop_cache();
    printf("Decoded all %d cels\n",N_CELS);
    save("title");assert(ink_mode()==TITLE);
    // Exercise a single-touch controller as well as tracked contact slots.
    multitouch=0;
    dispatch((struct Event){.kind=DOWN,.x=74,.y=1450});
    dispatch((struct Event){.kind=UP,.x=74,.y=1450});
    multitouch=1;
    save("guide");assert(ink_mode()==BOOK);
    tap(width-343,709);save("combos");tap(width-343,709);save("survival");
    tap(width-261,94);save("cover");assert(ink_mode()==TITLE);
    tap(middle,716);save("game");assert(ink_mode()==PLAY);
    touch(DOWN,0,175,630);touch(MOVE,0,90,630);
    touch(DOWN,1,width-127,651);
    uint64_t timings[540]={0};
    int samples=0;
    for(int i=0;i<540&&ink_mode()==PLAY;i++){
        if(i==28)touch(UP,0,90,630);
        if(i==45)save("slash");
        if(i==90){
            dispatch((struct Event){.kind=LIFECYCLE,.value=2});
            assert(ink_mode()==PAUSE);
            dispatch((struct Event){.kind=LIFECYCLE,.value=4});
            dispatch((struct Event){.kind=LIFECYCLE,.value=1});
            save("pause");replay_check(PAUSE);tap(middle,596);assert(ink_mode()==PLAY);
            touch(DOWN,1,width-127,651);
        }
        if(i==142)tap(width-296,685);
        if(i==156)tap(width-112,483);
        if(i==192)tap(width-282,541);
        if(i==225)save("fight");
        if(ink_focus_meter()==100)tap(width-423,633);
        uint64_t t=micros();
        ink_step(1./60.);
        present(ink_render());
        timings[samples++]=micros()-t;
        assert(!ink_errors);
    }
    touch(UP,1,width-127,651);
    qsort(timings,samples,sizeof(timings[0]),cmp);
    printf("Host frame: n=%d p50 %.3f ms, p95 %.3f ms, p99 %.3f ms, max %.3f ms\n",samples,
           timings[samples/2]/1000.,timings[samples*95/100]/1000.,timings[samples*99/100]/1000.,timings[samples-1]/1000.);
    assert(samples>100 && ink_energy && ink_score()>0);
    for(int i=0;i<1600&&ink_mode()==PLAY;i++)ink_step(1./30.);
    save("end");assert(ink_mode()==OVER);replay_check(OVER);
    tap(middle,596);save("again");assert(ink_mode()==PLAY && ink_score()==0);
    tap(width-78,76);save("paused");assert(ink_mode()==PAUSE);
    tap(middle,705);save("back");assert(ink_mode()==TITLE);
    puts("Host tests passed");
    return 0;
}
