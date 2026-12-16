import { T, V, rng, sin, cos, max, min, clamp } from './shapes.js'
import { falloffStart } from './candle.js'
import { portraitLight } from './light.js'
const uniform = (value) => ({ value })
const noise = () => {
  const a = new Uint8Array(64 ** 3),
    r = rng(1200)
  for (let i = 0; i < a.length; i++) a[i] = r() * 256
  let t = new T.Data3DTexture(a, 64, 64, 64)
  t.format = T.RedFormat
  t.minFilter = t.magFilter = T.LinearFilter
  t.wrapR = t.wrapT = t.wrapS = T.RepeatWrapping
  t.needsUpdate = true
  return t
}
const field = `
precision highp sampler3D;
uniform sampler3D field;
uniform float time;
float n(vec3 p){return texture(field,p*.015625).r;}
// Eight small relief stamps. Read each row in two planes. The lower
// byte cuts a recess and the upper byte catches its chipped lip.
const int cuts[64]=int[64](
  0,12288,3120,540,12,0,0,0,
  0,0,16384,12352,3088,12,2,0,
  0,0,0,6144,24,0,0,0,
  0,0,6144,1048,12,24576,96,0,
  0,1024,6148,24600,96,0,0,0,
  0,0,7168,8220,48,0,0,0,
  0,8192,32,4128,2064,1032,4,0,
  0,0,0,0,0,0,0,0
);
float tooling(vec2 texel){
 vec2 tile=floor(texel/8.);
 ivec2 cell=ivec2(mod(texel,8.));
 float pick=n(vec3(tile,7.)+.5);
 if(pick>.71)return 0.;
 if(pick>.35)cell.x=7-cell.x;
 int row=cuts[8*int(floor(pick*9.8))+cell.y]>>cell.x;
 return .123*float((row>>8)&1)-.222*float(row&1);
}
float fb(vec3 p){return .54*n(p)+.27*n(p*2.07)+.13*n(p*4.19)+.06*n(p*8.6);}
`
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(41, 4 / 3, 0.05, 70)
camera.layers.enable(1)
const gl = new T.WebGLRenderer({
  canvas: document.querySelector('canvas'),
  antialias: false,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
const mobile = navigator.maxTouchPoints > 0
let W = 360,
  H = 270
gl.setSize(W, H, false)
gl.autoClear = true
// All fragments, including contours, moving fire, lettering and depth, live
// on this one raster. The browser only enlarges whole texels for display.
const rt = new T.WebGLRenderTarget(W, H, {
  magFilter: T.NearestFilter,
  minFilter: T.NearestFilter,
  generateMipmaps: false,
  type: gl.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
})
rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType)
const deformation = `
#include <skinning_pars_vertex>
mat4 deform(){
 #ifdef USE_SKINNING
 mat4 skin=getBoneMatrix(skinIndex.x)*skinWeight.x + getBoneMatrix(skinIndex.y)*skinWeight.y
           + getBoneMatrix(skinIndex.z)*skinWeight.z + getBoneMatrix(skinIndex.w)*skinWeight.w;
 return bindMatrixInverse*skin*bindMatrix;
 #else
 return mat4(1.);
 #endif
}
`
const depthM = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexShader: `
${deformation}
varying vec3 l;
void main(){vec4 wp=modelMatrix*deform()*vec4(position,1.); l=wp.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*wp;}`,
  fragmentShader: `varying vec3 l;void main(){gl_FragColor=vec4(length(l)/24.,0.,0.,1.);}`,
})
const cubes = (mobile ? [224, 192, 160] : [384, 320, 224]).map(
  (size) =>
    new T.CubeCamera(
      0.055,
      24,
      new T.WebGLCubeRenderTarget(size, {
        type: rt.texture.type,
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
      }),
    ),
)
const u = {
  field: uniform(noise()),
  time: uniform(0),
  lamp: uniform(Array.from({ length: 8 }, () => new T.Vector4())),
  hue: uniform(Array.from({ length: 8 }, () => V())),
  sh1: uniform(cubes[0].renderTarget.texture),
  sh2: uniform(cubes[1].renderTarget.texture),
  sh3: uniform(cubes[2].renderTarget.texture),
  night: uniform(0),
  dungeon: uniform(1),
  picked: uniform(0),
  selection: uniform(0),
  radius: uniform(new Float32Array(8)),
  intro: uniform(0),
  sky: uniform(0),
  mist: uniform(V(0.071, 0.043, 0.032)),
  feet: uniform(Array.from({ length: 12 }, () => V(50, 0, 50))),
}

