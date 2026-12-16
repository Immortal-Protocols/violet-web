// Sunlit line-and-wash renderer. The fields are evaluated on the actual
// surfaces. A final depth pass inks silhouettes including moving shadows.
export const vertex = `
attribute vec3 tint;
attribute float kind;
varying vec3 pos,base,obj;
varying vec2 st;
varying float mode;
uniform vec3 centre;
uniform float time;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 #ifdef USE_INSTANCING
 p=modelMatrix*instanceMatrix*vec4(position,1.);
 #endif
 if(kind==72.||kind==73.||kind==74.){
   float u=uv.x;float tick=floor(time*16.)*.0625;
   float w=tick*10.3+modelMatrix[3].x*.01;
   p.xz+=u*(.14*sin(w-u*9.+uv.y*.93)+.047*sin(w*1.49-u*16.3))*vec2(.86,.6);
   p.y+=u*(.123*sin(w*.817-u*5.82)+.047*cos(w+uv.y*2.-u*13.));
 }
 if(kind==75.){
   float a=fract(uv.x+floor(time*13.)/13.*.142+floor(uv.y*.01)*.16);
   float r=(.707+3.683*a)*(1.-smoothstep(.73,1.,a));
   float altitude=mod(floor(uv.y*.1),10.)*.62831853;
   float az=mod(uv.y,10.)*.78539816;
   vec3 ball=vec3(sin(altitude)*cos(az),cos(altitude),sin(altitude)*sin(az));
   p.xyz+=vec3(a*a*12.01+a*5.56+.413*sin(uv.x*20.4),a*13.6,a*1.17);
   p.xyz+=vec3(.34*sin(uv.x*45.72),.31*cos(uv.x*35.7),.37*cos(uv.x*21.4))*r;
   p.xyz+=ball*(r-.775);
   st=vec2(a,r);
 }
 if(kind==63.){
   float r=length(position.xz);
   vec2 xz=p.xz;
   float s=sin(xz.x*.037+xz.y*.013+1.8)*.53+cos(xz.y*.046-xz.x*.023)*.38+
     sin(xz.x*.076+xz.y*.061)*.09;
   p.y+=s*min(22.,.096*r);
 }
 if(kind==60.||kind==61.||kind==67.||kind==74.){
   float d=length(p.xz-centre.xz);
   p.y=(p.y+.31)*(1.-smoothstep(44.,79.,d))-.31;
 }
 if(kind==64.||kind==73.||kind==75.){
   float d=length(p.xz-centre.xz);
   p.y=(p.y+4.)*smoothstep(45.,81.,d)-4.;
 }
 pos=p.xyz;obj=position;base=tint;mode=kind;if(kind!=75.)st=uv;
 gl_Position=projectionMatrix*viewMatrix*p;
}`

