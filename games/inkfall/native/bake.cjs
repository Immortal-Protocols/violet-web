/* Render the game's own ink drawings once at build time. Transparent gutters
   are trimmed. The atlas retains an 8-bit ink value and 8-bit coverage. */
'use strict';
const fs=require('node:fs'), vm=require('node:vm');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
process.chdir(__dirname);
fs.mkdirSync('build',{recursive:true});
const art={Path2D};
art.window=art;
vm.createContext(art);
const script=name=>fs.readFileSync('../'+name+'.js','utf8');
for(const n of ['ink','poses','hero','shadows','art']) vm.runInContext(script(n),art,{filename:n+'.js'});
const chunks=[], clips=[], cells=[], info={};
let offset=0;
function append(blob){chunks.push(blob);offset+=blob.length;}
function encodeCel(name,canvas,ox,oy,scl,pad=true) {
  const w=canvas.width,h=canvas.height;
  const rgba=canvas.getContext('2d').getImageData(0,0,w,h).data;
  let x0=0,y0=0,x1=w-1,y1=h-1;
  if(pad){
    x0=w;y0=h;x1=y1=-1;
    for(let i=0;i<w*h;i++)if(rgba[4*i+3]){
      const x=i%w,y=i/w|0;
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    if(x0<1 || y0<1 || x1>=w-1 || y1>=h-1 || x1<x0) throw Error(name+' exceeds drawing bounds: '+[x0,y0,x1,y1]);
    x0--;y0--;x1++;y1++;
  }
  const width=x1-x0+1,height=y1-y0+1;
  const raster=new Uint16Array(width*height);
  let n=0;
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){
    const k=(x+y*w)*4;
    const a=rgba[k+3],l=rgba[k];
    raster[n++]=a ? (a<<8)|l : 0;
  }
  const bytes=[];
  for(let i=0;i<n;){
    let r=i+1;
    while(r<n && r-i<128 && raster[r]===raster[i])++r;
    if(r-i>=3) {
      bytes.push(128+r-i-1,raster[i]&255,raster[i]>>>8);
      i=r;
    }else {
      const start=i++;
      while(i<n && i-start<128 && !(raster[i]===raster[i+1] && raster[i]===raster[i+2]))++i;
      bytes.push(i-start-1);
      for(let j=start;j<i;j++) bytes.push(raster[j]&255,raster[j]>>>8);
    }
  }
  info[name]=[cells.length,width,height,x0-ox,y0-oy,scl];
  cells.push([offset,bytes.length,width,height]);
  append(Buffer.from(bytes));
}
function bake(name,cb,bounds=[-440,-600,480,130],scale=.50,crop=true) {
  const [left,top,right,bottom]=bounds;
  const ox=Math.ceil(-left*scale),oy=Math.ceil(-top*scale);
  const c=createCanvas(ox+Math.ceil(right*scale),oy+Math.ceil(bottom*scale)),g=c.getContext('2d');
  g.translate(ox,oy);g.scale(scale,scale);
  cb(g);
  encodeCel(name,c,ox,oy,scale,crop);
}
const heroKeys=vm.runInContext('Object.keys(CELS)',art);
for(const name of heroKeys)for(let f=0;f<2;f++)
  bake('h'+name+f,g=>art.drawHero(g,name,f));
const counts={idle:4,run:8,wind:5,attack:5,hurt:3,stagger:4,fall:6,fly:5,leap:5,dead:1,rush:1,drape:1};
for(const [pose,count] of Object.entries(counts))for(let kind=0;kind<4;kind++)for(let f=0;f<count;f++){
  const frame=f*(pose==='idle'?3:pose==='stagger'?2:1);
  if(kind && (pose==='rush'||pose==='drape')) continue;
  bake('s'+pose+kind+f,g=>art.drawShadow(g,pose,frame,kind,31+kind));
}
for(const key of ['low','up','back','dash','drop','cross','return','ring','pierce','other'])for(let f=0;f<=2;f++)
  bake('cut'+key+f,g=>art.strike(g,key,f,113),[-900,-720,800,360]);
for(let i=0;i<6;i++)bake('ground'+i,g=>art.ground(g,0,0,1,i,0),[-310,-64,310,64]);
for(let f=0;f<=7;f++)for(let white=0;white<2;white++)
  bake('ink'+white+f,g=>art.splat(g,0,0,9,1,f,white),[-560,-560,560,560]);
