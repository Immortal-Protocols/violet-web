/* Same split-nib algorithm and random stream as ink.js. Batching a polyline
   keeps thousands of JS path calls out of the per-frame HUD draw. */
#include <math.h>
#define NIB_MAX 2048
static float nib_path[NIB_MAX*6+4];
static inline double jitter(uint32_t *seed,double scale){
    *seed=*seed*1664525u+1013904223u;
    return ((double)*seed/2147483648.-1.)*scale;
}
static JSValue js_brush(JSContext *c,JSValueConst self,int argc,JSValueConst *argv){
    if(argc<9)return JS_NewInt32(c,1);
    uint32_t seed=arg_u(c,argv[8]);
    int id=arg_i(c,argv[0]),len=arg_i(c,argv[2]),alpha=arg_i(c,argv[6]);
    size_t bytes=0;
    const double *a=(const double *)JS_GetArrayBuffer(c,&bytes,argv[1]);
    const float *matrix=get_mat6(c,argv[3]);
    if(!a||len<4||(len&1)||len>2048||(size_t)len*sizeof(double)>bytes)return JS_NewUint32(c,seed);
    uint32_t color=arg_u(c,argv[4]);
    double width=arg_f(c,argv[5]),fuzz=arg_f(c,argv[7]),d=0.;
    for(int i=0;i<len-2;i+=2){
        double dx=a[i+2]-a[i],dy=a[i+3]-a[i+1];
        d+=sqrt(dx*dx+dy*dy);
    }
    if(!(d>0 && d<20000))return JS_NewUint32(c,seed);
    int count=0;
    float *path=nib_path;
    double pos=0;
    for(int i=0;i<len-2;i+=2){
        double x=a[i],y=a[i+1],dx=a[i+2]-x,dy=a[i+3]-y;
        double dist=sqrt(dx*dx+dy*dy);if(dist==0)dist=.1;
        int steps=(int)ceil(dist/(width>4?6.:10.));
        for(int j=0;j<steps;j++){
            double t=(double)j/steps,m=(pos+t*dist)/d;
            double z=width*(.14+.39*sin((.06+.94*m)*3.141592653589793))*(1.+jitter(&seed,.28));
            double q=x+dx*t+jitter(&seed,fuzz);
            double r=y+dy*t+jitter(&seed,fuzz);
            double nx=dy*z/dist,ny=-dx*z/dist;
            if(count>=NIB_MAX)continue;
            int at=count*3,back=(2*NIB_MAX-count)*3;
            path[at]=count?INK_CMD_LINE:INK_CMD_MOVE;
            path[at+1]=(float)(q+nx);path[at+2]=(float)(r+ny);
            path[back]=INK_CMD_LINE;path[back+1]=(float)(q-nx);path[back+2]=(float)(r-ny);
            count++;
        }
        pos+=dist;
    }
    int out=count*3;
    path[out++]=INK_CMD_LINE;path[out++]=(float)a[len-2];path[out++]=(float)a[len-1];
    memmove(path+out,path+(2*NIB_MAX+1-count)*3,(size_t)count*3*sizeof(float));
    out+=count*3;path[out++]=INK_CMD_CLOSE;
    if(alpha>0)ink_path_fill(id,path,out,matrix,color,-1,INK_FILL_NONZERO,alpha,INK_COMP_SRC_OVER);
    return JS_NewUint32(c,seed);
}
