// Exercise the actual standalone releases on a common clock. Run after
// rebuilding both index.html files, from any working directory.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const memory=g=>new Uint8Array(g.memory.buffer,g.storage(),g.bytes());
function checkpoint(g){
  g.pauseGame();
  return memory(g).slice();
}
async function load(edition, saved){
  const html=readFileSync(new URL('../'+edition+'/index.html',import.meta.url),'utf8');
  assert(html.includes("const saveKey='arrakis-erg-2'"));
  const data=Buffer.from(html.match(/atob\('([A-Za-z0-9+/=]+)'\)/)[1],'base64');
  const {instance:{exports:g}}=await WebAssembly.instantiate(data);
  g.size(212,422);
  g.boot(1,0);
  if(saved){
    assert.equal(saved.length,g.bytes());
    memory(g).set(saved);
    g.restore();
  }
  g.advance(.02);
  g.menuAction(1);
  return g;
}
const editions=['arrakis','arrakis-ink'];
const games=await Promise.all(editions.map(name=>load(name)));
let scent=false,ship=false;
for(let i=0;i<174;i++){
  for(const g of games){
    if(i===30){g.contact(1,105,310);g.contact(2,74,362)}
    if(i===64)g.contact(3,74,362);
    if([80,90,100].includes(i)){g.key(2048,1);g.key(2048,0)}
    g.advance(.046);
  }
  for(let j=0;j<57;j++)
    assert.equal(games[0].status(j),games[1].status(j),'status '+j+' at frame '+i);
  scent ||= games[0].status(39)>0;
  ship ||= games[0].status(42)>0;
}
assert(scent&&ship);
const saves=games.map(checkpoint);
assert.deepEqual(saves[0],saves[1]);
for(const [i,g] of games.entries()){
  const other=await load(editions[1-i],saves[i]);
  // Growth, heading, catches, distance, world position and solar time.
  for(const stat of [1,2,3,4,15,16,25])
    assert.equal(other.status(stat),g.status(stat),'checkpoint field '+stat);
}
console.log('Cinematic and Ink match during the hunt and resume each other’s checkpoints.');

// Replay a clean approach to the same truck with the count carried over
// from the other edition. Slot 3 in the seven saved catches is the truck.
let count=0;
for(const name of [...editions,...editions]){
 const g=await load(name);
 for(let i=0;i<19;i++)g.advance(.1);
 const save=checkpoint(g);
 new DataView(save.buffer).setInt32(24+3*4,count,true);
 const other=await load(name===editions[0]?editions[1]:editions[0],save);
 assert.equal(other.status(11),count);
 for(let i=0;i<64&&other.status(11)===count;i++)other.advance(.1);
 assert.equal(other.status(11),count+1);
 assert.equal(other.status(27),count<2?2:0);
 count=new DataView(checkpoint(other).buffer).getInt32(24+3*4,true);
}
assert.equal(count,4);
console.log('Trucks 1 and 2 start a breach. Trucks 3 and 4 feed in chase view across editions.');
