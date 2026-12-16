#version 300 es
precision highp float;
precision highp int;
uniform vec2 uResolution;

out vec4 fragColor;
@STUDY@

vec3 waterfront(vec2 p,float haze){
 vec3 a=night(p,haze);
 vec3 ice=vec3(.12,.51,.90),orange=vec3(1.,.35,.085);
 a+=lamp(p,vec2(-.628,.018),.060,orange*.99,haze);
 a+=lamp(p,vec2(-.746,.024),.032,ice*.52,haze);
 a+=lamp(p,vec2(.621,.118),.043,orange*.89,haze);
 a+=lamp(p,vec2(.722,.131),.022,ice*.46,haze);
 a+=lamp(p,vec2(.575,-.038),.024,vec3(.92,.10,.025),haze);
 a+=lamp(p,vec2(-.538,.105),.021,ice*.59,haze);
 a+=lamp(p,vec2(-.827,.126),.047,orange*.95,haze);
 a+=lamp(p,vec2(-.70,.141),.012,orange*.76,haze);
 a+=lamp(p,vec2(-.652,.128),.012,orange*.82,haze);
 a+=lamp(p,vec2(.812,.012),.051,ice*.71,haze);
 a+=lamp(p,vec2(.689,-.014),.013,orange*.84,haze);
 a+=lamp(p,vec2(.55,.097),.019,ice*.49,haze);
 a+=lamp(p,vec2(.164,.042),.015,orange*.4,haze);
 a+=lamp(p,vec2(.024,.038),.025,orange*.45,haze);
 return a;
}
void main(){
 vec2 uv=gl_FragCoord.xy/uResolution;
 float aspect=uResolution.x/uResolution.y;
 vec2 p=(uv-.5)*vec2(aspect,1.)*min(1.,1.85/aspect);
 vec2 scene=p*max(1.,.94/aspect);
 @TEXTURE@
 vec2 cityUV=scene+vec2(.002*m,.064+.001*grit);
 vec3 light=waterfront(cityUV,.073);
 // Square-root encoding preserves the darkest values of the quay in RGBA8.
 float grainOnPane=.42*m+.11*grit+.09*grain+.13*noise2(p*vec2(120,5));
 fragColor=vec4(sqrt(light*.48),.5+grainOnPane);
}
