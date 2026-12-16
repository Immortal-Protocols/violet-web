import fs from 'node:fs'
import assert from 'node:assert/strict'
const html=fs.readFileSync(process.argv[2]||'dist/Sunfall.html','utf8')
const encoded=html.match(/atob\("([A-Za-z0-9+=/]+)"\)/)[1]
const {instance:{exports:g}}=await WebAssembly.instantiate(Buffer.from(encoded,'base64'))
g.size(764,360)
g.boot(0,0)
g.contact(1,455,241)
g.contact(3,455,241)
g.advance(1/60)
assert.equal(g.status(6),1)
g.togglePause()
assert.equal(g.status(0),1)
g.togglePause()
assert.equal(g.status(0),0)
assert.equal(g.status(6),1,'Escape must preserve movement on the current floor')
const taps=new Map([
 [60,[1032.8,354.0]],
 [213,[453.8,309.6]],
 [289,[533.9,298.9]],
 [370,[469.0,300.0]],
 [459,[643.9,321.6]],
 [588,[493.5,302.1]],
 [698,[388.0,322.1]],
 [816,[581.9,278.1]],
 [916,[637.1,348.7]],
 [1229,[678.9,413.5]],
 [1329,[880.5,601.1]],
 [1354,[753.6,522.3]],
 [1379,[726.0,505.3]],
 [1420,[920.1,521.3]],
 [1488,[947.8,603.6]],
 [1552,[818.4,585.1]],
 [1577,[893.7,634.0]],
 [1708,[649.1,553.7]],
 [1733,[636.7,530.4]],
 [1843,[551.8,498.0]],
 [1872,[988.4,554.7]],
 [2218,[417.0,398.6]],
 [2328,[424.2,300.9]],
 [2424,[96.6,529.8]],
 [2512,[170.8,551.2]],
 [2586,[489.8,526.9]],
 [2611,[497.4,506.1]],
 [2648,[315.3,367.5]],
 [2817,[385.5,316.4]],
 [2898,[435.9,300.9]],
 [2992,[750.6,313.2]],
 [3072,[729.8,317.0]],
 [3159,[625.2,319.8]],
 [3267,[514.5,288.6]],
 [3352,[613.1,335.5]],
 [3576,[405.5,386.6]],
 [3684,[413.7,637.5]],
 [3709,[505.7,534.4]],
 [3734,[582.1,512.6]],
 [3768,[783.3,558.2]],
 [3793,[842.3,609.7]],
 [3818,[974.6,561.9]],
 [3950,[522.4,381.4]],
 [3980,[740.7,325.7]],
 [4051,[768.0,378.5]],
 [4116,[700.6,555.3]],
 [4141,[705.6,553.4]],
 [4166,[687.2,522.7]],
 [4204,[766.4,526.1]],
 [4229,[782.4,539.3]],
 [4275,[790.1,518.2]],
 [4300,[824.7,537.2]],
 [4348,[825.2,561.9]],
 [4373,[894.5,601.4]],
 [4610,[468.5,411.0]],
 [4718,[287.8,584.9]],
 [4743,[223.2,624.1]],
 [4807,[383.9,398.8]],
 [4866,[271.7,415.8]],
 [4960,[328.6,428.6]],
 [5026,[472.3,352.0]],
 [5109,[443.9,306.6]],
 [5232,[443.3,328.6]],
 [5293,[440.8,348.6]],
 [5481,[370.4,327.0]],
 [5604,[618.8,294.3]],
 [5681,[904.7,480.1]],
 [5972,[651.1,325.1]],
 [6027,[660.8,358.8]],
 [6076,[522.8,311.7]],
 [6139,[888.1,331.7]]
])
g.size(1152,648)
g.boot(0,0)
assert.equal(g.status(12),2)
let tookHit=false
let rms=0,previous=0,start=performance.now()
for(let f=0;f<6461;f++){
 const tap=taps.get(f)
 if(tap){g.contact(1,...tap);g.contact(3,...tap)}
 g.advance(1/60)
 const remaining=g.status(1)===4 ? Number(g.status(4)<16) : Math.max(0,2-g.status(4)+g.status(7))
 assert.equal(g.status(12),remaining,'incorrect remaining count at frame '+f)
 assert.equal(g.status(13),Number(g.status(1)<4&&remaining===0))
 if(g.status(3)==2)tookHit=true
 if(process.argv.includes('--fast')||f%3) continue
 const ptr=g.pixels()
 const buffer=new Uint32Array(g.memory.buffer,ptr,1152*648)
 assert.equal(buffer[11001]>>>24,255)
 const samples=new Int16Array(g.memory.buffer,g.audio(2400,48000),2400)
 for(const v of samples)rms+=v*v
 if(g.status(1)!==previous){
  previous=g.status(1)
  console.log('Entered floor',previous+1,'on frame',f)
  assert.equal(g.status(7),[0,4,7,10,12][previous])
 }
}
assert.deepEqual([0,1,3,4,5].map(k=>g.status(k)),[4,4,2,16,3])
if(!process.argv.includes('--fast')) assert.ok(rms>0)
assert.equal(tookHit,true)
if(!process.argv.includes('--fast')) console.log('6461 simulation frames and 2154 ink frames. 16 takedowns and 3 alerts. Render + audio took',((performance.now()-start)/1000).toFixed(2),'seconds.')
g.contact(1,576,356)
assert.equal(g.status(1),0)
assert.deepEqual([4,7,12,13].map(k=>g.status(k)),[0,0,2,0])
g.contact(1,1118,37)
assert.equal(g.status(0),1)
g.contact(1,576,279)
assert.equal(g.status(0),0)
g.boot(4,1)
g.restore(5,3,16)
assert.deepEqual([1,2,7,8,9].map(k=>g.status(k)),[4,1,5,3,16])
console.log('Replay, pause, resume and checkpoint restoration passed.')
