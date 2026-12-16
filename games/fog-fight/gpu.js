let game,surface,quay,lights,buffers=[],current=0,pen=null,segments=[],lastFrame=0;
let motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
try{
 const saved=localStorage.getItem('fogfight.motion');
 if(saved!==null)motion=saved==='1'
}catch{}
function program(id){
 const handle=gl.createProgram();
 const vertex='#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}';
 for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,$(id).textContent]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,code);
  gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(handle,shader);
 }
 gl.linkProgram(handle);
 if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle));
 const uniform={};
 for(let i=0;i<gl.getProgramParameter(handle,gl.ACTIVE_UNIFORMS);i++){
  const {name}=gl.getActiveUniform(handle,i);
  uniform[name.split('[')[0]]=gl.getUniformLocation(handle,name);
 }
 return {handle,...uniform}
}
function texture(unit){
 const tex=gl.createTexture();
 gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
 for(let key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 for(let key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
 return tex
}

function setup(){
 if(!gl)throw Error('WebGL 2 is required');
 game=program('mask');surface=program('surface');quay=program('quay');
 lights={tex:texture(1),fbo:gl.createFramebuffer()};
 buffers=[0,1].map(()=>({tex:texture(0),fbo:gl.createFramebuffer()}));
 resize()
}
let budget=1920000,slowFrames=0;
function adapt(delta){
 // Decrease pixel density once sustained GPU load starts delaying play.
 if(document.hidden||mode==='end'||mode==='pause'||(!motion&&mode==='ready'))return;
 slowFrames=delta>.05?slowFrames+1:max(0,slowFrames-2);
 if(slowFrames>12&&W*H>360000&&!pen){
  budget=max(350000,Math.floor(W*H*.58));slowFrames=0;resize()
 }
}
function resize(){
 let r=min(devicePixelRatio||1,2,Math.sqrt(budget/(innerWidth*innerHeight)));
 W=canvas.width=Math.round(innerWidth*r);H=canvas.height=Math.round(innerHeight*r);
 gl.viewport(0,0,W,H);
 for(let {tex,fbo} of [...buffers,lights]){
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('No glass buffer');
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,lights.fbo);
 gl.useProgram(quay.handle);gl.uniform2f(quay.uResolution,W,H);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,lights.tex);gl.activeTexture(gl.TEXTURE0);
 erase()
}
function erase(){
 for(let {fbo} of buffers){
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.clearColor(1,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);refresh=true;segments=[];lastFrame=clock
}
let fogClock=0;
function draw(){
 const delta=min(.2,clock-lastFrame);lastFrame=clock;
 if(motion)fogClock+=delta;
 // Only the previous moisture field is retained. The scene is recomputed
 // whenever fog is moving, including while waiting for the first tap.
 const prev=buffers[current]; current=1-current;
 const target=buffers[current];
 gl.bindFramebuffer(gl.FRAMEBUFFER,target.fbo);
 gl.bindTexture(gl.TEXTURE_2D,prev.tex);
 gl.useProgram(game.handle);
 gl.uniform2f(game.uResolution,W,H);
 gl.uniform1i(game.recent,0);
 gl.uniform1f(game.seconds,delta);
 gl.uniform1f(game.motion,motion?1:0);
 gl.uniform1i(game.gestureCount,segments.length);
 if(segments.length){
  gl.uniform4fv(game.gesture,new Float32Array(segments.flat()));
  segments=[]
 }
 geometry();
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.useProgram(surface.handle);
 gl.bindTexture(gl.TEXTURE_2D,target.tex);
 gl.uniform2f(surface.uResolution,W,H);gl.uniform1f(surface.uTime,fogClock);gl.uniform1i(surface.trace,0);gl.uniform1i(surface.quay,1);
 gl.drawArrays(gl.TRIANGLES,0,3);
 refresh=false
}
function tone(a,b,d=.17,v=.065,type='sine'){
 if(!audio||!enabled)return;
 let o=audio.createOscillator(),g=audio.createGain(),n=audio.currentTime;
 o.type=type;o.frequency.setValueAtTime(a,n);o.frequency.exponentialRampToValueAtTime(b,n+d);
 g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g).connect(audio.destination);o.start();o.stop(n+d)
}
function unlock(){
 if(!enabled)return;
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}
}
