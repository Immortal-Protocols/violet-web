static void line3(V a,float h,V b,float h2,U color,float opacity,int width){
 float x=pxh(a,h),y=py(a,h),dx=pxh(b,h2)-x,dy=py(b,h2)-y;
 int count=max(absf(dx),absf(dy))+1;
 for(int i=0;i<=count;i++){
  float t=(float)i/count;int u=x+t*dx,v=y+t*dy;
  if(u<0||u>=W-width||v<0||v>=H-width)continue;
  if(h==.04f&&dep[v*W+u]>8600)continue;
  for(int j=0;j<width;j++)for(int m=0;m<width;m++){
   int idx=(v+j)*W+u+m;
   frame[idx]=blend(frame[idx],color,opacity);
  }
 }
}
// Two offset waves on the native pixel grid. The leading edge responds
// immediately. The fainter echo becomes visible as the finger lifts.
static void tapRipples(void){
 if(tapTime<=0||mode!=RUN||tracked)return;
 float age=TAP_TIME-tapTime,scale=clamp(zoom/(42.6f*CAMERA_SCALE),.88f,1.32f);
 float a=sat(age/.46f),b=sat((age-.09f)/.46f);
 float outer=scale*(22-17*sq(1-a)),inner=scale*(16-12*sq(1-b));
 float lead=1-ease(age,.057f,.46f);
 float echo=.88f*ease(age,.09f,.136f)*(1-ease(age,.18f,TAP_TIME));
 float width=(.88f-.32f*a)*scale,thin=(.77f-.26f*b)*scale;
 float pad=outer+2;
 int x0=max(0,tapX-pad),x1=min(W,tapX+pad+1);
 int y0=max(0,tapY-pad*.78f),y1=min(H,tapY+pad*.78f+1);
 for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++){
  int k=y*W+x;
  if(dep[k]!=surfaceDepth[k]||dep[k]<8000)continue;
  float r=root(sq(x+.5f-tapX)+sq((y+.5f-tapY)/.78f));
  float front=lead*sat(.5f+width-absf(r-outer));
  float back=echo*sat(.5f+thin-absf(r-inner));
  float cover=max(front,back);
  float edge=max(lead*sat(1.6f+width-absf(r-outer)),echo*sat(1.57f+thin-absf(r-inner)));
  if(edge>0)frame[k]=blend(frame[k],PEN,edge*.639f);
  if(cover>0)frame[k]=blend(frame[k],0xffffff,cover)&0xfcfcfc;
 }
}
// One native pixel of white at the silhouette, with partial coverage at
// diagonals. Never paint over the agent or over a nearer guard.
static void showSelection(void){
 if(!selected||selR<selL)return;
 U tag=(U)(selected+1)<<24;
 float strength=selectionStrength;
 int x0=max(0,selL-1),y0=max(0,selT-1),x1=min(W-1,selR+1),y1=min(H-1,selB+1);
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
  int k=y*W+x;
  if(albedo[k]==tag){
   U c=frame[k];
   U white=blend(tone(c,1.24f),0xffffff,.096f);
   frame[k]=blend(c,white,strength)&0xfcfcfc;
   continue;
  }
  if((albedo[k]>>24)>0&&(albedo[k]>>24)<13)continue;
  int l=x>0,r=x+1<W,t=y>0,b=y+1<H;
  int edge=(l&&albedo[k-1]==tag)||(r&&albedo[k+1]==tag)||
           (t&&albedo[k-W]==tag)||(b&&albedo[k+W]==tag);
  if(!edge&&!(t&&((l&&albedo[k-W-1]==tag)||(r&&albedo[k-W+1]==tag)))&&
            !(b&&((l&&albedo[k+W-1]==tag)||(r&&albedo[k+W+1]==tag))))continue;
  frame[k]=blend(frame[k],0xffffff,strength*(edge?1:.43f))&0xfcfcfc;
 }
}
