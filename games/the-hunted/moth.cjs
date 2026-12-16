const {start}=require('./chrome.cjs')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
;(async()=>{
 const safari=process.env.SAFARI
 let browser,page
 if(safari){
   const {webkit}=require('playwright-core')
   browser=await webkit.launch({executablePath:process.env.HOME+'/Library/Caches/ms-playwright/webkit-2287/pw_run.sh'})
   page=await browser.newPage({viewport:{width:400,height:800},deviceScaleFactor:2,isMobile:true})
 }else ({browser,page}=await start(400,800,2))
 try{
  // Render live wing geometry directly below an opaque foreground which
  // crosses the source boundary, then scale at fractional positions.
  const src=buildSync({stdin:{contents:`
   import {grove} from './grove.js'
   import {guideWings,mothPrint,gap,mothRows} from './wings.js'
   import {frame} from './sculpt.js'
   window.edgeTest=()=>{
     const render=grove({rows:[],logs:[]},()=>[1000,1])
     const canvas=document.createElement('canvas'),target=canvas.getContext('2d',{willReadFrequently:true})
     canvas.width=180;canvas.height=180
     const mat=new Float32Array([[-55,-13,0],[55,-13,0],[55,13,0],[-55,-13,0],[55,13,0],[-55,13,0]].flatMap(pt=>[...pt,0,0,1,-1]))
     let bad=0,opaque=0,wingMin=1e5,guard=0
     for(let i=0;i<96;i++){
       const t=i/60,bank=.8*Math.sin(t*6.7),p={x:200,y:410},l={x:200,y:394}
       const atlas=render(target,0,0,t,p,l,[],[],emit=>{
         emit(mat,[200,799,0],frame(Math.PI/2),799,1)
         guideWings(emit,t,bank)
       })
       target.clearRect(0,0,180,180)
       target.drawImage(atlas,atlas.width/2-36,atlas.height-mothRows-2*gap-2,72,20,0,0,72,20)
       const source=target.getImageData(0,0,72,20).data
       for(let j=0;j<72;j++){
         if(source[4*j+3]>200)opaque++
         if(source[4*(72*(gap+1)+j)+3]>0)guard++
       }
       target.clearRect(0,0,180,180)
       const s=[1.25,1.5,1.875,2,2.25,2.5][i%6]
       const x=89+(i*.33)%1,y=90+(i*.37)%1
       target.save();target.translate(x,y);target.scale(s,s)
       mothPrint(target,0,0,t,bank,atlas);target.restore()
       const pixels=target.getImageData(0,0,180,180).data
       let wing=0
       for(let row=0;row<180;row++)for(let col=0;col<180;col++){
         const off=4*(row*180+col)
         if(pixels[off+3]>0&&Math.max(Math.abs(row+.5-y),Math.abs(col+.5-x))>30*s)bad++
         if(pixels[off+3]>148&&pixels[off]>80)wing++
       }
       wingMin=Math.min(wing,wingMin)
     }
     return {frames:96,opaque,guard,bad,wingMin}
   }`,resolveDir:process.cwd()},write:false,bundle:true}).outputFiles[0].text
  await page.goto('data:text/html,<canvas></canvas>')
  await page.addScriptTag({content:src})
  const result=await page.evaluate(()=>edgeTest())
  console.log(result)
  assert.ok(result.opaque>=96*69,'foreground does not meet the seam')
  assert.equal(result.guard,0,'extraneous texel next to crop')
  assert.equal(result.bad,0,'visible pixels at the edge of the moth tile')
  assert.ok(result.wingMin>=10,'lost moth silhouette')
 }finally{await browser.close()}
})()
