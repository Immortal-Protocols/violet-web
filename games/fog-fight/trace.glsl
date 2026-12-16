#version 300 es
precision highp float;
uniform vec2 uResolution,origin;
uniform sampler2D recent;
uniform float scale,seconds,motion;
uniform vec4 gesture[8];
uniform int gestureCount;
out vec4 fragColor;
float stroke(vec2 p, vec2 a, vec2 b, float r){
 vec2 v=b-a;
 float k=clamp(dot(p-a,v)/max(dot(v,v),.0001),0.,1.);
 return length(p-a-v*k)-r;
}
@SHAPE@
void main(){
 vec2 uv=gl_FragCoord.xy/uResolution;
 vec2 plane=vec2(gl_FragCoord.x,uResolution.y-gl_FragCoord.y);
 vec2 q=(plane-origin)/scale;
 float dist=shape(q);
 vec4 old=texture(recent,uv);
 // Different recovery times for fast limbs and a warm finger.
 float wake=max(1.-smoothstep(-5.,4.,dist),old.g-seconds*2.12);
 float touch=max(0.,old.b-seconds*.38);
 vec2 pos=gl_FragCoord.xy/min(uResolution.x,uResolution.y);
 for(int j=0;j<8;j++){
  if(j>=gestureCount)break;
  float sd=stroke(pos,gesture[j].xy,gesture[j].zw,.033);
  touch=max(touch,1.-smoothstep(-.011,.003,sd));
 }
 fragColor=vec4(clamp(.5+dist/42.,0.,1.),mix(1.-smoothstep(-5.,4.,dist),wake,motion),touch,1.);
}
