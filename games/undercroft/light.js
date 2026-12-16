// Light the face, bare arms and linen with the same lamps and shadows as the room.
export const portraitLight = `
vec3 cornea(vec3 coords){
 // The moving lid occludes a stationary iris. Radial fibres change
 // density toward the pupil and break up the outer limbal ring.
 vec2 v=coords.xy/16.18;
 float r=length(v),a=atan(v.y,v.x);
 vec2 dir=v/max(.002,r);
 float radial=n(vec3(dir*14.,r*2.))-.5;
 float rays=n(vec3(dir*31.,r*5.))-.5;
 float cloud=fb(vec3(v*7.,-1.))-.5;
 float k=radial*.54+rays*.43+cloud*.66;
 float iris=1.-smoothstep(.945,1.035,r);
 float pupil=1.-smoothstep(.327,.419,r+.085*k);
 vec3 ring=mix(vec3(.113,.119,.161),vec3(.371,.463,.514),.45+.21*v.y+.93*k);
 ring=mix(ring,vec3(.306,.285,.185),.6*(1.-smoothstep(.39,.594,r-.15*k)));
 ring*=.494+.56*(1.-smoothstep(.776,.99,r+.092*k));
 ring=mix(ring,vec3(.032,.046,.053),pupil);
 vec3 white=mix(vec3(.629,.631,.665),vec3(.49,.318,.327),smoothstep(1.12,2.03,r));
 float top=smoothstep(.006,.347,coords.z);
 vec3 col=mix(white,ring,iris);
 return col*(.375+.692*top)*(1.-.113*smoothstep(.843,1.,coords.z));
}

vec3 performer(vec3 norm,vec3 eye) {
 // Dark wool, skin and linen share a lighting ramp. Distinguish
 // the watchman's rougher dye from the bright flax of the dress.
 float watch=step(19.5,id);
 float skin=float(id<12.5 || abs(id-20.)<.5);
 float linen=float(abs(id-14.)<.5 || abs(id-21.)<.5),glass=float(abs(id-16.)<.5);
 float facing=clamp(dot(norm,eye),0.,1.);
 float rim=pow(1.-facing,2.);
 vec3 c=base;
 // Pigment is sampled in bind space. A texel moves with the garment.
 vec3 q=(floor(local*68.)+.5)/68.;
 float dye=n(q*21.)-.5, warp=n(q*68.)-.5;
 if(id>18.5 && watch<.5)return c;
 if(id>17.5 && watch<.5){
  float burnish=dot(norm,normalize(vec3(-.41,.68,.64)));
  return c*(.9+.29*burnish+.27*dye+.132*warp)+vec3(.17,.104,.034)*max(burnish,0.);
 }
 if(glass>.5)c=cornea(vec3(base.x,240.-local.y/.000455252-261.45,base.z));
 c*=1.+(.135*dye+.065*warp)*(.61+.39*linen);
 if(watch>.5){
   float panel=fb(floor(local*41.)/3.5)-.48;
   c*=1.+linen*(.31*panel+.077*warp);
 }
 float hemi=clamp(.61+.39*norm.y,0.,1.);
 float edge=max(0.,dot(normalize(vec3(-.64,.56,-.52)),norm));
 float fill=mix(.344,.208,night)+linen*.087;
 fill=mix(fill,.067+.039*linen+.039*night+.084*intro,dungeon);
 vec3 light=vec3(1.,.971,.934)*fill*(.735+.318*hemi+.174*edge);
 light+=mix(1.,.138,dungeon)*vec3(.119,.071,.046)*(skin+.36*linen)*(1.-norm.y);
 vec3 spec=vec3(.092,.076,.051)*rim*(.335+edge)+skin*.021;
 spec*=mix(1.,.257,dungeon);
 float close=1.-smoothstep(.74,5.6,length(feet[0].xz-p.xz));
 spec+=vec3(.051,.041,.037)*watch*close*(.21+.79*night)*(.49+edge+.73*rim);
 for(int i=0;i<8;i++){
   if(lamp[i].w<.0001)continue;
   vec3 delta=lamp[i].xyz-p;
   float r=length(delta);
   vec3 l=delta/r;
   if(r>=radius[i])continue;
   float strength=lamp[i].w*falloff(i,r)/(.41+.04*dungeon+r*r)*(i==1?.206+.079*dungeon:min(1.,.69+.16*r));
   if(intro>.5&&lamp[i].z<-3.4)strength*=.58+1.54*aperture(p,.015);
   float nd=dot(norm,l);
   float diff=max(0.,(nd+.17)/1.17),oc=1.;
   if(i==0)oc=shadow(sh1,delta,.012+.005*r+.014*(1.-diff));
   if(i==1)oc=shadow(sh2,delta,.015+.006*r);
   if(i==2)oc=shadow(sh3,delta,.017+.008*r);
   float reflected=(.042+.068*dungeon)*min(1.,strength)*mix(1.,.42+.58*oc,dungeon);
   // A low lantern lights the side of the cowl and bounces from
   // the stone below. Keep this response local to its actual radius.
   if(watch>.5){
     float near=falloff(i,r)*min(1.,lamp[i].w/(.85+.56*r*r));
     float bounce=(.16+.24*hemi+.15*edge)*(.35+.65*oc);
     float lift=near*(bounce + (.17+.32*rim)*max(0.,nd+.36));
     light+=hue[i]*lift;
     spec+=vec3(1.,.633,.42)*near*(.013+.047*rim+.031*edge)*(.59+.41*oc);
   }
   float key=oc*diff*strength;
   // Warm back-scatter in the flax, with a narrow incandescent edge on
   // the folds and the contour of the shoulders facing away from us.
   float back=max(0.,-dot(l,eye));
   float wrap=smoothstep(.26,.98,back)*smoothstep(.45,.99,1.-facing);
   float edgeLight=wrap*min(strength,1.6)*(.16+.84*oc);
   light+=hue[i]*(key+reflected+edgeLight*.74);
   float shine=pow(max(0.,dot(normalize(eye+l),norm)),22.);
   spec+=hue[i]*(.083*min(1.,strength)*oc*shine+edgeLight*(.44+.47*linen));
 }
 float steps=31.+dungeon*32.;light=floor(light*steps+.5)/steps;
 vec3 col=c*light+spec;
 col+=mix(1.,.27,dungeon)*skin*vec3(.11,.061,.034)*smoothstep(-.68,.23,norm.y)*rim;
 if(glass>.5)col+=vec3(.76,.66,.45)*(1.-smoothstep(.8,4.2,length(base.xy-vec2(3.,-2.8))));
 return col;
}`
