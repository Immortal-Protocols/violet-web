import {actors} from './figures.js'
import {seed} from './ink.js'
export const {sin,cos,hypot,abs,max,min}=Math
export const XSTEP=536,YSTEP=284
export function pole(i,j){
  return {x:i*XSTEP-121+sin(j*1.7+i*4)*25,y:j*YSTEP-55+sin(i*2.7)*48}
}
export const names=['MAGNUM','TOMMY GUN','R5','BLUNDERBUSS','BAR','TWIN REVOLVERS','MINIGUN','FLAMETHROWER']
const sounds=['','hit','drop','land','trot','cry','','','click','damage','clear','gift','fail','call','hoof','crit',
  'warning','skitter','howl','wet','angry','gulp','die','crash',...['fire','load','set'].flatMap(key=>names.map((_,i)=>key+i))]
const states=['title','play','pause','rack','pick','lost','won']
function flock(g,x,y){
  const r=g.random
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const u=Math.round((x+121)/XSTEP)+i,v=Math.round((y+55)/YSTEP)+j
    const o=pole(u,v),key=u+','+v
    if(hypot(x-o.x,y-o.y)>204||g.flew.has(key))continue
    g.flew.set(key,g.time)
    for(let k=0;k<3;k++)g.birds.push({x:o.x-12+k*11,y:o.y-148+(o.y-y+28.4)*.08,z:0,s:-72+r()*144,v:34+r()*62})
  }
}
// Read a snapshot once per rendered frame. All gameplay, menu hit testing and
// touch actions use the exact same Rust simulation that ships in the phone bundle.
export function session(play=()=>{}){
  const cast=actors(17),api=cast.api
  const g={cast,random:seed(932),player:{},cam:{},time:0,birds:[],flew:new Map(),serial:0}
  function sync(){
    const start=api.packet(), data=new Float32Array(api.memory.buffer,start)
    let i=0
    const n=()=>data[i++]
    const list=(key,fn)=>{
      const a=g[key]??=[],length=n()
      for(let k=0;k<length;k++)fn(a[k]??={})
      a.length=length;g[key]=a
    }
    const past=g.time
    g.mode=states[n()];g.time=n();g.wave=n()
    const p=g.player
    p.x=n();p.y=n();g.cam.x=n();g.cam.y=n();p.hp=n();p.hit=n();p.down=n();p.pony=n()
    p.slot=n();p.ammo=n();p.shown=n();p.cap=n();p.spin=n()
    g.dark=n();g.shakeX=n();g.shakeY=n();g.earned=n();g.dead=n();g.taken=n();g.issued=n();g.night=n();g.eaten=n();g.arrival=n()
    g.boss=n()?{x:n(),y:n(),kind:n(),life:n(),dead:n(),prey:n(),age:n(),wind:n()}:null
    list('runners',e=>{e.id=n();e.role=n();e.x=n();e.y=n();e.dead=n();e.hidden=n()})
    list('traces',b=>{b.x=n();b.y=n();b.dx=n();b.dy=n();b.mx=n();b.my=n();b.t=n();b.range=n();b.speed=n();b.hot=n()})
    for(const key of ['stains','prints'])list(key,m=>{m.x=n();m.y=n();m.k=n();m.t=n();m.a=n()})
    list('drops',d=>{d.x=n();d.y=n();d.z=n();d.dx=n();d.dy=n();d.dz=n();d.k=n()})
    for(let k=n();k>0;k--)play(sounds[n()],n(),n(),n())
    for(let k=n();k>0;k--)flock(g,n(),n())
    const dt=max(0,g.time-past)
    for(const [key,t] of g.flew)if(g.time-t>15)g.flew.delete(key)
    g.birds=g.birds.filter(b=>{b.z+=dt;b.x+=dt*b.s;b.y-=dt*b.v;return b.z<4})
    return g
  }
  g.action=(k,seed=Date.now()>>>0)=>{
    if(k===1){g.serial++;g.flew.clear();g.birds.length=0}
    api.command(k,seed);return sync()
  }
  g.advance=(x,y,w,steps)=>{api.advance(x,y,w,steps);return sync()}
  g.point=(x,y,w)=>api.point(g.mode==="play"?x*360/w:180+(x-w/2)*360/min(w,390),y)
  let panel
  g.menu=(c,w,t,down,best,on,noise)=>{
    if(!panel)panel=document.createElement('canvas')
    if(panel.width!==720){panel.width=720;panel.height=1600}
    const ptr=api.panel(down,t,best,on)
    const pixels=new Uint8ClampedArray(api.memory.buffer,ptr,720*1600*4)
    panel.getContext('2d').putImageData(new ImageData(pixels,720,1600),0,0)
    const width=min(w,390)
    c.fillStyle='#0b0b0d';c.fillRect(0,0,w,800)
    c.drawImage(panel,(w-width)/2,0,width,800)
  }
  return sync()
}
