import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const mod=new WebAssembly.Module(Buffer.from(readFileSync("dist/Arrakis.html","utf8").match(/atob\('([^']+)'\)/)[1],"base64"));
function init(){
 const g=new WebAssembly.Instance(mod).exports;
 g.size(170,210);g.boot(1,0);g.browserStep(0);g.browserStep(1);return g;
}
let g=init();
let s=g.status,k=g.browserStep;
assert.equal(s(0),1);
k(2);assert(s(2)<-.2);
k(4);assert(Math.abs(s(2))<.04);
k(5);assert(s(5)>.8);k(3);assert(s(5)>.9);k(5);assert(s(5)<.1&&s(6)>.5);
for(let i=0;i<6;i++){k(9);assert.equal(s(26),(i+1)%6)}
for(let i=0;i<3;i++){k(8);assert.equal(s(7),(i+1)%3)}
k(10);assert.equal(s(0),3);k(12);assert.equal(s(0),1);
k(10);k(11);assert(s(4)<10);
g=init();s=g.status;k=g.browserStep;
let shots=[0,0,0,0],last=0,seq=0;
for(let i=0;i<500&&s(0)===1;i++){
 let prev=s(27);
 k(prev?7:6);
 let phase=s(28);
 if(s(27)&&s(0)===1){assert(phase>last);last=phase;shots[s(27)]++;}else last=0;
 if(i===5)assert(s(3)>0);
}
assert(shots[1]>=3);
console.log('Steering, dive, persistent depth, breach, sky, views, restart, feeding passed. Distance',Math.round(s(4)), 'eaten', s(3),'size',s(1),'shots',shots,'mode',s(0));
if(s(0)===4){k(1);assert(s(0)===1&&s(1)===18);console.log('Loss and new hunt passed.')}
