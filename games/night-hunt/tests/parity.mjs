// Run identical actions in a native Rust executable and the bundled browser module.
// Compare every nontransparent pixel of each shot on a paper background.
import {spawnSync,execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {prepare,actors} from '../moon/figures.js'
const root='build/actors/', out=root+'src/parity.rs'
await prepare()
const {api}=actors(7317)
let source=readFileSync(root+'src/web.rs','utf8')+`
fn main(){
    use std::io::Write;
    let mut bytes=std::io::BufWriter::new(std::io::stdout().lock());
    begin(7317);
`
const frames=[]
function act(cmd,fmt,...args){
  const literals=args.map((v,i)=>fmt[i]==='f'?Math.fround(v)+'f32':String(v))
  source+=cmd+'('+literals.join(',')+');\n'
  return api[cmd](...args)
}
function sample(label,i=-1,t=0){
  const size=i<0?432*404:272*288
  source+='bytes.write_all(unsafe{std::slice::from_raw_parts(frame('+i+','+t+'f32) as *const u8,'+size*4+')}).unwrap();\n'
  const ptr=api.frame(i,t)
  frames.push([label,Buffer.from(new Uint8Array(api.memory.buffer,ptr,size*4))])
}
for(let i=0;i<5;i++)act('enter','ffi',i%2===0?-110:121,i*45-90,i+4)
for(let j=0;j<240;j++){
  const turn=j/240*2*Math.PI
  act('ride','ffffffbbf',42*Math.sin(turn),42*(1-Math.cos(turn)),turn,1/120,j/120,j>=108&&j<204?(j-108)/96:0,false,true,0)
  if(j%30===10)sample('walk')
  if(j===62){act('fire','f',.31);sample('shot')}
  if(j===65||j===68||j===72)sample('kick')
  if(j===125||j===145||j===184)sample('reload')
  for(let i=0;i<5;i++){
    act('chase','iffff',i,i%2===0?-110+j*.25:121-j*.25,i*45-90,1/120,1.16)
    if(j===30||j===49||j===118)sample('turned '+(i+4),i)
  }
}
for(let i=0;i<5;i++){
  act('strike','ifbf',i,.77*i,i%2===0,0)
  for(const age of [.01,.09,.18,.29,.48,.82])sample('fall '+(i+4),i,age)
}
for(let j=0;j<200;j++){
  act('ride','ffffffbbf',j*.78,31*Math.sin(j/16),-j/40,1/120,2+j/120,0,true,true,0)
  if(j%17===0)sample('mounted')
}
act('ride','ffffffbbf',155,0,0,1/120,4,0,false,false,0)
for(const age of [.03,.19,.32,.56,.75,1.24])sample('rider down',-1,age)
writeFileSync(out,source+'}\n')
const compile=args=>execFileSync(process.env.RUSTC||'rustc',['--edition=2021','-O','-A','warnings',...args])
compile(['--crate-name','violet','--crate-type','rlib',root+'canvas.rs','-o',root+'libhost.rlib'])
compile(['--extern','violet='+root+'libhost.rlib',out,'-o',root+'compare'])
const r=spawnSync(root+'compare',[],{maxBuffer:80*1024*1024})
assert.equal(r.status,0,r.stderr?.toString())
let offset=0,mean=0,worst=0,total=0
for(const [name,web] of frames){
  const host=r.stdout.subarray(offset,offset+web.length)
  offset+=web.length
  let diff=0,count=0
  for(let i=0;i<web.length;i+=4){
    const a=web[i+3],b=host[i+3]
    if(!(a||b))continue
    count++
    diff+=Math.abs((web[i]-173)*a-(host[i]-173)*b)/255
  }
  assert.ok(count>50,name)
  total+=count;mean+=diff
  worst=Math.max(worst,diff/count)
  assert.ok(diff/count<2,name+' luminance error '+diff/count)
}
assert.equal(offset,r.stdout.length)
console.log(frames.length+' frames, '+total+' painted pixels. Mean absolute difference '+(mean/total).toFixed(4)+' / 255, worst frame mean '+worst.toFixed(4)+' / 255.')

