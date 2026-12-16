#include "raster.h"
#include <stdlib.h>
#include <string.h>
#include <stdio.h>

typedef struct {int w,h; uint32_t *pixels; int opaque, surveyed;} Surface;
static Surface surfaces[1024];
static int count;
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
int surface_create(int w,int h){
    if(count==1024 || w<1 || h<1 || w>4096 || h>4096) return -1;
    uint32_t *pixels=calloc((size_t)w*h,sizeof(uint32_t));
    if(!pixels)return -1;
    surfaces[count]=(Surface){w,h,pixels,0};
    return count++;
}
int surface_reuse(int id,int w,int h){
    if(id<0||id>=count||w<1||h<1||w>4096||h>4096)return -1;
    uint32_t *pixels=realloc(surfaces[id].pixels,(size_t)w*h*sizeof(*pixels));
    if(!pixels)return -1;
    surfaces[id]=(Surface){w,h,pixels,0,0};
    return id;
}
uint32_t *surface_pixels(int id){return id>=0 && id<count?surfaces[id].pixels:NULL;}
static uint32_t over(uint32_t dst,uint32_t src,int a){
    if(a>=255)return src|0xff000000u;
    if(!a)return dst;
    unsigned da=dst>>24;
    if(!da)return (src&0xffffffu)|((uint32_t)a<<24);
    unsigned old=(da*(255-a)+127)/255, out=old+a;
    return (out<<24)|(((((src>>16)&255)*a+((dst>>16)&255)*old)/out)<<16)|
        (((((src>>8)&255)*a+((dst>>8)&255)*old)/out)<<8)|((src&255)*a+(dst&255)*old)/out;
}
int surface_upload(int id,const uint8_t *rgba,size_t bytes){
    if(id<0||id>=count)return 0;
    Surface *s=surfaces+id;
    if(bytes!=(size_t)s->w*s->h*4)return 0;
    for(size_t i=0;i<bytes;i+=4)s->pixels[i/4]=(uint32_t)rgba[i+3]<<24|(uint32_t)rgba[i]<<16|(uint32_t)rgba[i+1]<<8|rgba[i+2];
    s->surveyed=0;return 1;
}
void surface_clear(int id){
    if(id<0||id>=count)return;
    Surface *s=surfaces+id;
    memset(s->pixels,0,(size_t)s->w*s->h*sizeof(*s->pixels));
    s->opaque=0;s->surveyed=0;
}
void surface_rect(int id,int x,int y,int w,int h,uint32_t ink,int alpha){
    if(id<0 || id>=count)return;
    Surface *s=surfaces+id;
    s->surveyed=0;
    int a=(ink>>24)*alpha/255, l=max(0,x), r=min(s->w,x+w), b=min(s->h,y+h), t=max(0,y);
    if(a==255 && l==0 && t==0 && r==s->w && b==s->h)s->opaque=1;
    for(int j=t;j<b;j++){
        uint32_t *row=s->pixels+j*s->w;
        if(a==255){for(int i=l;i<r;i++)row[i]=ink;}
        else for(int i=l;i<r;i++)row[i]=over(row[i],ink,a);
    }
}
void surface_blit(int id,int src,int sx,int sy,int sw,int sh,int x,int y,int w,int h,int alpha){
    if(id<0 || id>=count || src<0 || src>=count || !w || !h || sw<=0 || sh<=0)return;
    Surface *d=surfaces+id,*s=surfaces+src;
    int left=w>0?x:x+w, top=h>0?y:y+h, l=max(0,left), t=max(0,top), r=min(d->w,left+abs(w)), b=min(d->h,top+abs(h));
    if(l>=r || t>=b)return;
    d->surveyed=0;
    if(!s->surveyed){
        s->opaque=1;
        for(int i=0;i<s->w*s->h;i++)if(s->pixels[i]>>24!=255){s->opaque=0;break;}
        s->surveyed=1;
    }
    if(w==sw && h==sh && s->opaque && alpha==255 && sx>=0 && sy>=0 && sx+sw<=s->w && sy+sh<=s->h){
        for(int j=t;j<b;j++)memcpy(d->pixels+j*d->w+l,s->pixels+(sy+j-top)*s->w+sx+l-left,(size_t)(r-l)*4);
        return;
    }
    // Combat usually draws a cel at its authored size. Keep division out of the hot loop.
    if(abs(w)==sw && h==sh && alpha==255 && sx>=0 && sx+sw<=s->w && sy>=0 && sy+sh<=s->h){
        int stride=w>0?1:-1, first=sx+(w>0?l-left:x-1-l);
        for(int j=t;j<b;j++){
            uint32_t *row=d->pixels+j*d->w, *source=s->pixels+(sy+j-top)*s->w+first;
            for(int i=l;i<r;i++,source+=stride){
                uint32_t color=*source; unsigned a=color>>24;
                if(a==255)row[i]=color;
                else if(a)row[i]=over(row[i],color,a);
            }
        }
        return;
    }
    for(int j=t;j<b;j++){
        int v=sy+(h>0?j-top:y-1-j)*sh/abs(h); if(v<0 || v>=s->h)continue;
        uint32_t *row=d->pixels+j*d->w,*source=s->pixels+v*s->w;
        for(int i=l;i<r;i++){
            int u=sx+(w>0?i-left:x-1-i)*sw/abs(w); if(u<0 || u>=s->w)continue;
            uint32_t color=source[u]; unsigned a=color>>24;
            if(a==255 && alpha==255)row[i]=color;
            else if(a)row[i]=over(row[i],color,a*alpha/255);
        }
    }
}
