#include "quickjs.h"
#include "raster.h"
#include "arcade/fighters/arcade-fighter.h"
#include "stage-bank.h"
#include "graphics-bank.h"
#include <embedded.h>
#include <stdio.h>
#include <string.h>

void ww_register_ui(JSContext *,JSValueConst);
void audio_play(int);
void audio_frame(int);
void audio_prepare(void);
static JSContext *ctx;
static JSValue methods[9];
static int screen_id;
static void report_error(void){
    JSValue exc=JS_GetException(ctx), stack=JS_GetPropertyStr(ctx,exc,"stack");
    const char *message=JS_ToCString(ctx,exc), *trace=JS_ToCString(ctx,stack);
    fprintf(stderr,"World Warrior: %s\n%s\n",message?message:"JS exception",trace?trace:"");
    JS_FreeCString(ctx,trace);JS_FreeCString(ctx,message);JS_FreeValue(ctx,stack);JS_FreeValue(ctx,exc);
}
static JSValue upload_bitmap(JSContext *c,JSValueConst self,int argc,JSValueConst *argv){
    int32_t id,count;
    if(argc!=3||JS_ToInt32(c,&id,argv[0])<0||JS_ToInt32(c,&count,argv[2])<0)return JS_EXCEPTION;
    size_t bytes=0;uint8_t *b=JS_GetArrayBuffer(c,&bytes,argv[1]);
    if(!b||count<0||bytes!=(size_t)count*4||!surface_upload(id,b,bytes))return JS_ThrowRangeError(c,"invalid bitmap size");
    return JS_UNDEFINED;
}
static JSValue clear_surface(JSContext *c,JSValueConst self,int argc,JSValueConst *argv){
    int32_t id;
    if(argc!=1||JS_ToInt32(c,&id,argv[0])<0)return JS_EXCEPTION;
    surface_clear(id);
    return JS_UNDEFINED;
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
int ww_init(void){
#ifndef INK_CIRCUIT
    if(!ww_graphics_init()){fprintf(stderr,"World Warrior graphics initialization failed\n");return 0;}
#endif
    JSRuntime *rt=JS_NewRuntime(); if(!rt)return 0;
    JS_SetMemoryLimit(rt,32u<<20);JS_SetMaxStackSize(rt,768u<<10);
    ctx=JS_NewContext(rt); if(!ctx)return 0;
    JSValue global=JS_GetGlobalObject(ctx);
    ww_register_ui(ctx,global);
#ifndef INK_CIRCUIT
    ww_arcade_fighters_register(ctx,global);ww_stages_register(ctx,global);
#endif
    JS_SetPropertyStr(ctx,global,"nativeUpload",JS_NewCFunction(ctx,upload_bitmap,"nativeUpload",3));
    JS_SetPropertyStr(ctx,global,"nativeClear",JS_NewCFunction(ctx,clear_surface,"nativeClear",1));
    const char *names[]={"nativeSurface","nativeRect","nativeBlit","nativeFx"};
    for(int i=0;i<4;i++)JS_SetPropertyStr(ctx,global,names[i],JS_NewCFunctionMagic(ctx,raster_call,names[i],i==0?2:i==1?7:i==2?11:1,JS_CFUNC_generic_magic,i));
    JSValue r=JS_Eval(ctx,(const char*)game_source,sizeof(game_source)-1,"worldwarrior.js",JS_EVAL_TYPE_GLOBAL);
    if(JS_IsException(r)){report_error();return 0;}
    JS_FreeValue(ctx,r);
    JSValue api=JS_GetPropertyStr(ctx,global,"gameAPI");
    for(int i=0;i<9;i++)methods[i]=JS_GetPropertyUint32(ctx,api,i);
    JS_FreeValue(ctx,api);JS_FreeValue(ctx,global);screen_id=invoke(4,0,0,0);
#ifndef INK_CIRCUIT
    ww_arcade_fighters_target(screen_id);ww_stages_target(screen_id);
#endif
    audio_prepare();return 1;
}

void ww_step(void){audio_frame(invoke(0,0,0,0));}
void ww_render(uint32_t *out){invoke(1,0,0,0);memcpy(out,surface_pixels(screen_id),384u*224u*4u);}
void ww_key(int key,int down){if(key>=0&&key<13)invoke(2,2,key,down);}
int ww_phase(void){return invoke(3,0,0,0);}
int ww_screen_state(void){return invoke(8,0,0,0);}
void ww_tap(int x,int y){invoke(5,2,x,y);}
void ww_choose(int i){if(i>=0)invoke(6,1,i,0);}
void ww_demo(void){invoke(7,0,0,0);}
