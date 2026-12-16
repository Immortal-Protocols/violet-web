const {start}=require('./chrome.cjs'),{buildSync}=require('esbuild')
;(async()=>{
 const {page,browser}=await start(400,800,1.5)
 try{
   await page.setContent('<canvas></canvas>')
   const source=buildSync({entryPoints:['hunted.js'],bundle:true,write:false,define:{TESTING:'true'}}).outputFiles[0].text
   await page.addScriptTag({content:'window.requestAnimationFrame=()=>0;'+source})
   await page.waitForFunction(()=>window.test,{polling:50,timeout:5500})
   console.log(await page.evaluate(()=>{
     const {game:g,a,draw}=test
     const check=(x,msg)=>{if(!x)throw Error(msg)}
     const tick=()=>{a.t+=a.dt;g.step(a.dt)}
     let steps=0,planted=0
     for(let kind=0;kind<4;kind++){
       g.home();g.key('Enter')
       const d=g.debug();d.p.cool=40;d.send(kind)
       const b=d.fiends[0]
       b.x=20;b.y=-298;b.age=1;b.wait=12;b.heading=1.58
       tick()
       check(b.legs.length===[8,10,8,12][kind],'leg count')
       const height=b.pose.center[2]
       let landings=0
       for(let j=0;j<155;j++){
         const before=b.legs.map(l=>[l.start,...l.toe])
         tick()
         for(const side of [-1,1])check(b.legs.filter(l=>!l.start&&l.side===side).length>=2,'support lost')
         for(const [i,l] of b.legs.entries()){
           check([...l.toe,...b.pose.center].every(Number.isFinite),'invalid pose')
           if(!l.start){
             check(l.toe[2]===0,'planted above ground')
             if(before[i][0]){steps++;landings++;check(d.roads.clear(...l.toe.slice(0,2),...l.toe.slice(0,2),2),'toe in barrier')}
             else {check(l.toe[0]===before[i][1]&&l.toe[1]===before[i][2],'foot slide');planted++}
           }
         }
       }
       check(landings>=b.legs.length,'no gait')
       b.hp=0;b.dead=.001;b.fallSide=1;b.span=1
       for(let i=0;i<162;i++)tick()
       check(b.pose.center[2]<height*.25&&b.pose.fall===1,'collapse')
       const resting=JSON.stringify(b.pose)
       for(let i=0;i<30;i++)tick()
       check(resting===JSON.stringify(b.pose),'corpse twitch')
     }
     g.home();g.key('Enter')
     const d=g.debug()
     d.cam.x=d.p.x=d.lane(5660)[0];d.p.y=-5558;d.cam.y=-5600
     check(!!d.world.grove,'WebGL2 unavailable')
     // At 1.5x an even travel distance is also a whole device pixel shift.
     const frame=(u)=>{
       d.cam.x=d.p.x+u;draw()
       const {c}=a
       return c.getImageData(146-1.5*u,235,306,314).data
     }
     const before=frame(0),after=frame(32)
     let diff=0,n=0
     for(let i=0;i<before.length;i+=4){diff+=Math.abs(before[i]-after[i]);n++}
     check(diff/n<3,'chapel changed in translation '+diff/n)
     return {steps,planted,averageChapelDifference:diff/n}
   }))
 }finally{await browser.close()}
})()
