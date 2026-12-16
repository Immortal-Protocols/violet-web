/* Inkfall — QuickJS <-> Native VioletOS Vector Rasterizer & Storage Bridge. */
#include "quickjs.h"
#include "ink-raster.h"
#include <embedded.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

#ifndef INK_NATIVE_W
#define INK_NATIVE_W 764
#endif
#ifndef INK_NATIVE_H
#define INK_NATIVE_H 360
#endif

void audio_play(int,float,float);
void audio_frame(float);
void audio_prepare(void);
int ink_cel(int);

static JSRuntime *g_rt = NULL;
static JSContext *g_ctx = NULL;
static JSValue g_methods[8];
static int g_screen_id = -1;
int ink_errors = 0;
static double g_t0_ms = 0.0;

static double clock_now_ms(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (double)ts.tv_sec * 1000.0 + (double)ts.tv_nsec * 1e-6;
}

static void report_error(void) {
    ink_errors++;
    JSValue exc = JS_GetException(g_ctx);
    JSValue stack = JS_GetPropertyStr(g_ctx, exc, "stack");
    const char *msg = JS_ToCString(g_ctx, exc);
    const char *trc = JS_ToCString(g_ctx, stack);
    fprintf(stderr, "Inkfall JS error: %s\n%s\n", msg ? msg : "(unknown)", trc ? trc : "");
    JS_FreeCString(g_ctx, trc);
    JS_FreeCString(g_ctx, msg);
    JS_FreeValue(g_ctx, stack);
    JS_FreeValue(g_ctx, exc);
}

static inline float arg_f(JSContext *c, JSValueConst v) {
    double d = 0.0;
    JS_ToFloat64(c, &d, v);
    return (float)d;
}
static inline int32_t arg_i(JSContext *c, JSValueConst v) {
    int32_t n = 0;
    JS_ToInt32(c, &n, v);
    return n;
}
static inline uint32_t arg_u(JSContext *c, JSValueConst v) {
    uint32_t u = 0;
    JS_ToUint32(c, &u, v);
    return u;
}

static const float *get_mat6(JSContext *c, JSValueConst v) {
    if (JS_IsNull(v) || JS_IsUndefined(v)) return NULL;
    size_t sz = 0;
    uint8_t *ptr = JS_GetArrayBuffer(c, &sz, v);
    if (!ptr || sz < 6 * sizeof(float)) return NULL;
    return (const float *)ptr;
}

#include "brush.h"

/* ---- Native C Bindings exposed to QuickJS ---- */
static JSValue js_native_w(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self; (void)argc; (void)argv;
    return JS_NewInt32(c, INK_NATIVE_W);
}
static JSValue js_native_h(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self; (void)argc; (void)argv;
    return JS_NewInt32(c, INK_NATIVE_H);
}
static JSValue js_now_ms(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self; (void)argc; (void)argv;
    return JS_NewFloat64(c, clock_now_ms() - g_t0_ms);
}

