#include <stdint.h>
#include <stddef.h>
int surface_upload(int id,const uint8_t *rgba,size_t bytes);
int surface_create(int w,int h);
int surface_reuse(int id,int w,int h);
uint32_t *surface_pixels(int id);
void surface_clear(int id);
void surface_rect(int id,int x,int y,int w,int h,uint32_t ink,int alpha);
void surface_blit(int id,int src,int sx,int sy,int sw,int sh,int x,int y,int w,int h,int alpha);