export const wash = `
precision highp sampler3D;
uniform sampler3D salt;
uniform highp sampler2DShadow depth;
uniform mat4 lightVP;
uniform vec3 centre,sun;
uniform float time,brake,evening,twilight,gale;
uniform vec4 flare,strike,blast,reply;
varying vec3 pos,base,obj;
varying vec2 st;
varying float mode;
#ifdef CUTAWAY
uniform float cover;
uniform sampler2D streetView;
#endif
float inkNoise(vec3 p){return texture(salt,p/64.).r-.5;}
vec2 hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.xx+p3.yz)*p3.zy);
}
vec3 day(vec3 a,vec3 b,vec3 c){return mix(mix(a,b,evening),c,twilight);}
float occlusion(vec3 p){
 vec4 q=lightVP*vec4(p,1.);
 vec3 v=q.xyz*.5+.5;
 if(any(greaterThan(abs(v.xy-.5),vec2(.499))))return 1.;
 return texture(depth,vec3(v.xy,v.z-.00043));
}
vec3 storm(vec3 dir,vec3 skyColor){
 // Each wind column is anchored to a bearing in the desert. The turbulent
 // outer bands move slower than the bright inner wall.
 float tick=floor(time*18.)/18.;
 float y=max(dir.y,0.);
 vec3 p=dir*vec3(9.,17.,9.)+vec3(.13*tick,-.43*tick,.005*tick);
 float cloud=inkNoise(p)+.591*inkNoise(p*2.54)+.184*inkNoise(p*5.2);
 float crown=cloud*.063+y-.163+.043*sin(dir.z*5.2+tick*.31);
 float rim=smoothstep(-.013,.018,crown);
 vec3 front=mix(vec3(.944,.471,.158),vec3(.602,.216,.108),smoothstep(.005,.225,y));
 front+=.094*cloud+.055*smoothstep(.08,.178,cloud);
 vec3 lid=mix(vec3(.524,.219,.159),vec3(.312,.179,.181),smoothstep(-.38,.42,cloud));
 lid+=vec3(.244,.128,.041)*(1.-smoothstep(.015,.08,crown));
 vec3 weather=mix(front,lid,rim);
 float lane=sin(atan(dir.x,dir.z)*5.+tick*.22+y*2.24+.056*sin(y*39.+time*.82));
 float twist=inkNoise(vec3(lane*5.+tick*.76,y*91.-tick*1.22,tick*.4));
 float width=.041+2.61*pow(smoothstep(.017,.31,y),2.4)*.278;
 float field=abs(lane+twist*.072+cloud*.088)-width;
 float fringe=1.-smoothstep(.0,.075,field);
 float core=1.-smoothstep(-.11,.036,field);
 vec3 dust=mix(vec3(.82,.366,.128),vec3(.264,.121,.093),.18+.69*core);
 dust+=vec3(.12,.068,.047)*twist+vec3(.127,.061,.026)*smoothstep(.02,.148,twist);
 weather=mix(weather,dust,fringe*(1.-smoothstep(.131,.238,y)));
 weather+=vec3(.271,.119,.053)*exp(-max(y,.0)*20.);
 return mix(skyColor,weather,gale*.965);
}
vec3 sky(vec3 dir){
 float u=clamp(dir.y,0.,1.);
 vec3 lo=day(vec3(1.,.853,.574),vec3(1.,.675,.319),vec3(.996,.646,.546));
 vec3 hi=day(vec3(.206,.701,.788),vec3(.894,.265,.13),vec3(.288,.313,.499));
 vec3 c=mix(lo,hi,smoothstep(-.035,.225,u)*.86+.14);
 float wash=inkNoise(dir*vec3(7.,39.,10.))+.43*inkNoise(dir*vec3(16.,112.,17.));
 c+=vec3(.039,.032,.022)*wash;
 float squall=inkNoise(dir*vec3(8.,71.,8.)+vec3(.047*time,0.,0.))*.329+.15*inkNoise(dir*vec3(14.,103.,14.));
 c=mix(c,vec3(.978,.595,.323),smoothstep(.25,.42,squall+.083)*(1.-smoothstep(.062,.265,u))*.66);
 float d=length(dir-sun);
 float r=.043+.023*twilight;
 vec3 face=day(vec3(1.,.982,.86),vec3(1.,.913,.78),vec3(1.,.44,.51));
 c+=vec3(.21,.136,.057)*exp(-d*9.)*(1.-twilight*.9);
 c=mix(c,vec3(.28,.17,.23),twilight*(1.-smoothstep(r,r+.0027,d)));
 c=mix(c,face,1.-smoothstep(r-.001,r+.001,d));
 vec3 along=normalize(vec3(.86,.47,.25));
 float flare=0.;
 for(int i=0;i<4;i++){
   float f=float(i);
   float g=length(dir-normalize(sun+along*(f<1.?-.051:.044+f*.023)));
   flare+=exp(-g*g*(f==2.?30618.:4829.))*.159;
 }
 c+=vec3(.88,.786,.55)*flare*evening;

 if(gale>.001)c=storm(dir,c);
 // Fine floating points and occasional white-edged motes in the distance.
 vec2 a=vec2(atan(dir.x,dir.z),dir.y)*32.+vec2(1.,-.151)*gale*sin(time*.23)*3.;
 vec2 rnd=hash(floor(a));
 float k=length(fract(a)-.73*rnd-.135);
 float dotR=.022+.041*pow(rnd.y,4.);
 float aa=min(.045,length(fwidth(a))*.42);
 if(rnd.x<.164) c=mix(c,mix(vec3(.19,.18,.22),vec3(1.),1.-smoothstep(.0,dotR*.63,k)),(1.-smoothstep(dotR-aa,dotR+aa,k))*.77);
 return c;
}
float scuff(vec2 p,float width){
 vec2 q=vec2(p.x*1.7,p.y*.82);
 vec2 h=hash(floor(q));
 vec2 xy=fract(q)-(.57*h+.215);
 xy.x+=xy.y*.57;
 float edge=abs(xy.x)+abs(xy.y)*.12;
 return (1.-smoothstep(.004,.034+width,edge))*(1.-smoothstep(.04,.21*h.y+.05,abs(xy.y)))*step(.73,h.x);
}
void main(){
 int k=int(mode+.5);
 vec3 toEye=cameraPosition-pos;
 float d=length(toEye);
 vec3 eye=toEye/d;
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 if(dot(n,eye)<0.)n=-n;
 if(k==69){gl_FragColor=vec4(sky(-eye),.99);return;}
 float bright=dot(n,normalize(vec3(-.66,.92,-.57)));
 float lit=smoothstep(-.09,.14,bright);
 float shade=occlusion(pos+n*.036);
 float h=length(centre.xz-pos.xz);
 float faraway=smoothstep(28.,125.,d);
 float grain=inkNoise(pos*1.7)*.5+inkNoise(pos*.43)*.53;
 float gentle=inkNoise(pos*.063)*.84+inkNoise(pos*.16)*.33;
 vec3 c=base;
 float tag=.54;
 vec3 sunSand=day(vec3(.982,.681,.351),vec3(.978,.579,.288),vec3(.458,.579,.591));
 vec3 coldSand=day(vec3(.639,.342,.237),vec3(.582,.281,.239),vec3(.175,.258,.329));
 if(k==1 || k==59 || k==62 || k==63){
    tag=.11;
    vec2 p=pos.xz;
    float stain=gentle*.083+grain*.023;
    vec3 warm=sunSand;
    if(k==63){
      warm+=vec3(.045,.055,.076)*(base.r-.5)*3.;
      warm-=vec3(.041,.044,.047)*(1.-smoothstep(.56,.63,bright));
      tag=.32;
    }
    if(k==59){
      // Light ruts crossing a windblown track, tapering in and out in patches.
      float across=st.y+.081*inkNoise(pos*.78)+.32*inkNoise(pos*.16);
      float row=abs(abs(across)-.46);
      float wheel=abs(row-.145);
      float wash=smoothstep(.44,1.,abs(st.y));
      warm+=vec3(.035,.066,.074)*(1.-wash);
      stain-=(1.-smoothstep(.013,.062,wheel))*(.043+.062*(gentle+.28));
      stain-=.038*wash;
      stain-=.056*(1.-smoothstep(.004,.023,abs(abs(across)-.924)))*smoothstep(.1,.22,gentle+.21);
    }
    if(k==62){
      warm-=vec3(.023,.058,.08);
      float rim=pos.y+.017*inkNoise(pos*2.2);
      float hair=1.-smoothstep(.02,.052+fwidth(rim)*.62,abs(rim-.105));
      float lip=smoothstep(.12,.32,rim);
      stain-=.095*lip;
      stain-=.26*hair*smoothstep(.06,.26,gentle+grain+.18);
      stain-=.19*(1.-smoothstep(.005,.094,abs(fract((p.x+p.y*.59)*6.7+grain*.5)-.5)))*smoothstep(.085,.33,rim)*(1.-smoothstep(.36,.48,rim))*smoothstep(.06,.3,gentle+grain);
    }
    if(gale>.001){
     float vein=inkNoise(vec3(.108*p.x-time*.79,.733*p.y-.092*p.x+.15*grain,.064*time));
     warm=mix(warm,vec3(.964,.525,.183),.479*gale);
     if(k==59)warm+=gale*vec3(.041,.056,.048);
     stain+=gale*(.105*smoothstep(.17,.432,vein)-.021);
    }
    c=mix(coldSand,warm,smoothstep(.2,.67,shade))+stain;
    if(d<65.){
      // Seed the sand with fine graphite flecks and scratchy, short strokes.
      vec2 g=p*2.37;
      vec2 m=hash(floor(g));
      vec2 f=fract(g)-(.71*m+.145);
      f.y+=f.x*.28;
      float L=length(f*vec2(.67,1.3));
      float width=clamp(length(fwidth(g))*.37,.009,.078);
      float R=.026+.079*m.y*m.y;
      float dotty=1.-smoothstep(R-width,R+width,L);
      float clusters=smoothstep(.08,.45,inkNoise(pos*.57)+.08);
      float alpha=dotty*step(m.x,.079+clusters*.33);
      c=mix(c,vec3(.219,.14,.137),alpha*(1.-smoothstep(35.,76.,d))*.98);
      c-=scuff(p*1.36,width)*clusters*.36*(1.-smoothstep(26.,46.,d));
    }
 }else if(k==60||k==61||k==64){
   // Boulder planes, brushed lowlights, and broken hatching on the stone.
   tag=k==64?.34:.41;
   vec3 stone=base;
   float nudge=grain*.10+gentle*.14;
   float value=bright+nudge;
   float light=(.55+.17*smoothstep(-.25,.2,value)+.24*smoothstep(.19,.26,value)+.07*value);
   light*=.74+.26*smoothstep(.21,.55,shade);
   c=stone*light+vec3(.045,.023,.034)+vec3(.046,.049,.068)*(1.-lit);
   c+=vec3(.104,.034,.014)*exp(-max(pos.y,0.)*.58)+grain*.049;
   if(k==61)c+=mix(vec3(.092,.067,.065),vec3(0.),lit);
   vec2 q=vec2(obj.x-obj.z*.61,obj.y+.19*obj.z);
   vec2 hXY=q*(k==64?.32:1.);
   float tooth=inkNoise(obj*1.49);
   vec2 cut=hXY+vec2(.19*tooth,.072*grain);
   float h0=sin(cut.y*2.07+sin(cut.x*1.28)+tooth*.32)*.38+gentle;
   float brush=dot(cut,vec2(4.61,2.29))+.14*tooth;
   float nib=abs(fract(brush)-.5);
   float lightHatch=(1.-smoothstep(.023,.125,nib))*smoothstep(.126,.264,h0);
   float fringe=abs(fract(cut.y*.69+.194*sin(cut.x*1.64)+.054*tooth)-.5);
   float cleft=(1.-smoothstep(.004,.027,fringe))*smoothstep(.02,.28,inkNoise(obj*.38));
   c-=vec3(.3,.269,.24)*max(lightHatch,cleft)*(1.-smoothstep(.215,.8,length(fwidth(cut))));
   c+=vec3(.067,.042,.034)*h0;

   float scratch=scuff(q*1.9,.013);
   float hatch=abs(fract(4.6*(q.x+q.y*.39)+grain*.42)-.5);
   float stroke=(1.-smoothstep(.008,.094,hatch))*smoothstep(.164,.34,grain+gentle*.8);
   c-=vec3(.23,.204,.177)*max(stroke,scratch)*(1.-faraway);
   c=mix(c,c*vec3(.72,.81,.89)+.03,twilight);
 }else if(k==65||k==66){
   // The dust volumes meet along a soft internal line, with a crisp outer edge.
   tag=k==65?.73:.77;
   c=base*mix(.877,1.,smoothstep(-.47,-.36,bright))+grain*.016;
   c=mix(c,c*vec3(.93,.884,.749),twilight*.58);
 }else if(k==75){
   c=mix(base*(.83+.21*lit)+.056*grain,vec3(.93,.486,.316),smoothstep(.19,1.,st.x)*.78);
   tag=.37;
 }else if(k==67){
   c=base;tag=.23;
 }else{
   float key=lit*.38+.54+.11*max(0.,n.y);
   key*=.81+.19*smoothstep(.1,.69,shade);
   c=base*key+vec3(.022,.014,.018)+.011*grain;
   c+=vec3(.064,.038,.026)*max(0.,n.y)*lit;
   if(k==4||k==21||k==35)c=mix(vec3(.074,.105,.128),vec3(.431,.59,.59),smoothstep(.34,.4,n.y)*.68);
   if(k==3){
      vec2 p=n.y>.63?obj.xz:vec2(obj.x+obj.z,obj.y);
      vec2 uv=p*9.;float h=inkNoise(obj*14.);
      float f=abs(fract(dot(p,vec2(21.,32.))+.1*h)-.5);
      float stroke=(1.-smoothstep(.01,.12,f))*smoothstep(.22,.44,h*.46+inkNoise(obj*6.))*clamp(1.-d/20.,0.,1.);
      c-=.27*stroke;
      c+=vec3(.037,.026,.005)*inkNoise(obj*13.);
   }
   if(k==3||k==8){
     float dent=inkNoise(obj*5.31)+.53*inkNoise(obj*14.)+.27*inkNoise(obj*48.);
     float edge=smoothstep(.31,.439,dent+.124-.155*clamp(obj.y-.22,0.,1.));
     c=mix(c,vec3(.403,.174,.099)*key+vec3(.071,.04,.018),edge*.8);
     c+=vec3(.151,.104,.043)*smoothstep(.24,.45,-dent);
   }
   if(k==72||k==73||k==74)c=base*(.81+.29*lit)+.03;
   if(k==8)c=mix(c,vec3(.786,.742,.622),.52*smoothstep(.37,.50,n.y));
   if(k==12||k==29)c=vec3(.76+brake*.22,.125,.108);
   if(k==10||k==11){
      float beam=sin(time*24.)*(k==10?1.:-1.);
      c=(k==10?vec3(1.,.082,.039):vec3(.051,.518,1.))*mix(.47,1.28,step(.14,beam));
   }
   if(k==31||k==28||k==39)c=vec3(1.,.951,.792);
   if(k>=36&&k<=42)c=base*1.1;
   if(k==40||k==41||k==42){ c=base*1.18;tag=.89; }
   if(k==70)c=base*(.72+.33*lit)+grain*.031;
   c+=vec3(1.,.51,.115)*(.74*flare.w*exp(-2.1*length(pos-flare.xyz))+.4*blast.w*exp(-.95*length(pos-blast.xyz)));
 }
 // Distance washes out the pencil before the next section of desert arrives.
 vec3 haze=day(vec3(1.,.792,.559),vec3(1.,.674,.461),vec3(.645,.535,.551));
 float air=(k==63||k==64)?.05+.69*smoothstep(70.,421.,d):.36*faraway;
 c=mix(c,haze,air);
 if(gale>.001){
    c=mix(c,c*vec3(1.05,.819,.666),gale*.64);
    c=mix(c,vec3(.957,.446,.167),gale*smoothstep(23.,119.,d)*.719);
 }
 #ifdef CUTAWAY
 vec2 uv=gl_FragCoord.xy/vec2(textureSize(streetView,0));
 vec4 under=texture2D(streetView,uv);
 c=mix(under.rgb,c,cover);tag=mix(under.a,tag,cover);
 #endif
 gl_FragColor=vec4(clamp(c,0.,1.),tag);
}`

