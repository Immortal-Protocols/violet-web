// Reconstruct the surface front to back. Adjacent samples bound a vertical
// span, with an independent depth for every visible grain of sand.
static float swell(float x,float z){
 float h=0;if(mode==DEAD)return 0;
 if(life>0&&absf(z-lure.z)<10){
  float d=len(x-lure.x,z-lure.z);
  h+=.11f*maxf(0,1-d*.11f)*sine(d*4+life*22);
 }
 if(beast.alpha>0&&absf(z-beast.p.z)<22){
  float dx=x-beast.p.x,dz=z-beast.p.z;
  float a=dx*beast.dir.x+dz*beast.dir.z;
  float b=dx*beast.dir.z-dz*beast.dir.x;
  float d=len(a<0?a*.27f:a,b);
  float submergence=beast.state==BREACH?ss(.33f,0,beast.age):1;
  h+=beast.alpha*submergence*(1.6f*ss(5,0,d)+.2f*sine(d*2-time*8)*ss(8,2,d))*ss(-20,-5,a);
 }
 if(beast.state==BREACH&&beast.age<1.48f){
  float d=len(x-impact.x,z-impact.z);
  float trail=hitRadius+21*(beast.age-.074f)-d;
  float front=ss(-1.35f,0,trail)*ss(5,0,trail)*ss(hitRadius+12,hitRadius,d);
  h+=front*(.39f+.24f*cs(2.5f*trail));
  // The high crown stays inside the mouth. Wider oscillations travel
  // through the surrounding sand, dissipating at the edge of the wake.
  float amplitude=.76f*ss(6.71f,3.5f,d)+.195f*ss(14,5,d);
  h+=ss(1.45f,.2f,beast.age)*amplitude*(sine(d*2.31f-beast.age*13)+1);
 }
 return h;
}
static int lastY[MAXW];
// Sample the broken surface at the depth of the visible grain. Even
// the closest ledge keeps its hairline fissures as the camera tilts.
static float ledge(float x,float z){
 float skew=x+.36f*z;
 float g=noise(skew*1.53f,z*3.42f);
 float n=noise(skew*5.1f,z*9.2f+.76f*g);
 float f=noise(skew*1.83f+29,z*1.84f);
 float trough=absf(f+.16f*(n-.5f)+.12f*g-.46f);
 float l=17+24*fl(g*4)*.25f+24*fl(n*4)*.25f;
 l+=20*ss(.7f,1,g);
 if(trough<.035f||n<.164f)l*=.31f;
 else if(trough<.069f&&f>.38f)l+=22;
 if(g<.32f)l*=.67f;
 return l;
}
static void ground(void){
 for(int x=0;x<W;x++)lastY[x]=H;
 float z=mix(1.35f,.42f,portraitMix());
 float minZ=depthOf(hero.p);
 float angle=.64f-.235f*paleDay+.13f*amberLight;
 float dirX=cs(angle),dirZ=sine(angle);
 float reach=4-day*1.8f+paleDay*.76f;
 while(z<195){
  float step=.023f+z*(z<12?.006f:z<33?.009f:.011f);
#ifdef PHONE
  step*=1.28f;
#endif
  float s=z/F, inv=1/s;
  float z0=cam.z+ca*z+sa*mid*s;
  float u=cam.x+OX+sa*z-ca*mid*s;
  float dxRay=s*ca,dzRay=s*sa;
  float mist=.62f*ss(3,178,z)+.23f*ss(2,55,z);
  float far=ss(26,92,z);
  float near=ss(25,4,z);
  for(int x=0;x<W;x++,u+=dxRay,z0-=dzRay){
   float iz=clamp(z0+OZ,1,MZ-3),tz=iz-(int)iz;
   int row=(int)iz*MX;
   int mutable=(beast.state==BREACH&&absf(z0-impact.z)<18)||(life>0&&absf(z0-lure.z)<11)||(beast.alpha>0&&absf(z0-beast.p.z)<22);
   if(u<1||u>MX-3)continue;
   int i=row+(int)u;float tx=u-(int)u;
   float *a=elev+i;
   float h=mix(mix(a[0],a[1],tx),mix(a[MX],a[MX+1],tx),tz);
   float x0=u-OX;
   float rise=mutable?swell(x0,z0):0;
   int y=fl(hor+inv*(cam.y-h-rise));
   if(y>=lastY[x])continue;
   y=maxf(0,y);
   float dx=mix(a[1]-a[-1],a[2]-a[0],tx),dz=mix(a[MX]-a[-MX],a[2*MX]-a[0],tz);
   dx=mix(dx,mix(a[MX+1]-a[MX-1],a[MX+2]-a[MX],tx),tz);
   dz=mix(dz,mix(a[MX+1]-a[1-MX],a[2*MX+1]-a[1],tz),tx);
   float slope=-dx*.8f-dz*.6f;
   if(mutable&&rise!=0)slope+=(rise-swell(x0+.3f,z0+.2f))*3;
   // A sheltered slip face has warm bounce light. The windward side
   // picks up long scoops of gold and a fine lip along the crest.
   float shadow=mix(mix(occluded[i],occluded[i+1],tx),mix(occluded[i+MX],occluded[i+MX+1],tx),tz)/255;

   float curvature=mix(mix(curve[i],curve[i+1],tx),mix(curve[i+MX],curve[i+MX+1],tx),tz)*(1.f/255);
   float exposed=ss(-.24f,.06f,slope);
   float face=ss(-.046f,.073f,slope-.113f*shadow);
   float l=36+22*slope+10*exposed+35*face+15*ss(.05f,.68f,slope);
   l+=clamp(2.43f*h,-9,11);
   l-=shadow*(12+23*face)*(1-.41f*day);
   float lip=ss(.11f,.60f,curvature)*(1-shadow*.84f);
   l+=lip*(19+8*(1-face))*(1-.35f*far);
   if(lip>.28f&&z<54&&wind>.13f){
    float crest=sine(2.25f*x0+.88f*z0-drift*1.86f)+.42f*sine(4.9f*x0+1.7f*z0-drift*4.7f);
    l+=ss(.15f,1.33f,crest)*lip*minf(1,absf(airX)*.21f)*13;
   }
   float bed=0;
   U grain=hash((int)(u*21)+(int)(iz*23)*15551);
   float speck=((int)(grain>>26)-32)*.035f;
   if(z<44){
    // The same wind vector gradually bends round the ridge. Group
    // the ripple crests, with a lee edge and a sunward bevel.
    float trail=sine(x0*1.78f+z0*.88f+h*2.1f);
    float wave=11.7f*x0+6.9f*z0+3.2f*sine(1.82f*z0-.63f*x0)+2.33f*trail+h*4.1f;
    float r=sine(wave);
    float dune=ss(-.3f,.84f,trail+.46f*sine(.67f*z0-x0*1.1f));
    float relief=(.08f+.92f*dune)*near*ss(.04f,.42f,absf(slope)+.1f);
    float ripple=ss(.45f,.95f,r)*(cs(wave)>.05f?19:-16);
    bed=relief*(ripple+3.5f*r)+2*trail*near;
    float grainLight=(grain&255)<3?15:0;
    // Glints gather in the shallow furrows and die away toward the horizon.
    float pack=ss(-.38f,.6f,cs(x0*.41f+z0*.93f+trail*.31f));
    l+=bed+pack*(speck*1.4f+grainLight)*near;
    if (trail>.82f&&r>.58f&&pack>.68f)l+=6*near;

   }
   l=mix(l,73,.091f*day);
   float hard=mix(mix(solid[i],solid[i+1],tx),mix(solid[i+MX],solid[i+MX+1],tx),tz);
   float bank=hard;
   if(hard>24&&hard<244&&z<42)bank+=64*(noise(x0*2.1f,z0*4.6f)-.5f)+bed*2;
   int isrock=bank>126;
   float piece=0;
   if(isrock){
    piece=ledge(x0,z0);
    l=piece+39*slope+speck*2+21*ss(240,126,bank);
   }else l-=ss(58,126,bank)*19;
   // Directional contact shadow.
   float px=hero.p.x-x0,pz=hero.p.z-z0;
   if(absf(z-minZ)<5&&absf(px)<6&&hero.ride<.1f){
    float along=dirX*px+dirZ*pz,across=px*dirZ-dirX*pz;
    float strength=ss(.66f,.16f,len(px,pz));
    float width=.18f+.15f*ss(.2f,3,along)+.09f*sine(4*along);
    strength=maxf(strength,ss(width+.14f,width,absf(across))*ss(-.28f,.1f,along)*ss(reach,reach-.66f,along));
    l=mix(l,isrock?2:8,strength*(.91f-.52f*storm));
   }
   if(shade[i]||shade[i+MX]||shade[i+1]||shade[i+MX+1]){
    float q=mix(mix(shade[i],shade[i+1],tx),mix(shade[i+MX],shade[i+MX+1],tx),tz);
    l-=q*(.152f-day*.047f);
   }
   // Broad moving shadow under the rising body.
   if(!isrock&&beast.state==BREACH&&absf(z0-impact.z)<25){
    float extent=minf(1.69f,beast.age)*8.76f;
    float sx=impact.x-x0,sz=impact.z-z0;
    float along=clamp(-(sx*strikeDir.x+sz*strikeDir.z),0,extent);
    float h=2+3.88f*sine(along*.19f);
    float cx=sx+strikeDir.x*along-.81f*h,cz=sz+strikeDir.z*along-.59f*h;
    l=mix(l,12,.69f*ss(6.5f,2,len(cx,cz))*ss(0,.32f,beast.age));
   }
   U c=(isrock?rock:sand)[(int)clamp(l,0,127)];
   float veil=mist*airDepth+paleDay*.26f*ss(4,33,z);
   if(paleDay>.001f&&z>5){
    // Powder shears across the ridge, staying close to the sand.
    float belt=ss(.32f,.79f,noise((x0-blownX*.7f)*.12f,z0*.47f+h*.53f));
    veil+=paleDay*ss(5,20,z)*(.045f+.135f*belt);
   }
   if(z>26){
    float valley=ss(21,0,h);
    veil+=far*(.04f+.095f*valley)+.078f*ss(55,110,z);
   }
   c=tint(c,fog,fl(veil*20)/20);
   // Pick out the upper edge of the exposed windward lip.
   if(!isrock&&y>0&&y<lastY[x]&&z>8&&shadow<.68f&&curvature>.12f){
    U rim=tint(sand[124],fog,veil);
    float b=ss(.12f,.66f,curvature)*(.4f+.6f*exposed);
    c=tint(c,rim,.17f*b);
   }
   int stop=lastY[x];
   for(int j=y;j<stop;j++){
    int k=x+j*W;
    float delta=step*(float)(j-y)/(stop-y);
    dep[k]=z-delta;
    if(isrock&&j>y&&z<9&&stop>y+2){
     float xx=x0-delta*(sa+ca*(x-mid)/F),zz=z0-delta*(ca-sa*(x-mid)/F);
     float split=ledge(xx,zz);
     float flake=randf((int)fl(xx*48)+(int)fl(zz*52)*2357);
     pix[k]=rock[(int)clamp(l+(split-piece)*minf(1,l*.038f)+(flake-.5f)*4,0,127)];
    }else pix[k]=c;
   }
   lastY[x]=y;
  }
  z+=step;
 }
}
