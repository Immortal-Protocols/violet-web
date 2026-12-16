#include "quickjs.h"
#include "raster.h"
#include "embedded.h"
#include <stdio.h>
#include <string.h>

void audio_play(int);
void audio_prepare(void);
static JSContext *ctx;
static JSValue methods[8];
static int screen_id;
static void report_error(void){
    JSValue exc=JS_GetException(ctx), stack=JS_GetPropertyStr(ctx,exc,"stack");
    const char *message=JS_ToCString(ctx,exc), *trace=JS_ToCString(ctx,stack);
    fprintf(stderr,"Breakwater: %s\n%s\n",message?message:"JS exception",trace?trace:"");
    JS_FreeCString(ctx,trace);JS_FreeCString(ctx,message);JS_FreeValue(ctx,stack);JS_FreeValue(ctx,exc);
}
static JSValue raster_call(JSContext *c,JSValueConst self,int argc,JSValueConst *argv,int kind){
    int32_t a[11]={0};
    for(int i=0;i<argc && i<11;i++)if(JS_ToInt32(c,a+i,argv[i])<0)return JS_EXCEPTION;
    if(kind==0){
        int id=surface_create(a[0],a[1]);
        if(id<0)return JS_ThrowRangeError(c,"sprite surface allocation failed");
        return JS_NewInt32(c,id);
    }
    if(kind==3){audio_play(a[0]);return JS_UNDEFINED;}
    if(kind==1)surface_rect(a[0],a[1],a[2],a[3],a[4],(uint32_t)a[5],a[6]);
    else surface_blit(a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9],a[10]);
    return JS_UNDEFINED;
}
static int invoke(int op,int argc,int x,int y){
    JSValue args[]={JS_NewInt32(ctx,x),JS_NewInt32(ctx,y)};
    JSValue r=JS_Call(ctx,methods[op],JS_UNDEFINED,argc,args);
    int32_t n=0;
    if(JS_IsException(r))report_error();else if(JS_IsNumber(r))JS_ToInt32(ctx,&n,r);
    JS_FreeValue(ctx,r);return n;
}
int fight_init(void){
    JSRuntime *rt=JS_NewRuntime(); if(!rt)return 0;
    JS_SetMemoryLimit(rt,32u<<20);JS_SetMaxStackSize(rt,768u<<10);
    ctx=JS_NewContext(rt); if(!ctx)return 0;
    JSValue global=JS_GetGlobalObject(ctx);
    const char *names[]={"nativeSurface","nativeRect","nativeBlit","nativeSound"};
    for(int i=0;i<4;i++)JS_SetPropertyStr(ctx,global,names[i],JS_NewCFunctionMagic(ctx,raster_call,names[i],i==0?2:i==1?7:i==2?11:1,JS_CFUNC_generic_magic,i));
    JSValue r=JS_Eval(ctx,(const char*)game_source,sizeof(game_source)-1,"breakwater.js",JS_EVAL_TYPE_GLOBAL);
    if(JS_IsException(r)){report_error();return 0;}
    JS_FreeValue(ctx,r);
    JSValue api=JS_GetPropertyStr(ctx,global,"gameAPI");
    for(int i=0;i<8;i++)methods[i]=JS_GetPropertyUint32(ctx,api,i);
    JS_FreeValue(ctx,api);JS_FreeValue(ctx,global);screen_id=invoke(6,0,0,0);
    audio_prepare();return 1;
}
void fight_start(int bench){invoke(0,1,bench,0);}
void fight_step(void){invoke(1,0,0,0);}
void fight_key(int key,int down){if(key>=0 && key<7)invoke(2,2,key,down);}
void fight_pause(int paused){invoke(3,1,paused,0);}
void fight_render(uint32_t *out){invoke(4,0,0,0);memcpy(out,surface_pixels(screen_id),384u*216u*4u);}
int fight_mode(void){return invoke(5,0,0,0);}

int fight_winner(void){return invoke(7,0,0,0);}
