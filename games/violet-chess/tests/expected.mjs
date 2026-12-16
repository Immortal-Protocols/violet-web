// The native game renders at 2x under the 72 physical rows of system UI.
// Compare native screenshots with the independent WebAssembly target.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const e=(await WebAssembly.instantiate(fs.readFileSync('dist/game.wasm'))).instance.exports;
e.init(764);
function frame(label){
 const buf=Buffer.from(new Uint8Array(e.memory.buffer,e.screen(),360*764));
 const expected=createHash('sha256').update(buf).digest('hex');
 console.log(label,expected);
 if(process.argv[2]){
   const raw=fs.readFileSync(process.argv[2]+'/'+label+'.raw');
   let errors=0;
   for(let y=0;y<764;y++)for(let x=0;x<360;x++)
     if(raw[((y*2+72)*720+x*2)*4]!==255*buf[y*360+x])errors++;
   if(errors)throw Error(label+' mismatched '+errors+' logical pixels');
 }
}
function pick(s){
 const index=s.charCodeAt(0)-97+8*(Number(s[1])-1),xy=e.point(index);
 e.screen();e.tap(xy%1024,xy>>10);
}
frame('guest');e.tap(122,16);frame('nativeMenu');e.tap(122,16);
for(const m of ['e2e4','d7d5','e4d5','d8d5']){
 pick(m.slice(0,2));pick(m.slice(2));while(e.stateOf(0))e.tick();
}
frame('last');e.tap(233,17);frame('nativeUndo');e.tap(177,18);frame('nativeScenes');
