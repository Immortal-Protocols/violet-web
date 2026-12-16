import {prepare} from '../moon/figures.js'
import {session,names} from '../moon/game.js'
import {times} from '../moon/samples.js'
import assert from 'node:assert/strict'
await prepare()
let activeSounds=new Set()
const g=session((name)=>{assert.ok(times[name],name+' missing');activeSounds.add(name)})
const restart=(i,night)=>{
  if(g.mode==='pick')g.action(10)
  if(g.mode==='rack')g.action(8)
  if(g.mode==='play')g.action(2)
  g.action(3)
  if(!!g.night!==night)g.action(5)
  g.action(1,i)
  assert.equal(g.player.slot,0)
  assert.equal(g.player.ammo,6)
  assert.equal(g.dark===1,night)
}
function control(i){
 const p=g.player
 let closest=500,a=0
 for(const e of [...g.runners,g.boss]){
   if(!e||e.dead||e.hidden)continue
   const x=p.x-e.x,y=p.y-e.y,d=Math.hypot(x,y)-(e.kind?38:0)
   if(d<closest){closest=d;a=Math.atan2(y,x)}
 }
 const escape=closest<(p.spin?120:40)||g.boss?.wind>0
 a+=g.boss?.wind>0?1.15:i%2?.5:.35
 return escape?[Math.cos(a),Math.sin(a)]:[0,0]
}
const kinds=new Set(),wins=[],outcomes=[]
for(let i=0;i<32;i++){
 restart(i,false)
 let picks=0,seen=false
 const slots=new Set()
 for(let j=0;j<2400;j++){
  if(g.mode==='pick'){
    assert.equal(g.wave,[1,3,6,9][picks++])
    g.action([10+i%3,11,10,10][picks-1])
  }
  if(g.mode!=='play')break
  const [x,y]=control(i)
  g.advance(x,y,360,12)
  for(let m of g.runners){
    assert.ok(m.role>=4&&m.role<=8)
    slots.add(m.id)
  }
  assert.ok(g.player.ammo>=0&&g.player.ammo<=g.player.cap)
  if(g.boss){
    assert.equal(g.dark,1)
    if(!seen)assert.equal(g.wave,g.arrival)
    seen=true
    kinds.add(g.boss.kind)
  }
 }
 assert.ok(['won','lost'].includes(g.mode),'stalled ride '+i+' at '+g.time)
 if(g.mode==='won'){
   assert.ok(seen)
   assert.equal(picks,4);assert.equal(slots.size,100)
   assert.equal(g.dead+g.taken,101)
   wins.push(i)
 }
 outcomes.push([i,g.mode,g.wave,g.dead,g.taken])
}
console.log(outcomes.map(o=>o.join('/')).join(' '))
console.log('Wins',wins.length,'of',outcomes.length,'boss rigs',Array.from(kinds))
assert.ok(wins.length>0)
assert.equal(kinds.size,3)
for(let slot=0;slot<8;slot++){
 restart(721,true)
 g.action(4);assert.equal(g.mode,'rack')
 g.action(20+slot);assert.equal(g.mode,'play');assert.equal(g.player.slot,slot)
 let before=-1,steps=0
 for(let j=0;j<430&&g.mode==='play';j++){
  g.advance(0,0,360,4)
  if(g.player.spin){assert.ok(g.player.shown>=before);before=g.player.shown;steps++}
  else before=-1
  if(j%20===0)g.cast.api.frame(-1,0)
 }
 assert.ok(steps>0,names[slot]+' no reload')
 assert.ok(activeSounds.has('fire'+slot))
}
let rider=0,meals=0
for(let id=0;id<32;id++){
 restart(id,true)
 let prior=-1,exposures=0
 for(let j=0;j<400&&g.mode==='play';j++){
  const a=6*g.time
  g.advance(Math.cos(a),Math.sin(a),360,6)
  if(g.boss?.prey===-1){
    assert.ok(g.player.down>0)
    assert.ok(g.boss.age>prior)
    prior=g.boss.age;exposures++
    if(exposures%8===0)g.cast.api.frame(-2,0)
  }
  if(g.boss?.prey>=0 && g.boss.age>.15)assert.ok(g.runners.some(m=>m.id===g.boss.prey&&m.hidden))
 }
 if(g.eaten){assert.equal(g.mode,'lost');assert.ok(exposures>40);rider++}
 if(g.taken)meals++
}
assert.ok(meals && rider)
console.log('Night Hunt',meals,'rides with runner captures and',rider,'rider captures. All eight guns fired and reloaded.')

