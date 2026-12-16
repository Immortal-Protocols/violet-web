const {start}=require('./chrome.cjs'),{buildSync}=require('esbuild')
;(async()=>{
 const {page,browser}=await start(960,480)
 try{
 for(const slug of ['fight']){
   const source=buildSync({entryPoints:[slug+'.js'],write:false,bundle:true,define:{TESTING:'true'}}).outputFiles[0].text
   await page.goto('about:blank')
   await page.setContent('<canvas></canvas>')
   await page.addScriptTag({content:'window.requestAnimationFrame=()=>0;'+source})
   await page.waitForFunction(()=>window.test,{polling:50,timeout:5000})
   console.log(slug,await page.evaluate(slug=>{
     const {game:g,a,simulate:S}=test
     const check=(x,msg)=>{if(!x)throw Error(msg)}
     const debug=()=>g.debug()
     g.key('Enter')
     if(slug==='hunted'){
       check(debug().p.hp===5,'initial hearts')
       S(230)
       check(debug().guide.distance>180,'guide too close')
       a.keys.add('KeyD');S(204)
       let {p,lane,guide}=debug()
       check(p.x>lane(-p.y)[1]+28,'corn barrier')
       check(Math.abs(guide.x-p.x)<180,'moth lost')
       a.keys.clear();S(234)
       const b=debug().fiends[0]
       check(b&&b.y<p.y-490&&Math.abs(b.heading-Math.atan2(p.y-b.y,p.x-b.x))<.28,'spawns in frame')
       a.keys.clear()
       S(1)
       for(let i=0;i<98&&!debug().ink.drops.length;i++)S(10)
       check(debug().ink.drops.length&&debug().ink.stains.length,'missing ink')
       check(b.hit>0&&b.hp<b.maxHp&&b.alarm>0,'anger and visible recoil')
       const testDrops=debug().ink.drops.length
       const ink=debug().ink
       for(let i=0;i<22;i++)ink.step(1)
       check(ink.stains.length,'blood lost too early')
       for(let i=0;i<13;i++)ink.step(1)
       check(!ink.stains.length,'blood leak')
       g.home();g.key('Enter');S(50)
       const {p:traveller,posts}=debug()
       for(let j=0;j<3;j++){
          traveller.x=lane(posts[j])[0]+21;traveller.y=-posts[j]-65
          check(Math.hypot(debug().guide.x-traveller.x,debug().guide.y-traveller.y)>240,'test needs distant moth')
          S(2);check(debug().lit===j+1,'lantern '+j+' requires moth')
       }
       g.home();g.key('Enter');S(50)
       const rider=debug().p
       rider.hp=1;rider.cool=30
       for(let i=0;i<300&&g.state()==='play';i++)S(8)
       check(g.state()==='caught','missed capture')
       S(65)
       check(debug().lamp.floor>0,'lamp not dropped')
       S(60);check(debug().ink.drops.length,'missing bite impact')
       S(212);check(g.state()==='lost','capture never ended')
       g.home();g.key('Enter')
       const {p:walker,world}=debug()
       check(world.rows.filter(q=>q.tree).length===world.logs.filter(q=>q.tree).length,'unregistered tree')
       const trunk=world.logs.find(q=>q.tree&&Math.abs(q.x)<150&&q.y< -2800)
       walker.x=trunk.x;walker.y=trunk.y+trunk.r+15
       a.keys.add('KeyW')
       S(34)
       check(Math.hypot(walker.x-trunk.x,walker.y-trunk.y)>=trunk.r+8.98,'walked through trunk')
       a.keys.clear()
       g.home();g.key('Enter')
       const testPlayer=debug().p
       testPlayer.y=-410
       testPlayer.ammo=1
       let rear=false,reload=false
       for(let i=0;i<120*54;i++){
         const {fiends}=debug()
         if(fiends.some(v=>v.behind&&v.y>testPlayer.y+170)){rear=true;break}
         if(testPlayer.load>.8)reload=true
         if(reload&&!testPlayer.load)check(testPlayer.ammo>0,'empty after reload')
         a.t+=a.dt;g.step(a.dt)
       }
       check(rear&&reload,'rear wave and reload')
       return 'five hearts, reload, rage, rear wave, guide, trunk collision, off-road, offscreen entry, '+testDrops+' airborne marks, dropped lantern, capture and end passed'
     }
     function pair(id=0){
       a.keys.clear();g.home();g.key('Enter');S(145)
       const [b,e]=debug().foes;e.next=10;b.x=396;e.x=488
       return [b,e]
     }
     let [b,e]=pair()
     const jab=()=>{e.intent='in';e.buffer='punch';e.bufferTime=.2}
     jab();S(10);a.keys.add('KeyS');S(10)
     check(b.action?.counter&&b.hp===b.life,'perfect block')
     S(23);check(e.vy< -250&&e.bone>0&&e.hp<e.life,'riposte launches')
     S(32);check(e.y<302&&e.hatLift>0,'hat rise and launch')
     S(105);check(e.y===352&&e.hatLift<1,'settle')
     ;[b,e]=pair()
     jab();S(8);g.down({x:733,y:396});S(14)
     check(b.action?.counter&&b.hp===b.life,'single tap counter')
     ;[b,e]=pair()
     const guard={x:733,y:396}
     g.down(guard);a.fingers.set(1,guard);S(48);jab();S(25)
     check(b.block>.92&&b.guard<1&&b.hp===b.life&&!b.action,'held guard must not counter')
     a.fingers.clear();S(19);g.down({x:862,y:373});S(23);check(e.hp<e.life,'touch strike')
     const finish=[]
     for(const [second,third,expect] of [[0,0,'rush'],[0,0,'upper'],[1,1,'hammer'],[-1,-1,'hook'],[1,-1,'scythe'],[-1,1,'pendulum']]){
       g.home();if(finish.length===1||finish.length===2)g.key('KeyD')
       ;[b,e]=pair()
       for(let n=0;n<3;n++){
          const side=[0,second,third][n]
          if(side)a.keys.add(side>0?'KeyD':'KeyA')
          g.key('KeyJ');a.keys.clear();S(2)
          if(n===2)finish.push(b.action?.move)
          for(let j=0;j<120&&b.action;j++)S(1)
       }
       check(finish.at(-1)===expect,'wrong move '+finish)
       check(e.hp<e.life-20,'combo misses '+expect)
     }
     ;[b,e]=pair()
     a.keys.add('KeyS');S(42)
     check(b.block>.96&&b.y===352&&!b.crouch,'standing guard')
     a.keys.clear();S(25)
     const stick={X:120,Y:375,x:120,y:375}
     g.down(stick);a.fingers.set(91,stick)
     const strike=()=>g.down({x:862,y:373})
     strike();S(12);stick.x=157;strike();S(10);stick.x=84;strike()
     let special=false
     for(let i=0;i<70;i++){
       S(2)
       if(b.action?.move==='scythe'&&b.action.connected)special=true
     }
     check(special,'touch direction buffer')
     a.fingers.clear()
     ;[b,e]=pair()
     for(let key of ['', 'KeyD', 'KeyA']){
       if(key)a.keys.add(key)
       g.key('KeyJ')
       a.keys.clear();S(22)
     }
     for(let i=0;i<74&&!b.action?.special;i++)S(1)
     check(b.action?.move==='scythe','launch setup')
     for(let i=0;i<80&&b.action&&!b.action.struck;i++)S(1)
     check(b.action?.connected,'launch missed')
     g.key('KeyJ')
     for(let i=0;i<80&&b.action?.move!=='spike';i++)S(1)
     check(b.action?.move==='spike','missing aerial finish')
     S(22)
     check(b.action?.connected&&e.vy>0,'aerial finish misses')
     for(const [key,move] of [['KeyD','body'],['KeyA','check'],['KeyW','upper'],['','jab']]){
       ;[b,e]=pair()
       if(key)a.keys.add(key)
       g.key('KeyJ');S(3)
       check(b.action?.move===move,'ground direction '+move)
     }
     for(const [key,move] of [['KeyD','dive'],['KeyA','wheel'],['KeyW','upper'],['','hammer']]){
       ;[b,e]=pair()
       g.key('KeyW');S(36)
       check(b.y<293&&debug().liftCam>0,'jump camera')
       if(key)a.keys.add(key)
       g.key('KeyJ');S(2)
       check(b.action?.move===move&&b.action.air,'air direction '+move)
     }
     ;[b,e]=pair()
     e.hp=2;g.key('KeyJ');S(23)
     check(g.state()==='ko'&&debug().freeze>.26,'finisher')
     S(68);check(e.rag&&e.rag.pts.every(p=>Number.isFinite(p.y)),'fall')
     return 'air and ground directions, jump camera, finish, counter, sustained block, touch strike, hat, landing, combos '+finish+' passed'
   },slug))
 }
 }finally{await browser.close()}
})()