static JSValue js_surface(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 2) return JS_NewInt32(c, -1);
    return JS_NewInt32(c, ink_surface_create(arg_i(c, argv[0]), arg_i(c, argv[1])));
}
static JSValue js_resize(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 3) return JS_UNDEFINED;
    ink_surface_resize(arg_i(c, argv[0]), arg_i(c, argv[1]), arg_i(c, argv[2]));
    return JS_UNDEFINED;
}
static JSValue js_clip_push(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc >= 1) ink_clip_push(arg_i(c, argv[0]));
    return JS_UNDEFINED;
}
static JSValue js_clip_pop(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc >= 1) ink_clip_pop(arg_i(c, argv[0]));
    return JS_UNDEFINED;
}
static JSValue js_clip_path(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 5) return JS_UNDEFINED;
    size_t sz = 0;
    uint8_t *buf = JS_GetArrayBuffer(c, &sz, argv[1]);
    int32_t len = arg_i(c, argv[2]);
    if (!buf || len <= 0 || (size_t)len * sizeof(float) > sz) return JS_UNDEFINED;
    ink_clip_path(arg_i(c, argv[0]), (const float *)buf, len, get_mat6(c, argv[3]), arg_i(c, argv[4]));
    return JS_UNDEFINED;
}
static JSValue js_fill_rect(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 9) return JS_UNDEFINED;
    ink_fill_rect(arg_i(c, argv[0]), arg_f(c, argv[1]), arg_f(c, argv[2]), arg_f(c, argv[3]), arg_f(c, argv[4]),
                  arg_u(c, argv[5]), arg_i(c, argv[6]), arg_i(c, argv[7]), arg_i(c, argv[8]));
    return JS_UNDEFINED;
}
static JSValue js_clear_rect(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 5) return JS_UNDEFINED;
    ink_clear_rect(arg_i(c, argv[0]), arg_f(c, argv[1]), arg_f(c, argv[2]), arg_f(c, argv[3]), arg_f(c, argv[4]));
    return JS_UNDEFINED;
}
static JSValue js_path_fill(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 9) return JS_UNDEFINED;
    size_t sz = 0;
    uint8_t *buf = JS_GetArrayBuffer(c, &sz, argv[1]);
    int32_t len = arg_i(c, argv[2]);
    if (!buf || len <= 0 || (size_t)len * sizeof(float) > sz) return JS_UNDEFINED;
    ink_path_fill(arg_i(c, argv[0]), (const float *)buf, len, get_mat6(c, argv[3]),
                  arg_u(c, argv[4]), arg_i(c, argv[5]), arg_i(c, argv[6]), arg_i(c, argv[7]), arg_i(c, argv[8]));
    return JS_UNDEFINED;
}
static JSValue js_path_stroke(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 12) return JS_UNDEFINED;
    size_t sz = 0;
    uint8_t *buf = JS_GetArrayBuffer(c, &sz, argv[1]);
    int32_t len = arg_i(c, argv[2]);
    if (!buf || len <= 0 || (size_t)len * sizeof(float) > sz) return JS_UNDEFINED;
    ink_path_stroke(arg_i(c, argv[0]), (const float *)buf, len, get_mat6(c, argv[3]),
                    arg_u(c, argv[4]), arg_f(c, argv[5]), arg_i(c, argv[6]), arg_i(c, argv[7]),
                    arg_f(c, argv[8]), arg_f(c, argv[9]), arg_i(c, argv[10]), arg_i(c, argv[11]));
    return JS_UNDEFINED;
}
static JSValue js_draw_image(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 13) return JS_UNDEFINED;
    ink_draw_image(arg_i(c, argv[0]), arg_i(c, argv[1]),
                   arg_f(c, argv[2]), arg_f(c, argv[3]), arg_f(c, argv[4]), arg_f(c, argv[5]),
                   arg_f(c, argv[6]), arg_f(c, argv[7]), arg_f(c, argv[8]), arg_f(c, argv[9]),
                   get_mat6(c, argv[10]), arg_i(c, argv[11]), arg_i(c, argv[12]));
    return JS_UNDEFINED;
}
static JSValue js_draw_text(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 13) return JS_UNDEFINED;
    const char *s = JS_ToCString(c, argv[1]);
    if (s) {
        ink_draw_text(arg_i(c, argv[0]), s, arg_f(c, argv[2]), arg_f(c, argv[3]), arg_f(c, argv[4]),
                      get_mat6(c, argv[5]), arg_u(c, argv[6]), arg_i(c, argv[7]),
                      arg_i(c, argv[8]), arg_i(c, argv[9]), arg_i(c, argv[10]),
                      arg_f(c, argv[11]), arg_i(c, argv[12]));
        JS_FreeCString(c, s);
    }
    return JS_UNDEFINED;
}
static JSValue js_measure_text(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 2) return JS_NewFloat64(c, 0.0);
    const char *s = JS_ToCString(c, argv[0]);
    float w = s ? ink_measure_text(s, arg_f(c, argv[1])) : 0.0f;
    if (s) JS_FreeCString(c, s);
    return JS_NewFloat64(c, (double)w);
}

