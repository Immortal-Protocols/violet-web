const {start}=require('./chrome.cjs'),{buildSync}=require('esbuild')
;(async()=>{
 const {page,browser}=await start(960,480)
 try{
 for(const slug of ['hunted']){
   const source=buildSync({entryPoints:[slug+'.js'],write:false,bundle:true,define:{TESTING:'true'}}).outputFiles[0].text
   await page.goto('about:blank')
   await page.setContent('<canvas></canvas>')
   await page.addScriptTag({content:'window.requestAnimationFrame=()=>0;let seed=507;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);'+source})
   await page.waitForFunction(()=>window.test,{polling:50,timeout:14000})
   console.log(slug,await page.evaluate(slug=>{
     const {game:g,a,simulate:S}=test
     const check=(x,msg)=>{if(!x)throw Error(msg)}
     const debug=()=>g.debug()
     g.key('Enter')
     if(slug==='hunted'){
       check(debug().p.hp===1&&debug().p.ammo===6,'one life and fresh start')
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
       check(debug().ink.drops.length&&debug().ink.blots.length,'missing ink')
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
       rider.cool=30
       for(let i=0;i<300&&g.state()==='play';i++)S(8)
       check(g.state()==='caught'&&rider.hp===0,'first catch must end the run')
       S(65)
       check(debug().lamp.floor>0,'lamp not dropped')
       const lower=debug().fall.y
       S(40);check(debug().fall.y<lower-9,'missing lift')
       S(38);check(debug().ink.drops.length,'missing capture impact')
       S(230);check(g.state()==='lost','capture never ended')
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
       let rear=false
       for(let i=0;i<120*54;i++){
         const {fiends}=debug()
         if(fiends.some(v=>v.behind&&v.y>testPlayer.y+170)){rear=true;break}
         a.t+=a.dt;g.step(a.dt)
       }
       check(rear,'rear approach')
       g.home();g.key('Enter');S(1)
       const {p:hero,roads,send}=debug()
       const base=roads.barriers.find(o=>o.y===-1080&&!o.tree)
       hero.x=base.x;hero.y=base.y+45
       a.keys.add('KeyW');S(80);a.keys.clear()
       check(hero.y>=base.y+base.r+hero.radius-.01,'post contact')
       const idle=hero.y;S(4)
       check(Math.abs(hero.y-idle)<.01,'drift after release')
       a.fingers.set(1,{x:14,y:0,X:0,Y:0})
       S(28);a.fingers.clear()
       check(hero.x-base.x>1&&hero.x-base.x<9,'analogue drag')
       // Pick a trunk with room on either side. A direct line must fail,
       // the pursuer must go around, and its feet must stay outside the bark.
       const tree=roads.barriers.find(o=>o.tree&&o.y> -5080&&o.y< -2300&&Math.abs(o.x)<260&&
         [-1,1].every(s=>roads.clear(o.x+61*s,o.y,o.x+61*s,o.y,17))&&
         roads.clear(o.x-62,o.y+55,o.x+62,o.y+55,16)&&
         roads.clear(o.x-62,o.y-55,o.x+62,o.y-55,16))
       check(tree,'missing trunk fixture')
       g.home();g.key('Enter');S(1)
       const player=debug().p
       player.x=tree.x+61;player.y=tree.y;player.cool=50
       send(0)
       const foe=debug().fiends[0]
       foe.x=tree.x-61;foe.y=tree.y;foe.age=1;foe.wait=7
       check(!roads.clear(foe.x,foe.y,player.x,player.y,0),'through-tree line of sight')
       let bend=0
       for(let n=0;n<470;n++){
         g.step(a.dt)
         check(Math.hypot(foe.x-tree.x,foe.y-tree.y)>=tree.r+foe.radius-.04,'pursuer inside tree')
         bend=Math.max(bend,Math.abs(foe.y-tree.y))
       }
       check(foe.x>tree.x&&bend>tree.r+foe.radius-.1,'did not navigate around tree')
       g.home();g.key('Enter')
       send(0)
       const herald=debug().fiends[0]
       herald.x=68;herald.y=0;herald.age=1;herald.wait=0
       S(9);check(herald.attack>0,'no warning')
       S(44);check(herald.attack===0&&herald.hp<herald.maxHp,'no interruption')
       S(350);check(herald.dead>1&&herald.landed,'no landing')
       check(debug().ink.drops.length===0,'continued splashes')
       // Movement suppresses fire, then releasing turns the original rider.
       g.home();g.key('Enter');S(1)
       const {p:still,send:spawnOne,fiends:group}=debug()
       spawnOne(0)
       const q=group[0];q.x=112;q.y=0;q.age=3;q.wait=5;q.heading=Math.PI;q.stun=4
       a.keys.add('KeyW');S(63);a.keys.clear()
       check(still.ammo===6&&q.hp===4,'fired while walking')
       S(51);check(still.ammo===5&&q.hp===3,'failed to defend after release')
       still.ammo=1;S(50);check(still.ammo===0&&still.load>0,'missing reload')
       q.dead=1.3;S(120);check(still.ammo===6&&!still.load,'reload incomplete')
       // A resting hunter in reach is just as dangerous as a lunge.
       for(let i=0;i<4;i++){
         g.home();g.key('Enter');S(1)
         const {p,send,fiends}=debug()
         send(i)
         const b=fiends[0];b.y=p.y+(i%2?1:-1)*(p.radius+b.radius+2);b.x=p.x
         S(1);check(g.state()==='caught'&&p.hp===0,'close contact '+i)
         for(let j=0;j<6;j++){
           S(42)
           const f=debug().fall
           check(Number.isFinite(f.x+f.y+b.pose.gape),'detached jaw '+i)
         }
         S(116);check(g.state()==='lost','not taken '+i)
       }
       g.home();g.key('Enter');S(1)
       const {p:back,send:spawn,fiends:list}=debug()
       back.x=base.x+36;back.y=base.y;spawn(0)
       list[0].x=base.x-35;list[0].y=base.y;list[0].stun=3
       S(95);check(back.ammo===6&&list[0].hp===4&&g.state()==='play','through-post contact')
       g.home();g.key('Enter')
       for(let i=0;i<4;i++){
         const {p,posts,lane}=debug()
         p.x=lane(posts[i])[0]-(i===3?0:39);p.y=-posts[i]+35
         S(4)
       }
       check(g.state()==='dawn','daybreak')
       g.down({x:200,y:404})
       check(g.state()==='play'&&debug().lit===0&&debug().p.hp===1,'replay')
       console.log('PASS contact, analogue walk, stop, pursuit, warning, interruption, landing')
       return 'one catch, four captures, release and reload, rage, rear wave, guide, trunk collision, off-road, offscreen entry, '+testDrops+' airborne marks, dropped lantern, capture and end passed'
     }
   },slug))
 }
 }finally{await browser.close()}
})()
