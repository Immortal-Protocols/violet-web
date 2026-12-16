// Run without a browser or third-party modules. The game and input layer are
// evaluated unchanged, with the sound device replaced by a silent recorder.
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const sources = ['game','screen','input'].map(n=>fs.readFileSync(__dirname+'/'+n+'.js','utf8')).join('\n;\n');
const device = {play(){},pause(){},setMuted(){}};
vm.runInNewContext(sources + '\n;(' + tests.toString() + ')()', {assert,InkAudio:device,console});
function tests(){
 const act=(n)=>{for(let i=0;i<n;i++)step(1/120)};
 const tap=(code)=>{inputKey(code,true);inputKey(code,false)};
 const reset=()=>{
   start();seed=123;foes=[];spawnTime=120;boy.x=W/2;boy.focus=100;
 };
 const spawnDummy=(kind=0)=>{
   spawn(1,kind);Object.assign(foes[0],{x:boy.x+205,face:-1,hp:25,state:'idle',cool:10});return foes[0]
 };
 for(let width of [1184,1600,1778,2064]){
   W=width;
   const moves={slash:['KeyJ'],launch:['KeyL'],low:['KeyS','KeyJ'],thrust:['KeyD','KeyL'],
     storm:['KeyK','KeyJ'],cyclone:['KeyK','KeyL'],sky:['Space','KeyJ'],plunge:['Space','KeyL'],final:['KeyI']};
   for(const [name,seq] of Object.entries(moves)){
     reset();spawnDummy();
     for(let k of seq)inputKey(k,true);
     assert.equal(boy.attack.key,name);
     for(let k of seq)inputKey(k,false);
     act(188);assert.ok(score>0,name+' should hit');assert.equal(boy.y,0)
   }
   reset();inputKey('KeyJ',true);
   let found=new Set();
   for(let n=0;n<160;n++){act(1);if(boy.attack)found.add(boy.attack.key)}
   assert.deepEqual([...found],['slash','answer','shear','twin']);
   reset();let foe=spawnDummy(2);foe.state='wind';foe.wind=.55;foe.s=.41;
   tap('KeyK');tap('KeyJ');act(13);assert.equal(boy.attack.key,'counter');
   act(55);assert.ok(foe.hp<25);assert.equal(boy.hp,6);
   reset();foe=spawnDummy(2);act(3);tap('KeyJ');act(48);assert.equal(foe.hp,25);
   tap('KeyL');act(54);assert.ok(foe.hp<25);
   reset();touchMode=true;press(175,630,1);
   for(let i=1;i<=78;i++){move(175,630-i,1);act(1)}
   assert.ok(boy.y>0);release(1);
   reset();spawnDummy();tap('KeyJ');act(21);pause();
   let snapshot=JSON.stringify({boy,foes,fx,world,score});
   beginReplay();assert.ok(historyFrames[frameAt].fx.some(f=>f.type==='hit'));
   filmAction('roll');act(42);filmAction('hide');assert.equal(panelUI,false);
   filmAction('exit');assert.equal(mode,'pause');assert.equal(snapshot,JSON.stringify({boy,foes,fx,world,score}));
   reset();spawnTime=0;seed=4321;act(4800);
   assert.equal(mode,'over');assert.equal(historyFrames.length,96);
   start();assert.equal(score,0);assert.equal(boy.hp,6);assert.equal(historyFrames.length,0);
   console.log('Passed width',width);
 }
}