export const material = new T.ShaderMaterial({
  uniforms: u,
  side: T.DoubleSide,
  vertexShader: `
${deformation}
attribute vec3 tint;
attribute float kind;
varying vec3 p,N,base,local;
varying float id;
void main(){
 vec3 pt=position;
 mat4 body=modelMatrix*deform();
 p=(body*vec4(pt,1.)).xyz;local=position;N=mat3(body)*normal;
 base=tint; id=kind;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
  fragmentShader:
    field +
    `
varying vec3 p,N,base,local; varying float id;
uniform vec4 lamp[8];uniform vec3 hue[8],mist,feet[12];uniform float sky;
uniform samplerCube sh1,sh2,sh3; uniform float intro,night,dungeon;
uniform float radius[8];
float falloff(int i,float distanceToLight) {
  float f=distanceToLight/radius[i];
  return 1.-smoothstep(${falloffStart},1.,f);
}
uniform float picked,selection;
vec4 actorColor(vec3 rgb,vec3 norm,vec3 eye){
  // Store coverage only for depth-tested surfaces of the current guard.
  // Reuse the exact skinning, cloth and light pass on every frame.
  if(picked<.5)return vec4(rgb,1.);
  float flash=smoothstep(.58,1.,selection);
  float rim=pow(1.-clamp(abs(dot(eye,norm)),0.,1.),2.);
  float luma=dot(rgb,vec3(.28,.62,.1));
  vec3 shaded=mix(rgb,vec3(luma),.21+.55*flash);
  return vec4(mix(shaded,vec3(1.),.065+.24*rim+flash*(.254+.15*rim)),0.);
}
// Integrate the shafts of the cell window from the visible surface to
// the camera. Sample in world coordinates so the light holds as we move.
float aperture(vec3 at,float blur) {
 vec2 win=at.xy+vec2(.318,.444)*(at.z+4.05)-vec2(.927,2.6);
 float frame=(1.-smoothstep(.48,.64+blur,abs(win.x)))*(1.-smoothstep(.724,.85+blur,abs(win.y)));
 float bars=smoothstep(.014,.052+blur,abs(fract(win.x/.226+.5)-.5)*.226);
 float crossbar=smoothstep(.015,.067+blur,abs(abs(win.y)-.51));
 return frame*mix(.144,1.,bars*crossbar);
}
float shadow(samplerCube s,vec3 d,float bias){
 float r=length(d)-bias;
 vec3 p=normalize(-d);
 vec3 u=normalize(cross(p,abs(p.y)<.92?vec3(0.,1.,0.):vec3(1.,0.,0.)));
 vec3 v=cross(p,u);
 float f=.0019+.00038*min(5.,r);
 float a=0.;
 for(int i=0;i<5;i++){
  float angle=float(i)*2.4;
  vec3 offset=(cos(angle)*u+sin(angle)*v)*f*sqrt(float(i)*.33);
  float z=textureCube(s,p+offset).r*24.;
  a+=smoothstep(-.014,.014,z-r);
 }
 return mix(.012,1.,a*.2);
}
${portraitLight}
void main(){
 vec3 norm=normalize(N);vec3 eye=normalize(cameraPosition-p);
 if(dot(norm,eye)<0.)norm=-norm;
 float d=length(cameraPosition-p);
 if(id>11.5){gl_FragColor=actorColor(performer(norm,eye),norm,eye);return;}
 if(id>10.5){
 vec3 v=-eye;
 float q=1.-smoothstep(.0,.55,v.y);
 float cloud=fb(v*vec3(6.,31.,7.)+vec3(time*.073,0.,0.));
 float sun=length(v-normalize(vec3(-.089,.154,-1.)));
 vec3 dusk=mix(vec3(.216,.143,.112),vec3(1.03,.64,.371),q)+.37*(cloud-.52);
 dusk+=vec3(.78,.59,.37)*exp(-sun*5.)+vec3(1.8)*(1.-smoothstep(.042,.045,sun));
 gl_FragColor=vec4(dusk,1.);return;
 }
 float body=step(2.5,id)*step(id,6.5);
 float metal=float(abs(id-2.)<.1||abs(id-5.)<.1);
 float stone=1.-step(.5,id)+step(9.5,id);
 if(id>9.5){
 vec3 v=cameraPosition-vec3(feet[0].x,.88,feet[0].z);
 vec3 h=cameraPosition-p;
 float k=dot(h,v)/dot(v,v);
 float s=length((h-v*k)*vec3(1.,.56,1.));
 float b=smoothstep(.36,.87,s);
 if(k<1.&&p.y>.36&&fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.5698)))>b)discard;
 }
 vec3 col=base;
 // Split stone has a material grid in world units. Veins and pits remain
 // at the same masonry coordinates through camera or resolution changes.
 float paving=stone*step(abs(p.y),.068)*step(.63,norm.y);
 float scale=body>.5?64.:mix(32.,24.,paving);
 vec3 q=(floor((body>.5?local:p)*scale)+.5)/scale;
 if(abs(id-1.)<.1)q.y*=.11;
 float large=fb(q*1.52);
 float grain=n(floor(q*scale)+.5);
 float speck=fb(q*11.);
 float patina=(speck-.5)*.944+(grain-.5)*.368+(large-.5)*.79;
 if(stone>.5){
  float stain=fb(q*vec3(3.8,.76,3.8));
  float vein=n(q*2.73+large*2.41);
  float fracture=step(abs(vein-.414),.034)*step(.51,speck);
  float pits=step(grain,.026)*step(.393,stain);
  patina+=min(0.,stain-.48)*1.35-fracture*.36-pits*.285;
  if(paving>.5){
    // Merge the stone grain into broader, world-locked pixel clusters.
    // Preserve the actual sloped edges and the gaps between courses.
    vec2 plane=floor(q.xz*scale);
    float bed=n(vec3(floor(plane/vec2(3.,2.)),9.)+.5);
    float old=n(vec3(q.xz*3.7,4.));
    float facet=(old-.51)*.49+(bed-.48)*.232+(large-.46)*.426;
    patina=clamp(floor(facet*8.+.5),-3.,2.)*.102+tooling(plane);
    col=vec3(1.,.755,.587)*dot(col,vec3(.61,.29,.14));
  } else patina=floor(patina*8.+.57)/8.;
  float ochre=smoothstep(.23,.58,large);
  col*=mix(vec3(.716,.579,.51),vec3(1.08,1.,.986),ochre);
 }
 if(id>.5&&id<1.5)patina+=.325*sin((q.x+q.z)*96.+23.*large+.6*grain);
 if(abs(id-7.)<.1){
  vec3 w=vec3(p.x*4.,time*.7,p.z*4.);
  norm=normalize(norm+vec3(n(w)-.5,0.,n(w+9.)-.5)*.38);
  patina*=.26;metal=1.;
 }
 col*=max(.16,1.+patina*mix(1.,.23,body)*mix(1.,.58,metal));
 vec3 detail=vec3(n(q*22.),n(q*22.+7.),n(q*22.+14.))-.5;
 norm=normalize(norm+detail*mix(mix(.324,.102,paving),.032,body)*mix(1.,.25,metal));
 float hemi=.61+.39*norm.y;
 float cloth=float(abs(id-4.)<.1);
 if(cloth>.5){
   float yarn=n(q*vec3(68.,176.,87.))-.46;
   float fleck=fb(q*392.)-.51;
   float shade=fb(q*31.+vec3(4.,0.,2.))-.5;
   col*=1.+.23*yarn+.28*fleck+.42*shade;
   norm=normalize(norm+detail*.071);
 }
 vec3 air=vec3(.127,.108,.099)*(.63+.46*hemi)*(.82+.38*large);
 air*=mix(1.,.445,intro);
 vec3 soft=vec3(.349,.291,.264)*(1.-.415*night);
 // Preserve a few values of separation between mortar, face and
 // silhouette as the eye adjusts. No directional key on an unlit actor.
 float nearEye=1.-smoothstep(.67,5.61,length(feet[0].xz-p.xz));
 float detailInShade=.127+nearEye*(.179+.437*night);
 air*=mix(1.,detailInShade+.203*intro,dungeon);
 soft*=mix(1.,.258+.116*night+.082*intro,dungeon);
 vec3 illumination=mix(air,soft*(.79+.265*hemi),body);
 float edge=pow(max(0.,1.-abs(dot(norm,eye))),2.45);
 vec3 high=normalize(vec3(-.64,.56,-.523));
 float crown=max(0.,dot(high,norm));
 float flesh=float(abs(id-3.)<.1)*smoothstep(.4,.66,base.r);
 float weave=cloth*(1.-smoothstep(.55,.84,base.r));
 vec3 sheen=vec3(0.);
 if(body>.5){
   float key=(.74+.26*(1.-night))*mix(1.,.184+.203*night,dungeon);
   float broad=pow(max(0.,dot(norm,normalize(eye+high))),9.);
   illumination+=key*(vec3(.22,.145,.082)*crown+vec3(.159,.104,.06)*edge);
   illumination+=mix(1.,.13,dungeon)*vec3(.134,.077,.052)*(.59+flesh)*(1.-hemi);
   sheen=key*vec3(.895,.653,.451)*((.059+.021*cloth+.07*metal)*broad+
     (.084+.111*cloth+.104*weave)*edge*(.22+crown));
   sheen+=key*vec3(.118,.086,.064)*flesh*(.308+.491*hemi);
 }
 illumination+=sky*smoothstep(6.1,8.,-p.z)*(.24+.44*hemi)*vec3(.45,.34,.25);
 vec3 spec=sheen;
 for(int i=0;i<8;i++){
  if(lamp[i].w<=0.)continue;
  vec3 L=lamp[i].xyz-p;float r=length(L);vec3 l=L/r;
  if(r>=radius[i])continue;
  float a=lamp[i].w*falloff(i,r)/(.45+r*r);
 if(i==1)a*=mix(1.,mix(.154+.218*dungeon,.13,intro),body);
 else a*=mix(1.,min(1.,.7+.156*r),body);
  if(intro>.5&&lamp[i].z<-3.4)a*=.32+.99*aperture(p,.015);
  float nd=dot(l,norm);
  float oc=1.;
  if(i==0)oc=shadow(sh1,L,.011+.005*r+.018*(1.-nd));
  if(i==1)oc=shadow(sh2,L,.014+.006*r+.014*(1.-nd));
  if(i==2)oc=shadow(sh3,L,.017+.009*r+.023*(1.-nd));
  float diff=max(0.,nd);
  diff=mix(diff,max(0.,(nd+.32)/1.32),flesh);
  float bounce=body*max(0.,.46-.19*norm.y+.3*nd);
  float reflected=min(.81,a)*bounce*(.231+.248*flesh+.147*weave);
  illumination+=hue[i]*reflected*mix(1.,.23+.77*oc,dungeon);
  spec+=vec3(.107,.042,.019)*flesh*min(a,1.)*(1.-oc)*max(0.,nd);
  if(i==1)diff=mix(diff,sqrt(diff),.41);
  vec3 h=normalize(l+eye);
  float glossy=pow(max(0.,dot(norm,h)),mix(16.,39.,metal));
  vec3 light=hue[i]*a*oc;
  float translucence=cloth*.152*max(0.,dot(-l,eye))*smoothstep(.28,.93,-nd);
  float rim=pow(1.-abs(dot(eye,norm)),2.)*max(0.,dot(-l,eye));
  illumination+=light*(.014+.986*diff+translucence);
  spec+=oc*body*hue[i]*(rim*(.105+.48*cloth)*min(1.,a)*mix(.84,2.46,intro));

  spec+=light*(glossy*(.097*stone+.85*metal+.021)+pow(1.-max(0.,dot(eye,norm)),3.)*(.035+.13*metal));
 }
 float ao=1.;
 if(body<.5 && p.y<.42){
 for(int i=0;i<12;i++){vec3 s=feet[i];vec2 v=p.xz-s.xz;ao*=1.-.75*exp(-dot(v,v)*s.y-abs(p.y)*5.);}
 }
 // Quantise exposure before modulating each individual stone.
 float value=max(.001,illumination.r);
 illumination*=mix(1.,floor(value*25.+.5)/(value*25.),.68*stone);
 vec3 c=(illumination*col+spec)*ao;
 if(paving>.5){
   // Snap value *along* a warm ramp. Independent channel rounding in
   // dark mortar can give neighbouring pixels unrelated hues.
   float red=max(c.r,.0001);
   float band=floor(sqrt(red)*23.+.52)/23.;
   vec3 shade=mix(vec3(1.,.614,.482),vec3(1.,.533,.304),smoothstep(.04,.28,red));
   shade=mix(shade,vec3(1.,.731,.468),smoothstep(.41,1.12,red));
   c=band*band*mix(shade,clamp(c/red,vec3(1.,.43,.24),vec3(1.,.764,.632)),.32);
 }
 c*=mix(1.,.641+.365*smoothstep(-1.,1.,p.x)+.27*smoothstep(1.9,2.47,p.x),intro*(1.-body));
 if(body>.5){
  // Once adapted to the dark, separate nearby leather folds and
  // armour edges from the mortar without brightening the floor.
  float low=(1.-smoothstep(.045,.16,max(c.r,c.g)))*nearEye*dungeon;
  float ambient=(.18+.82*night)*(.32+.68*hemi);
  c+=vec3(1.,.88,.8)*low*ambient*(.027+.033*edge+.013*metal);
  // Compress hot textiles together so the folds retain their warm colour.
  float peak=max(c.r,max(c.g,c.b));
  if(peak>.54)c*= (.54+.39*(1.-exp(-2.56*(peak-.54))))/peak;
 }
 if(id>7.5&&id<9.5)c=col*(id>8.5?4.:1.);
 if(abs(id-6.)<.1)c+=col*mix(.018,.364,1.-smoothstep(1.25,2.9,d));
 if(abs(id-9.)<.1&&base.g>.54&&local.y>=0.&&local.y<.115&&length(local.xz)<.031){
   float h=clamp(local.y*9.,0.,1.);
   c=mix(vec3(.81,.218,.056),vec3(1.86,1.36,.58),smoothstep(0.,.16,h));
   c=mix(c,vec3(1.45,.45,.087),smoothstep(.41,1.,h));
 }
 if(intro>.5){
  float ray=0.;
  float s=fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.5698)));
  for(int i=0;i<14;i++){
   vec3 b=mix(p,cameraPosition,(float(i)+s)/14.);
   float far=1.-smoothstep(-3.64,2.38,b.z);
   ray+=aperture(b,.031)*far;
  }
  float shafts=ray*d/14.;
  c+=vec3(.102,.051,.028)*shafts*(.63+.56*large);
  c+=vec3(.326,.163,.061)*exp(-.916*length(p-vec3(.93,2.64,-4.08)));
 }
 float fog=smoothstep(8.9,21.,d);c=mix(c,mist*mix(1.,.21,dungeon),fog*.81);
 float outside=sky*smoothstep(6.24,8.56,-p.z);
 vec3 pale=vec3(.99,.675,.436);
 float veil=clamp((d-5.)*.036,.0,.94);
 float back=max(0.,dot(norm,normalize(vec3(-.26,.24,-.9))));
 c+=outside*col*pale*(.56*back+.47*pow(1.-abs(dot(norm,eye)),2.));
 c=mix(c,pale,outside*veil);
 gl_FragColor=actorColor(c,norm,eye);
}`,
})
export function fire(root, x, y, z, wide, high, deep, seed = 0) {
  let fm = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...u, seed: uniform(seed), dim: uniform(V(wide, high, deep)) },
    vertexShader: `
 varying vec3 pos,viewdir;
 void main(){vec4 p=modelMatrix*vec4(position,1.);pos=position;viewdir=(inverse(modelMatrix)*vec4(p.xyz-cameraPosition,0.)).xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:
      field +
      `
 uniform float seed;uniform vec3 dim;varying vec3 pos,viewdir;
 void main(){
 vec3 ray=normalize(viewdir);
 vec3 planes=(sign(ray)*.5-pos)/(ray+.0000001);
 float len=min(min(planes.x,planes.y),planes.z);
 float big=smoothstep(1.85,3.36,dim.y);
 float t=time*mix(1.51,1.127,big)+seed*.11;
 vec4 accum=vec4(0.);
 vec3 bend=vec3(0.);
 float rnd=fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.56984029)));
 for(int i=0;i<42;i++){
   vec3 q=pos+ray*(float(i)+rnd)*len/42.;
   q.y+=.5;
   vec3 v=q*vec3(3.4+big*7.14,3.69+big*6.93,2.7+big*3.07);
   v.y-=t*2.37;
   v.x+=seed*.63;
   vec3 eddy=vec3(n(v*.74+vec3(2.,-.41*t,0.)),n(v*.72+7.+vec3(t*.27,0.,0.)),n(v*.63+vec3(3.,.19*t,5.)))-.5;
   v+=eddy*vec3(1.05,1.45,.841);
   vec3 curl=v+vec3(1.7*n(v*.54+17.),-.44*t*.6,.3*t);
   float f=.52*n(curl)+.27*n(curl*1.98+5.)+.15*n(curl*3.97+19.)+.06*n(curl*8.1);
   vec2 off=q.xz+eddy.xz*(.072+.291*q.y);
   off.x+=sin(t*3.7-q.y*3.+q.z)*q.y*.048;
   float tongue=1.-length(off*vec2(.96,1.05))*(2.11+q.y*1.19)-q.y*.69;
   float mass=1.-dot(off*vec2(1.86,2.14),off*vec2(1.86,2.14))-.78*q.y;
   float shape=mix(tongue,mass,big)+big*.096;
   float burn=shape-.188+(f-.5)*2.22+eddy.y*1.19;
   float bounds=smoothstep(.0,.123,q.y)*(1.-smoothstep(.71,1.,q.y))*(1.-smoothstep(.32,.499,max(abs(q.x),abs(q.z))));
   float hot=max(0.,burn-.04)*bounds;
   float density=smoothstep(.104,.85,hot);
   float glow=n(v*.753+eddy*.57+vec3(1.,5.,1.));
   float heat=clamp(.513*hot+.54*f-.026*q.y+.159*(1.-big)+.27*eddy.x+.045*big+(glow-.5)*.824,0.,1.);
   heat=floor(heat*18.+.5)/18.;
   vec3 col=mix(vec3(.388,.013,.002),vec3(1.38,.218,.042),smoothstep(.185,.49,heat));
   col=mix(col,vec3(1.523,.552,.107),smoothstep(.387,.779,heat));
   col+=vec3(.531,.487,.429)*smoothstep(.829-.231*(1.-big),.991,heat);
   // In the deep fire let the hotter cells behind each curl show through.
   float alpha=1.-exp(-density*(.81-.226*big)*len);
   vec3 radiance=col*alpha*(.907+.205*hot);
   float smoke=smoothstep(.45,.85,q.y)*.092*bounds*smoothstep(.28,.71,shape+f-.28)*(1.-density);
   accum+=vec4(radiance+smoke*vec3(.109,.075,.061),alpha+smoke)*(1.-accum.w);
   if(accum.w>.987)break;
 }
 if(accum.w<.002)discard;
 gl_FragColor=vec4(accum.rgb/accum.w,accum.w);
 }`,
  })
  let m = new T.Mesh(new T.BoxGeometry(1, 1, 1), fm)
  m.layers.set(1)
  root.add(m)
  m.position.set(x, y + high * 0.45, z)
  m.scale.set(wide, high, deep)
  return m
}
const mapSize = 128,
  mapTex = new T.DataTexture(new Uint8Array(mapSize * mapSize * 4), mapSize, mapSize)
