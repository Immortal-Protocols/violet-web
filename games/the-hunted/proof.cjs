const {start}=require('./chrome.cjs'),{buildSync}=require('esbuild'),assert=require('node:assert/strict')
;(async()=>{
 const {page,browser}=await start(960,480)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 try{
 for(const slug of ['hunted']){
   const bundle=buildSync({entryPoints:[slug+'.js'],bundle:true,write:false,define:{TESTING:'true'}}).outputFiles[0].text
   await page.goto('about:blank')
   await page.setContent('<canvas></canvas>')
   await page.addScriptTag({content:'window.requestAnimationFrame=()=>0;let state=1;Math.random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);'+bundle})
   await page.waitForFunction(()=>window.test,{polling:50,timeout:9800})
   let out=await page.evaluate((slug)=>{
    const {a,game:g,draw}=window.test,res=[]
    let step=(n)=>{for(let i=0;i<n;i++){a.t+=1/120;g.step(1/120)}}
    let press=(...cmds)=>{a.keys.clear();for(const s of cmds)if(s)a.keys.add('Key'+s)}
    for(let i=0;i<10;i++){
     g.home();press()
     g.key('Enter')
     let n=0,lit=0,fallen=0,dist=0,dis=0,maxhp=0,cleared=false
     for(;n<3300;n++){
       let d=g.debug()
       if(['done','dawn','lost'].includes(d.state||d.mode))break
       if(slug==='hunted'){
          let {p,fiends,world,lane}=d
          let nearest=Math.min(500,...fiends.filter(f=>!f.dead).map(f=>Math.hypot(f.x-p.x,f.y-p.y)))
          let x=lane(-p.y+40)[0]
          let st=world.logs.find(f=>f.y<=p.y&&f.y>p.y-64&&Math.abs(p.x-f.x)<f.r+13)
          if(st)x=st.x+Math.sign(lane(-st.y)[0]-st.x)*(st.r+22)
          if(i===0||i>1&&nearest<147)press()
          else press('W',i===1?'':x-p.x>8?'D':x-p.x< -8?'A':'')
          lit=d.lit;dist=Math.round(-p.y);maxhp=p.hp
       }
       step(8)
       if(n%100===0)draw()
     }
     draw()
     res.push([i,g.state(),(n/15).toFixed(1),lit,dist,fallen,maxhp])
    }
    return res
   },slug)
   console.log(slug,JSON.stringify(out))
   assert.equal(out.length,10)
   assert.ok(out.some(x=>x[1]==='dawn'))
   assert.ok(out.some(x=>x[1]==='lost'))
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
