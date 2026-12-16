module.exports=async(p,snap)=>{
 await p.evaluate(()=>{
  let t=0;window.rdates=[];window.times=[];let one=t=>{if(window.pr)rdates.push(t-pr);window.pr=t;requestAnimationFrame(one)};requestAnimationFrame(one);
  let real=hit;hit=(a,b,m)=>{real(a,b,m);times.push([+matchTime.toFixed(2),a.i,m.kind,b.life,b.guard,round(a.x),round(b.x),b.on])}
 });
 let press=k=>p.keyboard.press(k),kd=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k),delay=t=>p.waitForTimeout(t);
 await press('Enter');await kd('d');await delay(260);await press('j');await up('d');
 await delay(163);await press('j');await delay(247);await press('j');
 await delay(240);await snap('testing');
 await kd('a');await delay(320);await press('w');await delay(150);await up('a');await delay(360);
 await snap('perch');await delay(500);await press('d');await kd('d');await delay(125);await press('l');await delay(330);await up('d');
 await kd('k');await delay(530);await up('k');await press('j');await delay(255);await press('j');await delay(225);await press('j');await delay(650);
 await snap('midfight');
 for(let i=0;i<29;i++){
  if(!await p.evaluate(()=>mode==='fight'))break;
  if(i%6===0){await kd('d');await delay(197);await up('d')}
  await press(i%6===4?'l':'j');await delay(197)
 }
 await delay(1300);await snap('finish');
 console.log(await p.evaluate(()=>({m:mode,life:fighters.map(o=>o.life),times,fps:rdates.length*1000/rdates.reduce((a,b)=>a+b)})))
}