mapTex.needsUpdate = true
export const chart = mapTex
const postScene = new T.Scene(),
  postCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2)
postCamera.position.z = 1
const pu = {
  mobile: uniform(+mobile),
  dungeon: u.dungeon,
  selection: u.selection,
  focus: uniform(0),
  zbuf: uniform(rt.depthTexture),
  img: uniform(rt.texture),
  px: uniform(new T.Vector2(1 / W, 1 / H)),

  fade: uniform(1),
  map: uniform(mapTex),
  show: uniform(1),
  danger: uniform(0),
  finish: uniform(0),
}
const post = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: pu,
    vertexShader: `varying vec2 tc;void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
uniform sampler2D img,map,zbuf;
uniform float mobile,focus,fade,show,danger,dungeon,selection;
uniform vec2 px;
varying vec2 tc;
float viewDepth(vec2 coord){
 return 3.5/(70.-69.95*texture2D(zbuf,coord).r);
}
void main(){
 vec2 ip=gl_FragCoord.xy;
 vec2 c=tc-.5;
 vec4 pixel=texture2D(img,tc);vec3 h=pixel.rgb;
 float z=viewDepth(tc);
 if(z>1.21 && z<focus+4.){
  // Small contact shadows under the boots and inside the joints.
  float crease=0.;
  for(int i=0;i<6;i++){
    float a=float(i)*1.0472;
    vec2 off=floor(vec2(cos(a),sin(a))*2.+.5);
    float dz=z-viewDepth(tc+px*off);
    crease+=smoothstep(.031,.142,dz)*(1.-smoothstep(.18,.52,dz));
  }
  h*=1.-.052*crease;
 }
 // Scatter only the hottest light into neighbouring pixels. Preserve
 // the sharp edge of the underlying geometry and its depth samples.
 vec3 halo=vec3(0.);
 for(int i=0;i<12;i++){
   float a=float(i)*2.39996;
   vec2 d=floor(vec2(cos(a),sin(a))*(1.+float(i)*.39)+.5);
   vec3 sm=texture2D(img,tc+px*d).rgb;
   halo+=max(min(sm,vec3(1.75))-.79,0.);
 }
 h+=halo*vec3(.021,.014,.009);
 h=mix(h,vec3(1.)-.22*exp(-(h-.78)*4.54),step(.78,h));
 float vignette=smoothstep(.16,.729,length(c));
 h*=1.-.41*vignette;
 h+=vec3(.174,-.045,-.034)*danger*vignette;
 // Five bits per channel. Keep the toe warm and the blacks nearly neutral.
 h=max(h,vec3(0.));
 // A tighter dark ramp retains the difference between an unlit step
 // and its recess without raising the whole floor to a grey pedestal.
 h+=mix(vec3(.071,.065,.063),vec3(.016,.013,.016),dungeon)*exp(-h*3.25);
 vec3 levels=mix(vec3(31.),vec3(63.),dungeon*(1.-smoothstep(.091,.22,max(h.r,h.g))));
 h=floor(min(h,vec3(1.))*levels+.5)/levels;
 // A white edge, one native pixel wide, follows the animated model.
 // A second band contracts away during the initial touch impulse.
 if(selection>0. && pixel.a>.5){
   float a=min(min(texture2D(img,tc+vec2(px.x,0.)).a,texture2D(img,tc-vec2(px.x,0.)).a),
               min(texture2D(img,tc+vec2(0.,px.y)).a,texture2D(img,tc-vec2(0.,px.y)).a));
   float edge=1.-step(.5,a);
   if(selection>.595 && edge<.5) {
     vec2 off=px*vec2(1.,1.);
     float corner=min(min(texture2D(img,tc+off).a,texture2D(img,tc-off).a),
                  min(texture2D(img,tc+vec2(off.x,-off.y)).a,texture2D(img,tc+vec2(-off.x,off.y)).a));
     edge=(1.-step(.5,corner))*smoothstep(.595,1.,selection);
   }
   h=mix(h,vec3(1.),edge*(.26+.74*selection));
 }
 float mapWidth=mobile>.5?min(90.,.305/px.y):min(96.,.345/px.y);
 vec2 m=(ip-vec2(1./px.x-.536*mapWidth,mobile>.5?1./px.y-.516*mapWidth:.517*mapWidth))/mapWidth;
 if(abs(m.x)<.5&&abs(m.y)<.5&&show>0.){
  // Preserve a single cartographic stroke even between raster samples.
  vec2 at=.5+m*vec2(1.,-1.);
  vec4 r=texture2D(map,at);
  for(int i=0;i<4;i++){
   vec2 offset=vec2(i%2,i/2)-.5;
   vec4 other=texture2D(map,at+offset*.82/128.);
   if(other.r*other.a>r.r*r.a) r=other;
  }
  float k=1.-smoothstep(.33,.48,length(m));
  h=mix(h,r.rgb,k*r.a*show);
 }
 gl_FragColor=vec4(h*fade,1.);
}`,
  }),
)
postScene.add(post)
function fit() {
  const ww = document.documentElement.clientWidth,
    wh = document.documentElement.clientHeight
  const ratio = clamp(ww / wh, 0.4, 2.38)
  H = ratio < 1 ? Math.max(320, Math.round(202 / ratio)) : 270
  W = Math.round(H * ratio)
  gl.setSize(W, H, false)
  camera.aspect = W / H
  camera.updateProjectionMatrix()
  rt.setSize(W, H)
  pu.px.value.set(1 / W, 1 / H)
  let width = Math.min(ww, (wh * W) / H)
  const canvas = gl.domElement
  canvas.style.width = width + 'px'
  canvas.style.height = (width * H) / W + 'px'
  document.documentElement.style.setProperty('--vh-game', (width * H) / W + 'px')
  document.documentElement.style.setProperty('--vw-game', width + 'px')
}
fit()
window.addEventListener('resize', fit)
export function render(t, lights, feet, fade, show, danger, sky = 0, intro = 0, night = 0, title = false) {
  pu.focus.value = camera.userData.focus || 0
  u.time.value = t
  u.sky.value = sky
  u.intro.value = intro
  u.night.value = night
  u.dungeon.value = title ? 0 : 1
  for (let i = 0; i < 8; i++) {
    let l = lights[i]
    u.lamp.value[i].w = 0
    if (l) {
      u.radius.value[i] = title ? 100 : l.radius || 4.72
      u.lamp.value[i].set(l.x, l.y, l.z, l.power)
      u.hue.value[i].set(...l.color)
    }
  }
  for (let i = 0; i < 12; i++) u.feet.value[i].set(...(feet[i] || [500, 1, 500]))
  gl.setClearColor(0xffffff)
  scene.overrideMaterial = depthM
  for (let i = 0; i < 3; i++) {
    let l = lights[i]
    if (!l || l.power <= 0) continue
    cubes[i].position.set(l.x, l.y, l.z)
    cubes[i].update(gl, scene)
  }
  scene.overrideMaterial = null
  gl.setClearColor(sky > 0.4 ? 0xdead82 : 0x0b0807)
  gl.setRenderTarget(rt)
  gl.render(scene, camera)
  pu.fade.value = fade
  pu.show.value = show
  pu.danger.value = danger
  gl.setRenderTarget(null)
  gl.render(postScene, postCamera)
}
export function dispose(root) {
  root.traverse((n) => {
    if (n.isSkinnedMesh) n.skeleton.dispose()
    if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose()
    if (n.material && n.material !== material) n.material.dispose()
  })
  root.removeFromParent()
}
