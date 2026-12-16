#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;
uniform sampler2D trace,quay;
uniform float uTime;
out vec4 fragColor;
@STUDY@

// A broad, slowly advected layer over a fixed texture on the pane.
// No camera movement. No time dependent random sampling.
float breath(vec2 p,float t){
 vec2 flow=vec2(.051*t,-.018*t);
 vec2 curl=vec2(noise2(p*3.2+flow*.74),noise2(p*3.6-flow.yx+7.));
 vec2 air=p+.115*curl;
 float a=noise2(air*4.1-flow*3.1);
 float b=noise2(air*8.3+flow.yx*2.1);
 float c=noise2((p+curl*.04)*16.7-flow*.92);
 return a+.5*b+.18*c;
}
void main(){
 vec2 uv=gl_FragCoord.xy/uResolution;
 float aspect=uResolution.x/uResolution.y;
 vec2 p=(uv-.5)*vec2(aspect,1.)*min(1.,1.85/aspect);
 vec2 scene=p;
 vec4 mark=texture(trace,uv);
 float dist=(mark.r-.5)*42.;
 float wake=mark.g;
 float finger=mark.b;
 vec4 lamps=texture(quay,uv);
 float textureOnGlass=lamps.a-.5;
 float m=textureOnGlass*1.65;
 float grit=rand3(floor(gl_FragCoord.xy)).z-.5;
 float air=breath(p,uTime);

 float mist=clamp(.59+.41*air+.14*m+.09*p.y,.21,.96);
 // The light positions stay locked to the window. Only local transmission changes.
 vec3 city=lamps.rgb*lamps.rgb/.48;
 vec3 cool=vec3(.19,.41,.56),warm=vec3(1.,.47,.19);
 float key=exp(-length((scene-vec2(-.32,.48))*vec2(2.,2.5)));
 vec3 fog=(.065+1.85*key+.18*p.y)*cool+warm*.52*exp(-length((scene-vec2(.49,.21))*3.9));
 fog*=.62+.73*air+.68*textureOnGlass;
 fog+=vec3(.023,.057,.076)+.038*vec3(.44,.58,.7)*max(0.,air);
 float fingerClear=smoothstep(.045,.95,finger+.045*m);
 float track=.53*smoothstep(0.,1.,wake)+.87*fingerClear;
 float density=clamp(mist*(1.-track),.04,.96);
 vec3 sky=mix(city*.51,fog,.28+.60*density);
 sky+=city*.19*(1.-density);
 vec3 base=film(max(vec3(.001),sky*(1.-.61*dot(scene,scene))))+.017*grit;
 if(dist>9.){fragColor=vec4(base,1.);return;}
 // Rescaled contact and fingerprint ridges from the linked study. All marks
 // clear the same pane. No opaque outlines or character textures.
 float edge=.00246*dist+.005*m+.0013*grit;
 float s=dot(p,vec2(.71,.53));
 float d=.118+edge;
 float wipe=1.-smoothstep(-.013,.002,edge);
 @RIDGES@
 float coverage=sat(wipe*1.14);
 float rim=edge+.0015*noise2(vec2(s*70.,p.y*6.))+.001*grit;
 float bank=exp(-abs(rim)*360.);
 float lip=exp(-abs(rim-.0028)*710.);
 vec3 clearLight=texture(quay,uv+vec2(0.,.003*bank)).rgb;
 vec3 through=film(clearLight*clearLight*.097*(1.-.48*dot(scene,scene)))+vec3(.016,.035,.056);
 vec3 result=mix(base,through,coverage);
 result*=1.-.37*bank;
 result+=.103*lip;
 fragColor=vec4(result,1.);
}
