// A small acoustic palette. All waveforms and resonances are made here.
let ac,master,noise,muted=false;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('violet-buda-'+k))??d}catch{return d}},
 save=(k,v)=>{try{localStorage.setItem('violet-buda-'+k,JSON.stringify(v))}catch{}};
muted=!!read('mute',false);
window.violetSound?.bind(()=>!muted,soundSwitch);
function wake(){
 if(muted||!window.AudioContext)return;
 if(!ac){
  ac=new AudioContext();master=ac.createGain();master.gain.value=.5;
  const limit=ac.createDynamicsCompressor();limit.threshold.value=-16;limit.ratio.value=5;
  master.connect(limit);limit.connect(ac.destination);
  // Discrete early reflections followed by a diffuse outdoor return.
  const impulse=ac.createBuffer(2,round(ac.sampleRate*.86),ac.sampleRate);
  const echo=ac.createConvolver(),returnLevel=ac.createGain(),damp=ac.createBiquadFilter();
  let random=rng(9506);
  for(let channel=0;channel<2;channel++){
   let a=impulse.getChannelData(channel);
   for(let i=0;i<a.length;i++){
    let t=i/ac.sampleRate;
    if(t>.048)a[i]=(random()-.5)*.098*exp(-t*6.3);
   }
   for(let [t,g] of [[.061,.76],[.123,.49],[.205,.33],[.298,.21]])a[round((t+.009*channel)*ac.sampleRate)]=g;
  }
  echo.normalize=false;echo.buffer=impulse;damp.type='lowpass';damp.frequency.value=3500;
  returnLevel.gain.value=.16;master.connect(echo);echo.connect(damp);damp.connect(returnLevel);returnLevel.connect(limit);
  noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
function env(wait,dur,vol,attack=.004){
 let a=ac.createGain(),t=ac.currentTime+wait;
 a.gain.setValueAtTime(.00001,t);a.gain.exponentialRampToValueAtTime(max(.00001,vol),t+attack);a.gain.exponentialRampToValueAtTime(.00001,t+dur);
 a.connect(master);return [a,t]
}
function tone(f,end,dur,v,wait=0,wave='sine',attack=.005){
 if(!ac||muted)return;
 let o=ac.createOscillator(),[a,t]=env(wait,dur,v,attack);o.type=wave;
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);
 o.connect(a);o.start(t);o.stop(t+dur+.01)
}
function rub(f,q,dur,v,wait=0,end=f){
 if(!ac||muted)return;
 let n=ac.createBufferSource(),filter=ac.createBiquadFilter(),[a,t]=env(wait,dur,v);
 filter.type='bandpass';filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(end,t+dur);
 filter.Q.value=q;n.buffer=noise;n.connect(filter);filter.connect(a);n.start(t,Math.random()*.25);n.stop(t+dur+.01)
}
function chime(f,vol=.09){
 [1,2.006,2.71,4.137].forEach((r,i)=>tone(f*r,f*r*.999,.85-i*.12,vol/(1+i*.72)))
}
function horn(seq,step,vol){
 seq.forEach((f,i)=>{
  if(!f)return;
  for(let n of [1,2,3,4]){
   let a=i*step,v=vol/[1,1.52,2.65,4.7][n-1],dur=i===seq.length-1?1.65:.81;
   tone(f*n*.996,f*n*1.009,dur,v,a,'sine',.033);
   tone(f*n*.499,f*n*.498,dur*.89,v*.38,a+.026,'triangle',.045);
   tone(f*n*.995,f*n*1.013,dur*.86,v*.35,a+.015,'sine',.042)
  }
 })
}
function soundSwitch(){
 muted=!muted;save('mute',muted);
 if(master)master.gain.value=muted?0:.5;
 if(!muted){wake();chime(784)}
}
function sfx(what,v=1){
 if(muted||!ac)return;
 switch(what){
 case 'step':
  rub(440,1.25,.137,.19*v);tone(164,59,.14,.077*v);rub(3400,2,.083,.07*v,.017);break;
 case 'sweep':
  rub(560,.97,.26,.27*v,0,2390);rub(1240,2,.211,.23*v,.03,407);tone(412,154,.17,.042*v,.03,'triangle');break;
 case 'leather':
  rub(337,1.1,.18,.26,0,1150);tone(184,88,.15,.086);break;
 case 'thump':
  tone(126,41,.37,.45);tone(68,34,.33,.25,.01);rub(322,.85,.26,.63);
  rub(1037,2,.14,.43,.02);tone(281,212,.3,.137,.026,'triangle');break;
 case 'power':
  tone(104,35,.41,.34);rub(377,1.11,.3,.5,.019);tone(53,38,.44,.189,.02);
 case 'hit':case 'finish':
  tone(169,43,.32,.36*v);tone(93,52,.35,.22*v,.02);rub(430,.74,.32,.57*v);
  rub(1480,1.13,.22,.44*v);rub(2500,2,.21,.23*v,.03);
  [614,971,1520,2753].forEach((f,i)=>tone(f,f*.966,.42-i*.04,.052*v/(i+1),.008*i));
  if(what==='finish'){rub(251,.5,.77,.56);tone(117,34,.67,.37,.03);chime(392,.078)}break;
 case 'shield':case 'parry':case 'break':
  rub(1800,1,.19,.44);tone(173,82,.23,.18);
  if(what==='shield'){rub(365,1.87,.26,.51);tone(227,197,.43,.1,.013);tone(162,83,.38,.16)}
  [645,1110,1607,2935,3899].forEach((f,i)=>tone(f*v,f*v*.99,(what==='parry'?1.29:.61)-i*.05,.115/(i+1)));
  if(what==='parry')chime(1046,.083);
  if(what==='break'){rub(380,.5,.74,.81);tone(283,57,.43,.14,0,'triangle');rub(2908,.65,.48,.41,.09)}
  break;
 case 'dash':rub(916,.74,.3,.27,0,197);tone(223,66,.18,.12);break;
 case 'wind':tone(473,725,.31,.068);rub(2909,2.2,.16,.19);break;
 case 'guard':tone(431,398,.19,.066);rub(1756,1.2,.131,.18);break;
 }
}