static JSValue js_cel(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    return JS_NewInt32(c, argc>0 ? ink_cel(arg_i(c,argv[0])) : -1);
}
static JSValue js_fx(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    if (argc >= 3) audio_play(arg_i(c,argv[0]),arg_f(c,argv[1]),arg_f(c,argv[2]));
    return JS_UNDEFINED;
}
/* VioletOS persistence in /data/inkfall (<= 4 KiB) */
#ifndef INK_STORE_PATH
#define INK_STORE_PATH "/data/inkfall"
#endif

static JSValue js_store_load(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self; (void)argc; (void)argv;
    int fd = open(INK_STORE_PATH, O_RDONLY);
    if (fd < 0) return JS_NewString(c, "");
    char buf[4096];
    ssize_t n = read(fd, buf, sizeof(buf) - 1);
    close(fd);
    if (n <= 0) return JS_NewString(c, "");
    buf[n] = '\0';
    return JS_NewString(c, buf);
}
static JSValue js_store_save(JSContext *c, JSValueConst self, int argc, JSValueConst *argv) {
    (void)self;
    if (argc < 1) return JS_UNDEFINED;
    size_t len = 0;
    const char *s = JS_ToCStringLen(c, &len, argv[0]);
    if (s && len <= 4096) {
        int fd = open(INK_STORE_PATH, O_WRONLY | O_CREAT | O_TRUNC, 0644);
        if (fd >= 0) {
            (void)write(fd, s, len);
            close(fd);
        }
    }
    if (s) JS_FreeCString(c, s);
    return JS_UNDEFINED;
}

static int invoke_i(int op, int argc, JSValue *args) {
    JSValue r = JS_Call(g_ctx, g_methods[op], JS_UNDEFINED, argc, args);
    int32_t out = 0;
    if (JS_IsException(r)) report_error();
    else if (JS_IsNumber(r)) JS_ToInt32(g_ctx, &out, r);
    JS_FreeValue(g_ctx, r);
    return out;
}

int ink_width(void)  { return INK_NATIVE_W; }
int ink_height(void) { return INK_NATIVE_H; }