export const outline = `
varying vec2 v;
uniform sampler2D pic,zbuf;
uniform vec2 px;
uniform float time,impact;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float eyeDepth(vec2 u){
 float z=texture2D(zbuf,u).r;
 return .25*690./(690.-z*689.75);
}
float difference(vec3 a,vec3 b){
 vec3 d=abs(a-b);
 return max(d.x,max(d.y,d.z));
}
void main(){
 vec2 frag=gl_FragCoord.xy;
 float grain=hash(frag+floor(time*10.));
 float paper=hash(frag);
 float jitter=hash(floor(frag*.41)+floor(time*10.));
 float w=clamp(.00125/px.y,.79,1.85);
 vec2 p=v+px*(vec2(paper,grain)-.5)*.34*w;
 vec2 a=vec2(px.x,0.)*w*(.89+jitter*.33);
 vec2 b=vec2(0.,px.y)*w*(.89+paper*.25);
 vec4 mid=texture2D(pic,p), l=texture2D(pic,p-a),r=texture2D(pic,p+a),u=texture2D(pic,p+b),d=texture2D(pic,p-b);
 float z=eyeDepth(p);
 vec4 adj=vec4(eyeDepth(p-a),eyeDepth(p+a),eyeDepth(p+b),eyeDepth(p-b));
 vec4 side=adj-z;
 float delta=max(max(side.x,side.y),max(side.z,side.w))/z;
 float crest=max(abs(side.x+side.y),abs(side.z+side.w))/z;
 float c=max(max(difference(mid.rgb,l.rgb),difference(mid.rgb,r.rgb)),max(difference(mid.rgb,u.rgb),difference(mid.rgb,d.rgb)));
 float field=mid.a;
 float outline=smoothstep(.006,.046,delta)*smoothstep(.002,.018,crest);
 float seam=smoothstep(.0036,.016,crest)*smoothstep(.027,.16,c);
 float line=0.;
 if(z>62.) outline*=smoothstep(.068,.217,delta);
 if(field>.96){
  outline=0.;
 }else if(field>.82){
  outline*=.26;
  line=.43*smoothstep(.24,.68,c);
 }else if(field>.68){
  outline=smoothstep(.008,.027,delta)*smoothstep(.005,.021,crest);
  line=.35*smoothstep(.07,.16,c);
 }else if(field>.47){
  line=max(.86*seam,smoothstep(.153,.38,c)*.79);
 }else if(field>.28){
  line=max(.68*seam,smoothstep(.12,.36,c)*.49);
  outline*=mix(1.,.68,smoothstep(80.,360.,z));
 }else if(field>.17){
  line=seam*.43;
 }else{
  line=.26*smoothstep(.20,.35,c)*step(0.,side.y+side.x);
  outline=0.;
 }
 if(z>72.)line*=.55;
 float edge=max(outline,line)*(.98+.10*paper);
 vec3 brush=vec3(.095,.089,.118)+.062*mid.rgb;
 vec3 col=mid.rgb;
 col=mix(col,(u.rgb+d.rgb+l.rgb+r.rgb)*.25,.085);
 col=mix(col,min(col*.59,brush),clamp(edge,0.,1.));
 // Subtle dry paper response. Edges carry more tooth than open colour.
 col+=((paper-.5)*.056+(grain-.5)*.019)*(1.+edge);
 col+=impact*.033*vec3(1.,.31,.089);
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}`