bake('title',g=>art.titleInk(g,0,0,1),[-160,-180,850,300],.65);
bake('stage',g=>art.background(g,764*800/360,556),[-120,-80,1820,880],.45,false);
console.log('Baked',cells.length,'ink cels,',offset,'bytes');
// Two sizes of glyph masks avoid scaling down title lettering into tiny captions.
const extras='·–—−×←→↑↓↗›‹…•✕★✓▷❯↔∞“”‘’';
const chars=Array.from({length:95},(_,i)=>String.fromCharCode(32+i)).join('')+extras;
const fonts=[];
for(const size of [14,36])for(const italic of [false,true]){
  const tile=Math.ceil(size*1.65), rows=Math.ceil(chars.length/16);
  const canvas=createCanvas(tile*16,rows*tile),g=canvas.getContext('2d');
  g.font=(italic?'italic ':'')+'bold '+size+'px Arial';
  const advance=[];
  const originX=Math.floor(size*.25),originY=Math.round(size*1.12);
  for(let j=0;j<chars.length;j++){
    const s=chars[j];
    advance.push(+g.measureText(s).width.toFixed(3));
    g.fillStyle='white';
    g.fillText(s,j%16*tile+originX,Math.floor(j/16)*tile+originY);
  }
  const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  const alpha=Buffer.alloc(rgba.length/4);
  for(let i=0;i<alpha.length;i++)alpha[i]=rgba[4*i+3];
  fonts.push({size,tile,offset,originX,originY,advance});
  append(alpha);
}
if(offset%2)append(Buffer.from([0]));
// The same Web Audio generators create the embedded short PCM voices.
const audio={document:{addEventListener(){}},AudioContext:class {
  constructor(){this.state='running';}
  createBuffer(_,n){const values=new Float32Array(n);return {getChannelData(){return values;}}}
  createGain(){return {connect(){},gain:{setTargetAtTime(){}}}}
  createDynamicsCompressor(){return {connect(){},threshold:{},knee:{},ratio:{},attack:{},release:{}}}
}};
audio.window=audio;
vm.createContext(audio);
vm.runInContext(script('audio').replace('window.InkAudio={unlock,play,','window.capture={render,bed,cues};window.InkAudio={unlock,play,'),audio);
audio.InkAudio.unlock();
const cues={};
for(const [name,desc] of [...Object.entries(audio.capture.cues),['bed',[0,0,0,0]]]) {
  const data=(name==='bed'?audio.capture.bed():audio.capture.render(name)).getChannelData(0);
  const pcm=Buffer.alloc(data.length*2);
  for(let i=0;i<data.length;i++)pcm.writeInt16LE(Math.round(data[i]*32767),i*2);
  cues[name]=[clips.length,Math.round(desc[3]*1000),desc[2]];
  clips.push([offset,data.length,name==='bed'?8000:24000]);
  append(pcm);
}
const rows=(list)=>list.map(row=>'{'+row.join(',')+'}').join(',\n');
fs.writeFileSync('build/assets.bin',Buffer.concat(chunks));
fs.writeFileSync('build/atlas.js','const inkAtlas='+JSON.stringify({cels:info,counts,cues})+';\n');
fs.writeFileSync('build/atlas.h','#define ASSET_SIZE '+offset+'\n#define N_CELS '+cells.length+'\n#define N_CLIPS '+clips.length+'\nextern const unsigned char assets[ASSET_SIZE];\nstatic const unsigned cell_info[N_CELS][4]={\n'+rows(cells)+'};\nstatic const unsigned clip_info[N_CLIPS][3]={\n'+rows(clips)+'};\n');
fs.writeFileSync('build/type.h','#define N_CHARS '+chars.length+'\nstatic const int points[N_CHARS]={'+Array.from(chars,c=>c.codePointAt(0)).join(',')+'};\nstatic const struct Font {int size,tile,offset,x,y; float advance[N_CHARS];} fonts[4]={\n'+fonts.map(f=>'{'+[f.size,f.tile,f.offset,f.originX,f.originY].join(',')+',{'+f.advance.join(',')+'}}').join(',\n')+'};\n');
console.log('Cels, type and',clips.length,'voices total',offset,'bytes');
