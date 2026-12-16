// All positions are in field coordinates. Positive z is height above the path.
// Each plant is a mesh of irregular growth rings and curled, folded ribbons.
import {seed} from './common.js'
const {sin,cos,PI,hypot,min,max}=Math
const tau=2*PI
const off=([x,y,z],a,d,h)=>[x+cos(a)*d,y+sin(a)*d,z+h]
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const norm=a=>a.map(v=>v/(hypot(...a)||1))
function grow(type,id){
 const r=seed(84571+id*113),vertices=[]
 function tri(a,b,c,tone){
   const n=norm(cross(sub(b,a),sub(c,a)))
   for(const p of [a,b,c])vertices.push(...p,...n,tone)
 }
 function face(a,b,c,d,tone){tri(a,b,c,tone);tri(c,d,a,tone)}
 // Cut along the axis of each limb, preserving a common seam as it bends.
 function wood(nodes,radii,n=5,base=.11){
   let prev
   const angles=Array.from({length:n},(_,j)=>(j+r()*.25)*tau/n)
   let u=[1,0,0]
   for(let j=0;j<nodes.length;j++){
     const p=nodes[j],axis=norm(sub(nodes[min(nodes.length-1,j+1)],nodes[max(0,j-1)]))
     if(Math.abs(axis[0])>.95&&!j)u=[0,0,1]
     const v=norm(cross(axis,u));u=norm(cross(v,axis))
     const ring=angles.map(a=>{
       const d=radii[j]*(.82+.34*r())
       return p.map((x,k)=>x+(u[k]*cos(a)+v[k]*sin(a))*d)
     })
     if(prev)for(let k=0;k<n;k++){
       const m=(k+1)%n
       face(prev[k],prev[m],ring[m],ring[k],base*(.53+r()*.87))
     }
     prev=ring
   }
   const tip=nodes.at(-1)
   if(radii.at(-1)>1)for(let k=0;k<n;k++)tri(tip,prev[k],prev[(k+1)%n],.42+r()*.24)
 }
 function nib(a,b,w,ink=.06){
   const h=r()*tau
   tri(off(a,h,w,0),off(a,h,-w,w*.64),b,ink)
 }
 function blade(root,a,len,width,lift,fall,ink){
   let p=root,l=root,h=root
   const twist=r()-.5
   for(let j=1;j<=5;j++){
     const f=j/5,k=a+twist*f
     const q=off(root,k,f*len,lift*f-f*f*fall)
     const w=sin(PI*f)**.67*width
     const left=off(q,k+1.57,w,-w*.64),right=off(q,k-1.57,w,-w*.32)
     face(p,l,left,q,ink*.52);face(h,p,q,right,ink)
     p=q;l=left;h=right
   }
 }
 function pine(){
   const bare=id%3===1,h=185+r()*89,lean=(r()-.5)*61,phase=r()*tau
   const trunk=[],sizes=[]
   for(let i=0;i<=12;i++){
     const f=i/12
     trunk.push([lean*f+5*sin(10*f)*f,13*sin(f*4)*f,h*f])
     sizes.push((1-f)**.71*(9+r()*3)+(i===0?7:.28))
   }
   wood(trunk,sizes,10,bare?.64:.23)
   // Shallow torn lips of bark, etched across the rings of silver birch.
   const bark=seed(77+id*13)
   for(let i=0;i<(bare?93:35);i++){
     const j=Math.floor(bark()*10),f=bark()
     const at=trunk[j].map((v,k)=>v+(trunk[j+1][k]-v)*f)
     const rad=(sizes[j]*(1-f)+sizes[j+1]*f)*1.04,a=bark()*tau
     const lip=off(at,a,rad,0)
     if(bare){
       const b=a+.2+bark()*.58
       tri(lip,off(at,b,rad,-.33),off(at,a-.23,rad,bark()*2.8),.008)
     }else nib(lip,off(lip,a,1,4+bark()*14),.62,.38)
   }
   for(let i=0;i<8;i++){
     const a=i*2.4
     wood([[0,0,18],off(trunk[0],a,12,4),off(trunk[0],a+.34,18+r()*21,0)],[5,3,.08],4)
   }
   for(let j=1;j<12;j++){
     const n=bare?1:(j%3?2:1)
     for(let k=0;k<n;k++){
       const a=phase+j*2.41+k*3.4,at=trunk[j]
       const len=(.55+r()*.6)*(bare?82:79)*(1-j/15)
       const rise=bare?len*(.55+r()*.77):len*(-.57+r()*.7)
       const limb=[at]
       for(let i=1;i<=4;i++){
         const f=i/4
         limb.push(off(at,a+.18*sin(i*3.7),len*f,rise*f+(bare?-1:1)*sin(f*PI)*len*.21))
       }
       wood(limb,[3.4,2.5,1.6,.9,.06].map(x=>x*(1-j*.046)),4)
       for(let i=1;i<=4;i++)for(let side of [-1,1]){
         const b=a+side*(.35+r()*.97),q=limb[i],d=len*(.22+r()*.31)
         const m=off(q,b,d*.4,bare?11:-4),tip=off(m,b+.27,d*.62,bare?d*.9:-d*.68)
         wood([q,m,tip],[1.13,.67,.03],3)
         if(bare){
           for(let z=0;z<4;z++)nib(z%2?m:tip,off(z%2?m:tip,b+sin(z*2),r()*14,8+r()*28),.58)
         }else{
           for(let z=0;z<11;z++){
             const f=z/11,pt=m.map((v,k)=>v*(1-f)+tip[k]*f)
             nib(pt,off(pt,b+r()*2-1,r()*13,-4-r()*19),.36+r()*1.48,.035+r()*.17)
           }
         }
       }
     }
   }
 }
 if(type==='pine')pine()
 if(type==='corn')for(let j=0;j<5;j++){
   const root=[(j-2)*18+r()*7,r()*22-11,0],h=51+r()*51,dir=r()*tau
   const joint=f=>off(root,dir,f*f*11,h*f)
   wood([root,joint(.49),joint(.8),joint(1)],[1.77,1.36,.98,.32],4,.24)
   for(let k=0;k<7;k++){
     const a=dir+k*2.95+r()*.55
     blade(joint(.11+k*.115),a,13+r()*21,2.2+r()*3,29+r()*32,32+r()*29,.19+r()*.19)
   }
   for(let k=0;k<9;k++)nib(joint(.95),off(joint(1),k*2.4,r()*9,r()*14),.89,.22)
 }
 if(type==='bank'){
   for(let j=0;j<38;j++){
     const p=[r()*35-17,r()*15-7,0],a=r()*tau
     nib(p,off(p,a,4+r()*12,4+r()**3*26),.5+r(),.09+r()*.17)
   }
   if(id%2)for(let j=0;j<6;j++){
     const a=j*2.4,len=10+r()*19
     const stem=f=>off([0,0,0],a,len*f,len*(f*1.7-f*f))
     wood([stem(0),stem(.5),stem(1)],[.9,.55,.06],3)
     for(let n=1;n<10;n++)for(let side of [-1,1]){
       const f=n/10
       nib(stem(f),off(stem(f),a+side*1.13,10*(1-f)+1,3),1.65,.24)
     }
   }
   if(id%3===0)for(let j=0;j<4;j++){
     const p=[r()*22-11,r()*13-6,0],h=9+r()*14,a=j*2.4
     const tip=off(p,a,4,h)
     wood([p,tip],[1.3,.68],4,.45)
     wood([off(tip,a,0,-1),tip,off(tip,a,0,3)],[5,4,.34],9,.65)
   }
 }
 if(type==='log'){
   const pts=[[-1,0,1],[-.5,.08,.91],[.5,.03,1],[1,0,.94]]
   wood(pts,[1,.95,.94,.92],14,.24)
   for(let i=0;i<28;i++){
     const a=i*tau/28
     nib([-.76,cos(a),1+sin(a)],[-1-r()*.54,cos(a),1+sin(a)],.09,.29)
   }
   for(let j=0;j<3;j++){
     const x=j*.55-.57
     wood([[x,0,1],[x+.15,j%2?1:-1,2],[x-.18,j%2?1.7:-1.7,2.6]],[.28,.19,.02],5)
   }
 }
 return new Float32Array(vertices)
}
// The two depth layers and the moth use disjoint source rectangles.
// Leave transparent texels between them for subpixel and MSAA samples.
import {gap,mothRows} from './wings.js'
const width=600, rows=1200, height=2*rows+mothRows+3*gap
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float tone;
layout(location=3) in vec4 root;
layout(location=4) in vec4 pose;
layout(location=5) in vec3 rightAxis;
layout(location=6) in vec3 longAxis;
layout(location=7) in vec3 upAxis;
uniform vec2 camera,hero,light;
uniform float time;
uniform bool shade;
out vec3 pos,pigment;
out float ink,nearer;
flat out float material;
void main(){
 bool carved=pose.z<0.;
 vec2 base=root.xy;
 float baseY=carved?root.w:base.y;
 nearer=step(hero.y+.005,baseY);
 float front=nearer;
 vec3 v,n;
 material=carved?-pose.z:0.;
 if(carved){
   mat3 axes=mat3(rightAxis,longAxis,upAxis);
   v=axes*point;
   n=normalize(axes*(normal/max(vec3(.00001),vec3(dot(rightAxis,rightAxis),dot(longAxis,longAxis),dot(upAxis,upAxis)))));
   v.z+=root.z;
   pigment=point*vec3(1.,1.,pose.x);
 }else{
   mat2 turn=mat2(pose.x,pose.y,-pose.y,pose.x);
   vec3 scale=vec3(root.z,root.w,root.w);
   v=point*scale;
   v.xy=turn*v.xy;
   n=normal/scale;n.xy=turn*n.xy;
   pigment=v+vec3(base,0.);
   float a=time*1.84+base.x*.009+base.y*.006;
   float gust=sin(a)+.55*sin(time*3.73+base.y*.019);
   float f=v.z*.01;
   v.x+=pose.z*(f*f*gust+f*sin(time*2.4+point.x*.064));
   v.y+=pose.z*f*.47*cos(a*1.4+point.y*.08);
   v.x+=pose.w*v.z;
 }
 vec2 q=base+v.xy-camera;
 vec2 xy=q-vec2(0.,v.z*.91);
 float depth=q.y+v.z*.91;
 if(material>=3.)depth=1250.+v.y+v.z*.91;
 vec3 lamp=vec3(light-base-v.xy,48.-v.z);
 if(shade){
   vec2 delta=base-light;
   if(carved)delta=base+v.xy-light;
   xy=q+delta*(min(1.4,max(0.,v.z*.013))*min(1.,93./max(1.,length(delta))));
   pos=vec3(xy+camera,v.z);
   ink=0.;
   gl_Position=vec4(xy.x/200.,1.-(.5+xy.y/800.)*${rows}./${height/2}.,.8,1.);
   return;
 }
 float lit=max(0.,dot(normalize(n),normalize(lamp)));
 if(carved){
   float rim=max(0.,dot(n,normalize(vec3(-.53,-.46,.74))));
   float key=max(0.,dot(n,normalize(vec3(-.82,.44,.44))));
   ink=tone<0.?tone*pose.w:tone*(.40+lit*.87+rim*.67+key*.43)*pose.w;
   if(material==2.&&tone>0.)ink+=.04*rim*rim;
 }else ink=tone*(.29+lit*1.46)+.052*max(0.,n.z*root.w);
 pos=vec3(xy+camera,v.z);
 // A narrow third strip shares the charcoal shader and depth buffer.
 // Only its wing geometry is composited above the fog.
 if(material==4.){
   pos.xy=camera;
   gl_Position=vec4(v.x/200.,-1.+(${gap+mothRows/2}.-1.5*(v.y-v.z*.91))/${height/2}.,-depth/2000.,1.);
 }else gl_Position=vec4(xy.x/200.,1.-((.5+xy.y/800.)*${rows}.+front*${rows+gap}.)/${height/2}.,-depth/2000.,1.);
}`
const fragment=`#version 300 es
precision highp float;
uniform vec2 camera,hero,light;
uniform bool shade;
in vec3 pos,pigment;
in float ink,nearer;
flat in float material;
out vec4 colour;
float noise(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
void main(){
 vec2 q=pos.xy;
 if(abs(q.y-camera.y)>400.)discard;
 // Both the broad wash and the fine dry hatch move with each piece of wood,
 // shell and leaf, including while a joint rotates or an object sways.
 vec2 g=vec2(pigment.x+.34*pigment.y,pigment.y*.81-pigment.z*.98);
 if(shade){
   if(material>=3.)discard;
   float k=1.-smoothstep(45.,255.,distance(light,q));
   if(material>0.)k*=.46;
   colour=vec4(.042,.032,.031,.35*k*(.5+.5*noise(floor(g))));return;
 }
 // Feather sub-pixel charcoal grains without sliding them along the screen.
 vec2 grid=g*1.18, cell=floor(grid), f=smoothstep(.18,.82,fract(grid));
 float paper=mix(mix(noise(cell),noise(cell+vec2(1,0)),f.x),
                 mix(noise(cell+vec2(0,1)),noise(cell+vec2(1)),f.x),f.y);
 float fibre=noise(floor(vec2(g.x+g.y*.21,g.y*.107)*1.4));

 float line=fract((g.x+.39*g.y)*.39+fibre*.29);
 float crosscut=fract((g.x-.72*g.y)*.221+paper*.21);
 float value=.025+ink*(.58+.74*paper+.52*fibre);
 value+=step(.86,line)*(.04+ink*.66)+step(.94,crosscut)*ink*.32;
 value*=.62+.38*smoothstep(.12,.96,paper+fibre*.62);
 if(material>0.){
   float rub=noise(floor(g*vec2(.16,.075)));
   value*=.73+.57*rub;
   value+=smoothstep(.7,1.,fibre)*step(.88,line)*.18;
   if(ink<0.)value=-ink*(.83+.22*paper+.12*fibre);
   if(material==4.&&ink<0.)value*=.76+.31*rub+.17*step(.84,crosscut);
 }
 float air=smoothstep(65.,345.,hero.y-q.y);
 if(material==0.)value=mix(value,.58,air*.54);
 else if(material<3.&&ink>=0.)value=mix(value,.53,air*.18);
 float lift=nearer*(1.-smoothstep(13.,56.,length((q-hero+vec2(0.,30.))*vec2(1.,.72))));
 if(material>=3.)lift=0.;
 colour=vec4(value*.988,value*.978,value+.006,1.-lift*.88);
}`
function program(gl){
 const p=gl.createProgram()
 for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(kind)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
   gl.attachShader(p,shader)
 }
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 gl.useProgram(p)
 return p
}
export function grove(world,lane){
 const el=document.createElement('canvas')
 const gl=el.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true})
 if(!gl)return null
 const w=el.width=width,h=rows
 el.height=height
 gl.viewport(0,0,w,el.height)
 let lost=false
 el.onwebglcontextlost=e=>{e.preventDefault();lost=true}
 el.onwebglcontextrestored=()=>{world.grove=grove(world,lane)}
 const prog=program(gl),u={}
 for(const name of ['time','light','camera','hero','shade'])u[name]=gl.getUniformLocation(prog,name)
 const batches=[]
 function attr(i,n,stride,offset){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,offset*4)
 }
 function batch(kind,id,sculpture){
   const vao=gl.createVertexArray()
   gl.bindVertexArray(vao)
   const data=sculpture||grow(kind,id)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
   attr(0,3,7,0);attr(1,3,7,3);attr(2,1,7,6)
   const buf=gl.createBuffer()
   gl.bindBuffer(gl.ARRAY_BUFFER,buf)
   const stride=sculpture?17:8
   attr(3,4,stride,0);attr(4,4,stride,4)
   if(sculpture)for(let k=0;k<3;k++){
     attr(5+k,3,stride,8+3*k);gl.vertexAttribDivisor(5+k,1)
   }
   gl.vertexAttribDivisor(3,1);gl.vertexAttribDivisor(4,1)
   const b={stride,instances:[],distant:[],vao,buf,count:data.length/7}
   // Bound the whole plant, including the footprint of the outer branches.
   if(!sculpture){
     let span=0,z=0
     for(let i=0;i<data.length;i+=7){
       span=max(span,data[i]**2+data[i+1]**2)
       z=max(z,Math.abs(data[i+2]))
     }
     b.span=Math.sqrt(span);b.z=z
   }
   batches.push(b);return b
 }
 const models=(kind,n)=>Array.from({length:n},(_,i)=>batch(kind,i))
 const pine=models('pine',8),corn=models('corn',6),bank=models('bank',7),log=models('log',3)
 const r=seed(9394),plants=[]
 function add(models,x,y,s,angle,wind,reach,height,sy=s){
   const b=models[r()*models.length|0],f=b.z*sy*.01
   const spread=wind*(f*f*1.55+1.47*f)
   const span=b.span*max(s,sy)+spread+3
   plants.push({b,x,y,s,sy,a:cos(angle),d:sin(angle),wind,reach,height,span})
 }
 for(const v of world.rows){
   const {x,y,s}=v
   if(v.tree)add(pine,x,y,s,r()*tau,1.62,190*s,390*s)
   else add(corn,x,y,s,(r()-.5)*.39,3.6,100,145)
 }
 for(const v of world.logs)if(!v.tree)add(log,v.x,v.y,v.len,Math.atan2(v.uy,v.ux),0,62,68,v.r)
 for(let y=-5900;y<650;y+=19+r()*18){
   const [x,width]=lane(-y)
   for(const side of [-1,1]){
     const margin=width-16+sin(y*.031+side)*16
     add(bank,x+side*(margin+r()*29),y,.73+r()*.73,r()*tau,5.2,55,65)
     if(r()<.75)add(bank,x+side*(margin+38+r()*260),y,1+r(),r()*tau,4.1,72,85)
   }
 }
 plants.sort((a,b)=>a.y-b.y)
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const book=new Map()
 // One GPU copy per carving, with a new local frame per instance.
 function place(data,at,axes,depth,material=1,gain=1,grain=1){
   if(!book.has(data))book.set(data,batch(null,0,data))
   const b=book.get(data)
   b.instances.push(...at,depth,grain,0,-material,gain,...axes[0],...axes[1],...axes[2])
 }
 // Recycle the instance staging buffers. Static meshes never leave the GPU.
 function draw(shadow,study){
   gl.uniform1i(u.shade,shadow)
   for(const b of batches)if(b.instances.length||b.distant.length){
     gl.bindVertexArray(b.vao)
     if(shadow){
       gl.bindBuffer(gl.ARRAY_BUFFER,b.buf)
       const n=b.instances.length+b.distant.length
       // Non-casters share the same upload, after the shadow-casting prefix.
       b.casters=study||(b.stride===17&&b.instances[6]<=-3)?0:b.instances.length/b.stride
       b.total=n/b.stride
       if(!b.upload||b.upload.length<n){
         b.upload=new Float32Array(2**Math.ceil(Math.log2(n)))
         gl.bufferData(gl.ARRAY_BUFFER,b.upload.byteLength,gl.DYNAMIC_DRAW)
       }
       b.upload.set(b.instances)
       if(b.distant.length)b.upload.set(b.distant,b.instances.length)
       gl.bufferSubData(gl.ARRAY_BUFFER,0,b.upload,0,n)
     }
     const count=shadow?b.casters:b.total
     if(count)gl.drawArraysInstanced(gl.TRIANGLES,0,b.count,count)
   }
 }
 return function render(c,ox,oy,t,p,l,pack,layer,populate,study=false){
   if(lost||gl.isContextLost())return false
   const X=200-ox,Y=400-oy
   for(const b of batches)b.instances.length=b.distant.length=0
   const movers=[p,...pack.filter(b=>!b.dead)]
   populate(place)
   const feet=[]
   if(!study)for(const b of pack){
     if(!b.legs||b.dead>1||Math.abs(b.y-Y)>525)continue
     for(const l of b.legs){
       if(l.f>.65&&b.reach>.15)continue
       const [x,y,z]=l.toe
       if(z<18)feet.push([x,y,(1-z/18)*(b.dead?1-b.dead:1)])
     }
   }
   // The plants are sorted by root depth. Visit only the visible rows,
   // allowing enough room below the frame for a tall tree to lean in.
   let lo=0,hi=plants.length
   while(lo<hi){
     const mid=(lo+hi)>>1
     if(plants[mid].y<Y-495)lo=mid+1;else hi=mid
   }
   if(!study)for(let i=lo;i<plants.length&&plants[i].y<=Y+960;i++){
     const v=plants[i]
     const {x,y,s,sy,a,d,wind,b}=v
     if(y<Y-495||y>Y+400+v.height||Math.abs(x-X)>210+v.reach)continue
     let pressure=0
     if(wind>2){
       for(const q of movers){
         const dx=x-q.x,dy=y-q.y
         if(Math.abs(dx)<94&&Math.abs(dy)<70)pressure+=Math.sin(dx*.033)*.43*(1-Math.abs(dy)/70)
       }
     }
     // Narrow tracks in the crop under the feet. The blades ease upright
     // on their own spring as soon as a leg folds free.
     if(wind>2&&feet.length){
       for(const foot of feet){
         const dx=x-foot[0],dy=y-foot[1]
         if(Math.abs(dx)>31||Math.abs(dy)>26)continue
         const f=1-dx*dx/961-dy*dy/676
         if(f>0)pressure+=foot[2]*dx*.024*f
       }
       pressure=Math.max(-.66,Math.min(.66,pressure))
     }
     if(wind>0){
       if(wind<=2){
         // Roots stay planted. Contact sends a small, damped bend up the crown.
         for(const q of movers){
           const dx=x-q.x,dy=y-q.y
           const touch=Math.max(0,1-Math.hypot(dx,dy)/(s*29+q.radius+9))
           pressure+=dx*.0028*touch
         }
       }
       const dt=Math.max(0,Math.min(.045,t-(v.last??t)))
       v.last=t
       const k=wind>2?18:9
       v.bend??=0;v.speed??=0
       v.speed=(v.speed+(pressure-v.bend)*k*k*dt)*Math.exp(-1.23*k*dt)
       v.bend+=dt*v.speed
       pressure=v.bend
     }
     // The shadow shader reaches zero at 255 units. It only projects
     // away from the lamp, so geometry past that radius cannot contribute.
     const span=v.span+Math.abs(pressure)*b.z*sy
     const far=(x-l.x)**2+(y-l.y)**2>(255+span)**2
     if(far&&Math.abs(x-X)>202+span)continue
     const instances=far?b.distant:b.instances
     instances.push(x,y,s,sy,a,d,wind,pressure)
   }
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform2f(u.camera,X,Y);gl.uniform2f(u.hero,p.x,p.y);gl.uniform2f(u.light,l.x,l.y)
   gl.uniform1f(u.time,t)
   gl.depthFunc(gl.LESS);draw(true,study);gl.depthFunc(gl.LEQUAL);draw(false)
   c.drawImage(el,0,0,w,h,-ox,-oy,400,800)
   if(study)c.drawImage(el,0,h+gap,w,h,-ox,-oy,400,800)
   else layer.push([p.y+.005,()=>c.drawImage(el,0,h+gap,w,h,-ox,-oy,400,800)])
   return el
 }
}