int ink_init(void) {
    g_t0_ms = clock_now_ms();
    g_rt = JS_NewRuntime();
    if (!g_rt) return 0;
    JS_SetMemoryLimit(g_rt, 64u << 20);
    JS_SetMaxStackSize(g_rt, 1024u << 10);
    g_ctx = JS_NewContext(g_rt);
    if (!g_ctx) return 0;

    JSValue global = JS_GetGlobalObject(g_ctx);
    JS_SetPropertyStr(g_ctx, global, "nativeBrush",       JS_NewCFunction(g_ctx, js_brush,       "nativeBrush", 9));
    JS_SetPropertyStr(g_ctx, global, "nativeWidth",       JS_NewCFunction(g_ctx, js_native_w,     "nativeWidth", 0));
    JS_SetPropertyStr(g_ctx, global, "nativeHeight",      JS_NewCFunction(g_ctx, js_native_h,     "nativeHeight", 0));
    JS_SetPropertyStr(g_ctx, global, "nativeNowMs",       JS_NewCFunction(g_ctx, js_now_ms,       "nativeNowMs", 0));
    JS_SetPropertyStr(g_ctx, global, "nativeSurface",     JS_NewCFunction(g_ctx, js_surface,      "nativeSurface", 2));
    JS_SetPropertyStr(g_ctx, global, "nativeResize",      JS_NewCFunction(g_ctx, js_resize,       "nativeResize", 3));
    JS_SetPropertyStr(g_ctx, global, "nativeClipPush",    JS_NewCFunction(g_ctx, js_clip_push,    "nativeClipPush", 1));
    JS_SetPropertyStr(g_ctx, global, "nativeClipPop",     JS_NewCFunction(g_ctx, js_clip_pop,     "nativeClipPop", 1));
    JS_SetPropertyStr(g_ctx, global, "nativeClipPath",    JS_NewCFunction(g_ctx, js_clip_path,    "nativeClipPath", 5));
    JS_SetPropertyStr(g_ctx, global, "nativeFillRect",    JS_NewCFunction(g_ctx, js_fill_rect,    "nativeFillRect", 9));
    JS_SetPropertyStr(g_ctx, global, "nativeClearRect",   JS_NewCFunction(g_ctx, js_clear_rect,   "nativeClearRect", 5));
    JS_SetPropertyStr(g_ctx, global, "nativePathFill",    JS_NewCFunction(g_ctx, js_path_fill,    "nativePathFill", 9));
    JS_SetPropertyStr(g_ctx, global, "nativePathStroke",  JS_NewCFunction(g_ctx, js_path_stroke,  "nativePathStroke", 12));
    JS_SetPropertyStr(g_ctx, global, "nativeDrawImage",   JS_NewCFunction(g_ctx, js_draw_image,   "nativeDrawImage", 13));
    JS_SetPropertyStr(g_ctx, global, "nativeDrawText",    JS_NewCFunction(g_ctx, js_draw_text,    "nativeDrawText", 13));
    JS_SetPropertyStr(g_ctx, global, "nativeMeasureText", JS_NewCFunction(g_ctx, js_measure_text, "nativeMeasureText", 2));
    JS_SetPropertyStr(g_ctx, global, "nativeFx",          JS_NewCFunction(g_ctx, js_fx,           "nativeFx", 3));
    JS_SetPropertyStr(g_ctx, global, "nativeCel",         JS_NewCFunction(g_ctx, js_cel,          "nativeCel", 1));
    JS_SetPropertyStr(g_ctx, global, "nativeStoreLoad",   JS_NewCFunction(g_ctx, js_store_load,   "nativeStoreLoad", 0));
    JS_SetPropertyStr(g_ctx, global, "nativeStoreSave",   JS_NewCFunction(g_ctx, js_store_save,   "nativeStoreSave", 1));

    JSValue r = JS_Eval(g_ctx, (const char *)game_source, sizeof(game_source) - 1, "inkfall.js", JS_EVAL_TYPE_GLOBAL);
    if (JS_IsException(r)) {
        report_error();
        JS_FreeValue(g_ctx, global);
        return 0;
    }
    JS_FreeValue(g_ctx, r);

    JSValue api = JS_GetPropertyStr(g_ctx, global, "gameAPI");
    for (int i = 0; i < 8; i++) g_methods[i] = JS_GetPropertyUint32(g_ctx, api, (uint32_t)i);
    JS_FreeValue(g_ctx, api);
    JS_FreeValue(g_ctx, global);

    g_screen_id = invoke_i(4, 0, NULL);
    audio_prepare();
    return g_screen_id >= 0;
}


int ink_step(double elapsed) {
    JSValue dt = JS_NewFloat64(g_ctx,elapsed);
    int film_changed=invoke_i(0,1,&dt);
    audio_frame((float)elapsed);
    return film_changed;
}
uint32_t *ink_render(void) {
    invoke_i(1,0,NULL);
    return ink_surface_pixels(g_screen_id);
}
void ink_contact(int kind, int id, double x, double y) {
    JSValue args[4]={JS_NewInt32(g_ctx,kind),JS_NewInt32(g_ctx,id),JS_NewFloat64(g_ctx,x),JS_NewFloat64(g_ctx,y)};
    invoke_i(2,4,args);
}
int ink_mode(void) {return invoke_i(3,0,NULL);}
void ink_focus(int on) {JSValue val=JS_NewInt32(g_ctx,on);invoke_i(5,1,&val);}
int ink_score(void) {return invoke_i(6,0,NULL);}
int ink_focus_meter(void) {return invoke_i(7,0,NULL);}
