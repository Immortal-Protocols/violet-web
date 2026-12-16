const assert=require("assert/strict");
module.exports=async(p,snap)=>{
 let err=[];p.on('pageerror',e=>err.push(e.message));
 const wait=async f=>p.waitForFunction(f,null,{timeout:8200});
 let tap=(x,y)=>p.touchscreen.tap(x,y);
 await p.setViewportSize({width:393,height:852});await p.waitForTimeout(400);
 await tap(28,790);assert.equal(await p.evaluate(()=>muted),true);
 await tap(26,787);assert.equal(await p.evaluate(()=>muted),false);
 await tap(363,791);assert.equal(await p.evaluate(()=>overlay),'help');
 await tap(190,503);assert.equal(await p.evaluate(()=>overlay),'');
 await tap(201,795);await wait(()=>mode==='ride'&&elapsed>.54);
 await tap(362,789);await wait(()=>overlay==='pause');await snap('pauseTrue');
 await tap(199,477);await wait(()=>overlay===''&&resumeIn<=0);
 await wait(()=>elapsed>ideal-.067);await tap(201,767);
 await wait(()=>mode==='score'&&elapsed>.79);await snap('scoreTrue');
 console.log(await p.evaluate(()=>[mode,comment,left,right]));
 assert.equal(await p.evaluate(()=>left),1);
 await tap(191,792);await wait(()=>mode==='ride');await p.setViewportSize({width:844,height:390});await p.waitForTimeout(450);await snap('rotate');
 await wait(()=>elapsed>ideal-.05);await tap(480,320);await wait(()=>mode==='score'&&elapsed>.78);await snap('scoreLandscape');
 assert.equal(await p.evaluate(()=>left),2);
 console.log('Sound, help, touch, pause, rotation and pass scoring verified',err);
 assert.equal(err.length,0)
}
