// Forty-two authored tracks. Each row is one animation, grouped by target height.
// Timing offset (ms), pelvis advance, arc curvature, then three full-body keys.
// Each key is wrist XY, blade rotation, spine tilt, hip X, knee compression,
// shield XY and roll. Angles are in radians, distances in counted stitches.
const repertoire=[
[ // Upper line
 [0,7,-5, [10,-42,-2.30,-.21,-4,2,16,-17,.14], [36,-25,-.19,.25,4,1,-5,-6,-.38], [29,-9,.51,.45,6,6,-10,-2,-.56]],
 [19,4,7, [12,-9,.43,.18,-5,8,20,-17,-.21], [35,-19,-.47,.30,3,2,0,-16,.24], [23,-44,-1.43,-.02,4,-1,-8,-12,.5]],
 [-7,13,3, [5,-26,-.37,-.26,-6,4,14,-7,.19], [42,-29,-.08,.4,7,3,-9,-2,-.48], [38,-31,-.24,.33,8,4,-12,-9,-.5]],
 [14,-4,-8,[19,-34,-1.43,.18,2,0,7,-9,-.13], [29,-30,-.15,.02,-3,2,9,-16,.36], [10,-43,-2.46,-.34,-8,4,17,-19,.32]],
 [35,13,-4,[-7,-44,-2.88,-.38,-6,1,9,-8,.27], [40,-27,-.31,.49,7,6,-12,-3,-.56], [27,-5,.38,.64,9,11,-15,2,-.77]],
 [4,10,11,[5,-3,.44,.18,-6,12,13,-15,-.45], [39,-22,-.52,.40,5,5,-7,-16,.19], [10,-48,-2.2,-.26,2,0,-10,-20,.51]],
 [24,17,-9,[17,-49,-2.26,-.15,-8,2,22,-14,.54], [44,-32,-.20,.53,8,6,-10,-10,-.22], [39,-15,.19,.57,10,8,-13,1,-.68]],
 [-9,7,5,[22,-15,.22,.2,-2,4,-7,-3,-.47], [35,-27,-.17,.18,4,0,10,-14,.14], [12,-41,-2.11,-.15,1,2,21,-18,.62]],
 [7,11,-5,[6,-51,-2.01,-.26,-4,0,14,-21,.23], [41,-26,-.36,.42,8,6,-8,-6,-.38], [33,-13,.42,.5,6,8,-14,0,-.62]],
 [5,12,8,[-4,-18,.12,-.38,-6,4,16,-19,-.12], [40,-31,-.08,.35,8,4,1,-11,.1], [28,-37,-.83,.24,5,-2,-9,-19,.55]],
 [21,17,-2,[-8,-39,-3.13,-.45,-9,4,18,-13,.44], [42,-29,-.27,.53,8,5,-11,-2,-.65], [24,-2,.35,.71,9,13,-18,1,-.72]],
 [-14,8,-7,[15,-34,-1.83,-.16,-5,1,26,-22,.24], [38,-28,-.09,.22,5,0,6,-6,-.24], [35,-17,.13,.38,6,5,-10,-3,-.65]],
 [6,14,7,[0,-14,.34,-.17,-3,10,20,-19,-.36], [41,-21,-.57,.47,6,5,-3,-15,.41], [19,-50,-1.81,-.14,3,-1,-9,-22,.56]],
 [-5,12,-12,[1,-46,-2.68,-.37,-6,3,24,-18,.29], [38,-24,-.36,.35,4,3,-7,-3,-.58], [19,-8,.43,.47,3,6,8,-11,-.17]]
],
[ // Middle line
 [0,7,-8,[14,-35,-1.85,-.17,-4,0,12,-14,.21], [39,-16,.04,.35,5,4,-6,-5,-.45], [24,-5,.55,.49,5,8,-10,3,-.52]],
 [-8,8,5,[12,-9,.68,.12,-4,6,13,-18,-.28], [35,-14,-.11,.26,4,4,-4,-12,.17], [17,-36,-1.24,.05,1,0,3,-20,.48]],
 [4,14,2,[3,-19,-.08,-.26,-7,4,16,-11,.18], [43,-18,.08,.44,8,6,-8,-9,-.19], [40,-17,.16,.41,9,6,-13,-1,-.5]],
 [23,-5,-6,[18,-32,-1.1,.18,3,6,-5,-2,-.51], [31,-16,-.04,.04,-1,5,10,-10,.15], [15,-6,.31,-.19,-7,3,18,-16,.37]],
 [21,12,-12,[0,-45,-2.78,-.33,-5,-1,11,-16,.35], [40,-18,-.04,.5,7,7,-13,-4,-.66], [22,-3,.36,.63,8,10,-16,4,-.78]],
 [-2,8,8,[7,-4,.59,.29,-7,10,15,-18,-.35], [37,-13,-.17,.36,4,5,-4,-5,-.11], [13,-43,-2.15,-.28,0,-1,6,-21,.48]],
 [31,19,5,[-7,-24,-.42,-.4,-7,3,21,-7,.17], [45,-21,.07,.54,8,9,-13,0,-.56], [40,-22,-.14,.52,9,8,-17,-7,-.5]],
 [-12,9,-5,[17,-33,-1.34,-.05,-2,1,14,-10,.13], [36,-18,.13,.23,4,3,-2,-5,-.27], [15,-9,.77,.32,2,6,9,-15,-.11]],
 [10,12,8,[4,-8,.52,-.06,-5,9,5,-21,-.16], [41,-15,-.18,.43,7,8,-7,-14,.03], [26,-40,-1.41,.05,3,-1,-8,-20,.43]],
 [-7,10,1,[9,-15,.14,-.14,-4,7,22,-13,.53], [39,-23,.23,.29,7,7,1,-14,-.2], [33,-12,.36,.46,7,10,-17,-3,-.66]],
 [33,18,-8,[-9,-35,-3.11,-.42,-8,5,20,-18,.43], [44,-20,.03,.59,8,8,-12,-6,-.7], [25,0,.28,.72,10,14,-21,4,-.85]],
 [-17,9,6,[8,-15,-.36,-.14,-4,5,24,-14,.34], [37,-16,-.09,.3,6,3,8,-13,.16], [22,-30,-.95,.12,4,3,-3,-16,.27]],
 [13,14,-5,[13,-45,-2.46,-.22,-5,1,16,-6,.48], [42,-17,-.04,.51,7,6,-11,1,-.48], [35,-5,.38,.6,8,10,-8,5,-.72]],
 [6,10,10,[-3,-9,.47,-.36,-7,8,25,-19,.04], [40,-12,-.24,.36,5,6,0,-9,-.35], [9,-42,-2.13,-.24,2,0,12,-19,.57]]
],
[ // Lower line
 [10,8,-7,[18,-27,-1.40,.05,-3,3,14,-12,.18], [39,-10,.26,.44,5,9,-5,-8,-.44], [26,-2,.39,.55,6,12,-10,1,-.72]],
 [16,5,6,[12,-1,.62,.27,-5,10,21,-18,-.28], [32,-6,.13,.26,3,11,-4,-17,.16], [17,-27,-.82,.05,1,5,3,-21,.48]],
 [4,13,4,[6,-15,.23,-.14,-7,6,15,-10,.31], [43,-11,.18,.5,7,12,-10,-6,-.41], [37,-8,.31,.6,9,13,-16,1,-.61]],
 [-9,-3,-5,[11,-34,-1.23,-.09,1,2,2,-5,-.29], [32,-5,.32,.13,-1,7,9,-16,.32], [15,-1,.46,-.22,-8,7,19,-14,.44]],
 [26,11,-11,[1,-41,-2.67,-.32,-6,1,19,-9,.57], [41,-10,.31,.56,8,10,-13,0,-.63], [23,-1,.37,.67,10,15,-18,2,-.78]],
 [8,9,6,[2,-4,.48,.03,-6,9,9,-16,-.42], [37,-4,.14,.37,5,11,-7,-17,.06], [24,-32,-1.12,.16,3,1,-12,-20,.55]],
 [22,16,9,[-4,-16,.29,-.27,-7,5,23,-11,.26], [44,-13,.22,.55,7,14,-14,-5,-.41], [40,-15,.18,.5,8,12,-16,-11,-.53]],
 [0,6,-9,[21,-27,-1.52,.13,-1,4,7,-9,-.09], [36,-11,.29,.38,5,10,-5,-12,-.28], [16,-3,.57,.37,3,11,-7,-15,-.45]],
 [1,12,6,[13,-4,.45,.31,-3,8,19,-12,-.2], [39,-8,.14,.48,8,12,-6,-14,.08], [20,-37,-1.63,-.03,4,2,-12,-21,.58]],
 [12,11,-5,[14,-24,-.76,-.11,-5,2,16,-10,.3], [40,-16,.37,.32,6,11,-7,-11,-.16], [36,-9,.43,.46,7,12,-14,-2,-.49]],
 [32,18,-10,[-4,-45,-2.95,-.37,-7,0,13,-9,.35], [43,-13,.33,.54,9,12,-12,-6,-.56], [21,1,.3,.71,11,16,-18,5,-.73]],
 [-9,9,-5,[21,-32,-1.61,.06,-3,5,19,-21,.43], [36,-8,.27,.34,6,8,-6,-12,-.27], [24,-4,.59,.38,6,9,-4,-7,-.39]],
 [2,13,10,[5,-4,.69,.19,-6,8,24,-14,-.38], [39,-5,.14,.42,7,12,1,-13,.04], [28,-28,-.84,.2,3,6,-9,-18,.43]],
 [-3,11,-8,[5,-32,-2.04,-.31,-8,5,26,-12,.49], [41,-16,.42,.49,6,10,-5,-11,-.11], [31,0,.33,.6,6,13,-10,-4,-.56]]
]];
function blend(a,b,t){return a.map((v,i)=>lerp(v,b[i],t))}
function poseCurve(a,b,c,d,t){
 t=sat(t);
 let s=t*t*(3-2*t),f=t*(1-t);
 return b.map((v,i)=>{
  const p=v-a[i],q=c[i]-v,r=d[i]-c[i];
  return v+q*s+f*((1-t)*(p*q>0?2*p*q/(p+q):0)-t*(q*r>0?2*q*r/(q+r):0))
 })
}
// Close shield actions keep the far arm folded. The leading shoulder and
// shield boss describe the action while the rear boot anchors the weight.
const shieldActions=[
 [0,13,-3,[8,-27,-1.76,-.26,-7,7,7,-19,-.45],[6,-29,-1.34,.47,9,6,39,-16,.24],[3,-18,-1.88,.54,8,9,32,-9,.43]],
 [22,17,4,[9,-34,-1.43,-.19,-6,10,9,-6,-.76],[7,-22,-2.23,.4,9,3,39,-22,-.13],[13,-30,-2.1,.28,6,1,30,-23,.38]],
 [-12,11,0,[5,-22,-1.46,-.32,-5,4,11,-24,.53],[8,-30,-2.14,.45,9,9,40,-12,.37],[7,-22,-1.83,.56,10,12,28,-6,.61]]
];
function shieldTrack(a){
 let n=a.guardAnswer?1:0;
 if(a.lastShove===n)n=2;
 a.lastShove=n;
 return {id:42+n,track:shieldActions[n]}
}
function restPose(a){
 let t=world+2.74*a.i,breath=sin(t*3.27),wave=sin(t*2.28),p=a.stride*TAU,pace=a.run;
 let hold=a.brace,tilt=a.focus,flinch=sat(a.shieldHit/.332);
 let idle=[23+1.7*wave+pace*4*cos(p),-19+breath*2+tilt*6+pace*3*sin(p),
  -.89+.107*wave+tilt*.42+pace*.15*cos(p),.07+.044*wave+pace*a.dir*Math.sign(a.vx)*.16,1.5*wave+pace*2*sin(p),
  .8+breath*1.28+pace*(2.6+1.7*cos(p*2)),9+2*breath+2*pace,-7+1.3*wave+tilt*4,-.17+.057*breath];
 let flick=sin(PI*sat(a.deflect/.201));
 let guard=[13+tilt*4,-34+tilt*11,-1.12+tilt*.36,-.05+.09*tilt-flinch*.21,-3-flinch*4,4+tilt*4+flinch*4,22+6*flick-8*flinch,-17+tilt*12-5*flick,.06-.24*tilt+flick*.29+flinch*.28];
 if(a.riposte){
  let snap=ease(.21,.65,a.riposte);
  guard[6]+=snap*8;guard[7]-=snap*3;guard[8]-=snap*.44;
  guard[3]+=snap*.21;hold=max(hold,snap*.96)
 }
 let body=blend(idle,guard,max(hold,flinch));
 if(a.dash>0){
  let slide=sin(PI*(1-sat(a.dash/.202)));
  body=blend(body,a.dashDir===a.dir?[27,-16,-.39,.5,6,9,15,-14,.14]:[18,-24,-.58,-.37,-5,6,23,-14,-.3],slide)
 }
 if(a.reaction){
  let r=a.reaction,u=world-r.time;
  if(u<r.dur){
   let hit=r.pose;
   body=u<r.in?blend(r.from,hit,ease(0,r.in,u)):blend(hit,body,ease(r.in+.067,r.dur,u))
  }
 }
 if(a.ko){
  let u=ease(.09,.57,a.ko);body=blend(body,[24,-7,.495,.51,0,16+1.6*sin(a.ko*21)*exp(-max(0,a.ko-.54)*11),2,-3,-.43],u)
 }
 if((mode==='fall'||mode==='result')&&a.i===winner){
  let u=ease(.24,.82,age+(mode==='result'?.97:0));
  body=blend(body,[17,-47,-1.32,-.12,-2,-1,-4,-1,-.28],u)
 }
 return body
}
// Project a nearer contact into depth. Short exchanges fold the elbow and
// rotate the torso back, and a blocked swing rebounds along its own arc.
function movePose(p,t,home){
 let q=trackPose(p,t,home),u=t-p.wind;
 if(p.shove)return q;
 let amount=ease(-p.arc*.76,-.004,u)*(1-ease(p.follow*.45,p.follow+p.rest*.75,u));
 if(amount>0){
  let space=p.gap??abs(fighters[0].x-fighters[1].x);
  let extra=max(0,q[0]+q[4]+52*cos(q[2])-space+3);
  let fold=amount*min(extra,35);
  q[0]-=fold*.48;q[4]-=fold*.115;q[3]-=fold*.0032;
  q[1]+=sin(q[2])*fold*.22;
  if(p.checked&&u>0){
   let bounce=ease(0,.11,u)*(1-ease(.129,p.follow+p.rest,u));
   q[0]-=bounce*7;q[1]-=bounce*8;q[2]-=bounce*.74;q[3]-=bounce*.27;q[4]-=bounce*5
  }
 }
 return q
}
function trackPose(p,t,home){
 const [delay,drive,bow,load,strike,finish]=p.track;
 let A=p.from,B=load,C=strike,D=finish,E=home;
 let start=p.wind-p.arc;
 if(t<start){
  let u=sat(t/max(.001,start-.065)),q=poseCurve(A,A,B,B,u);
  q[1]+=sin(PI*u)**2*bow*.61;q[2]-=sin(PI*u)**2*bow*.031;
  q[6]+=sin(PI*u)*4;q[5]+=sin(PI*u)*2.1;
  return q
 }
 if(t<p.wind){
  let u=sat((t-start)/p.arc),q=poseCurve(B,B,C,D,u**1.06);
  let led=sin(PI*u)**2;
  q[0]+=led*abs(bow)*.46;q[1]+=led*bow;
  q[2]+=led*(B[2]-C[2])*.084;
  q[3]+=led*(C[3]-B[3])*.133;
  q[4]+=led*(C[4]-B[4])*.15;
  q[6]-=led*3;
  return q
 }
 if(t<p.wind+p.follow){
  let u=(t-p.wind)/p.follow;
  let q=poseCurve(B,C,D,D,u);
  q[0]+=sin(PI*u)**2*1.5;q[4]+=sin(PI*u)**2*1.75;
  return q
 }
 let u=sat((t-p.wind-p.follow-.057)/max(.04,p.rest-.057));
 let q=poseCurve(D,D,E,E,u);
 q[1]+=sin(PI*u)**2*bow*.57;q[6]+=4*sin(PI*u);q[5]+=sin(PI*u)*1.75;
 return q
}
function pose(a){
 let ready=restPose(a);
 return a.attack?movePose(a.attack,a.attack.t,ready):ready
}
function react(a,kind,line,power=1){
 let from=pose(a),target,dur=.315,inside=.075;
 if(kind==='shoved'){
  target=[4,-8,.35,-.52,-9,7,-12,-2,.64];dur=.61;inside=.096
 }else if(kind==='bound'){
  target=[9,-44+line*7,-2.03+line*.6,-.38,-8,3,2,-6,-.64];dur=.69;inside=.118
 }else if(kind==='broken'){
  target=[8,-14,.26,-.49,-6,10,-15,6,-.79];dur=.72;inside=.145
 }else if(kind==='stop'){
  target=[17,-33+line*6,-1.42+line*.49,-.13,-3,4,2,-11,-.14];dur=.31;inside=.109
 }else{
  target=line<0?[7,-16,.11,-.53,-6,1,-10,-1,-.58]:line>0?[18,-27,-1.45,.28,-8,13,0,0,.52]:[17,-4,.45,-.34,-7,6,-9,2,-.34];
  dur=power>1?.577:.406;inside=power>1?.128:.09
 }
 let compression=kind==='bound'?.21:kind==='stop'?.17:kind==='shoved'?.69:kind==='broken'?.55:power>1?.49:.42;
 a.reaction={from,pose:target,dur,in:inside,time:world-inside*compression};a.attack=null
}
// Foot targets live in arena coordinates. One ankle stays planted through the
// weight transfer, then the other catches up on its own time curve.
function footwork(a,dt){
 let dir=a.dir,forward=dir*a.vx,shifting=abs(forward)>21;
 let pair=a.feet,p=a.attack;
 for(let i=0;i<2;i++){
  let f=pair[i],other=pair[1-i],lead=i===0,reach=lead?16:-17;
  if(p){
   let strength=ease(p.wind-p.arc-.12,p.wind+.02,p.t)*(1-ease(p.wind+p.follow,p.end,p.t));
   reach+=(lead?1:-.39)*(p.heavy?10:6)*strength
  }
  reach+=(lead?1:-1)*(a.brace*2+a.run*2.3);
  if(a.ko)reach=lead?23:-23;
  let wanted=a.x+reach*dir;
  if(!f.dur){
   let waiting=other.dur&&other.t<other.dur*.8,dx=wanted-f.x;
   let first=(forward>0)===lead;
   if(abs(dx)>(shifting?(first?4:8):a.ko?2:4)&&(!waiting||abs(dx)>20||a.stun)){
    f.dur=a.dash?.076:shifting?.111:.145;f.t=0;f.start=f.x;
    f.goal=clamp(wanted+a.vx*f.dur*.79,a.x-41,a.x+41);
    f.raise=a.stun?2.8:shifting?7:3.7
   }
  }
  if(f.dur){
   f.t+=dt;let u=sat(f.t/f.dur);f.x=lerp(f.start,f.goal,smooth(u));
   f.h=sin(PI*u)*f.raise;f.r=sin(PI*2*u)*.23;
   if(u===1){
    f.dur=0;f.h=0;f.r=0;
    if(shifting&&a.run>.13&&!a.stun&&!a.ko){sfx('step',a.run*.79);if(a.run>.62)burst(f.x,1,'earth',-Math.sign(a.vx),3)}
   }
  }
  let d=(f.x-a.x)*dir;f.x=a.x+dir*clamp(d,lead?1:-30,lead?30:-1)
 }
}
