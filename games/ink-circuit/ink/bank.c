#include "quickjs.h"
#include "raster.h"
#include <stdint.h>
#include <stdlib.h>
#include <zlib.h>

extern const uint8_t ww_ink_bank[];
static uint32_t read32(const uint8_t *p) {
    return p[0] | (uint32_t)p[1]<<8 | (uint32_t)p[2]<<16 | (uint32_t)p[3]<<24;
}
static uint16_t read16(const uint8_t *p) {return p[0] | (uint16_t)p[1]<<8;}
static JSValue bitmap(JSContext *ctx,JSValueConst self,int argc,JSValueConst *args) {
    (void)self;
    int32_t id,reusable=-1;
    if (argc < 1 || JS_ToInt32(ctx,&id,args[0])<0) return JS_EXCEPTION;
    if (argc>1 && JS_ToInt32(ctx,&reusable,args[1])<0) return JS_EXCEPTION;
    if ((unsigned)id>=read32(ww_ink_bank)) return JS_ThrowRangeError(ctx,"Ink image index");
    const uint8_t *entry=ww_ink_bank+4+8*(unsigned)id;
    const uint8_t *im=ww_ink_bank+read32(entry);
    const unsigned len=read32(entry+4),w=read16(im),h=read16(im+2),colors=read16(im+4);
    const unsigned data_offset=6+colors*4;
    if (!colors || colors>256 || data_offset>=len || !w || !h || w>4096 || h>4096)
        return JS_ThrowRangeError(ctx,"Ink image header");
    uLongf bytes=(uLongf)w*h;
    uint8_t *indices=malloc(bytes);
    if (!indices) return JS_ThrowOutOfMemory(ctx);
    if (uncompress(indices,&bytes,im+data_offset,len-data_offset)!=Z_OK || bytes!=(uLongf)w*h) {
        free(indices);return JS_ThrowRangeError(ctx,"Ink image decode");
    }
    int surface=reusable<0?surface_create(w,h):surface_reuse(reusable,w,h);
    if (surface<0) {free(indices);return JS_ThrowOutOfMemory(ctx);}
    uint32_t palette[256]={0},*dst=surface_pixels(surface);
    for (unsigned i=0;i<colors;i++) {
        const uint8_t *c=im+6+i*4;
        palette[i]=(uint32_t)c[3]<<24|(uint32_t)c[0]<<16|(uint32_t)c[1]<<8|c[2];
    }
    for (uLongf i=0;i<bytes;i++)dst[i]=palette[indices[i]];
    free(indices);return JS_NewInt32(ctx,surface);
}
void ww_register_ui(JSContext *ctx,JSValueConst global) {
    JS_SetPropertyStr(ctx,global,"nativeInkBitmap",JS_NewCFunction(ctx,bitmap,"nativeInkBitmap",1));
}
