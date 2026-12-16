import {K,W,seed,clamp,line,stroke,oval,fill,paper,mist,wash,tag,pen} from './ink.js'
import {sin,cos,abs,hypot,min,max,pole,XSTEP,YSTEP,names} from './game.js'
import {painter} from './figures.js'
import {crow} from './night.js'

// Use the native paper tiles and camera-projected Outlands field pieces.
// Reuse the field surfaces. Animation state and all player pixels are live.
function surface(cache,key,w,h,api,frame,paint){
  let patch=cache.get(key)
  if(!patch){
    patch={ctx:paper(w,h)}
    cache.set(key,patch)
  }
  if(patch.frame!==frame){
    const offset=paint()
    const pixels=new Uint8ClampedArray(api.memory.buffer,offset,w*h*4)
    patch.ctx.putImageData(new ImageData(pixels,w,h),0,0)
    patch.frame=frame
  }
  patch.visible=true
  return patch.ctx.canvas
}
function tip(g,a){
  const z=381,h=z*.00021,p=g.player
  return {x:a.x+(a.x-p.x)*h,y:a.y-z*.376+(a.y-p.y+28.408)*h}
}
function lamppost(c,a,g,birds,cache) {
  const t=g.time,{x,y}=a,api=g.cast.api
  const bend=5*cos(x*.06)+2.25*sin(t*2.04+x*.0075)
  const pole=surface(cache,'p'+x+','+y,208,448,api,t,()=>api.mast(x,y,405,bend))
  c.drawImage(pole,x-52,y-206,104,224)
  const top=tip(g,a)
  c.save();c.translate(top.x,top.y)
  line(c,K,1.7,0,27,22,25,24,32)
  line(c,K,1,0,35,16,26)
  fill(c,K,23,28,27,29,33,36,16,36)
  mist(c,24,38,21,[[0,'#fff'],[.25,'#fff9'],[1,'#fff0']])
  oval(c,W,24,37,3.2,2.5)
  if(birds)for(let i=0;i<3;i++)crow(c,-11+i*10,-5+(i%2)*2,.69,0)
  c.restore()
}
function wire(c,g,from,to){
  const a=tip(g,from),b=tip(g,to)
  for(let k=0;k<3;k++){
    const x=a.x+k*17-17,y=a.y-4,X=b.x+k*17-17,Y=b.y-4
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)/2+32-k*5,(y+Y)*.5+43,X,Y)
    c.strokeStyle='#13121aaf';c.lineWidth=.6+(k===0?.4:0);c.stroke()
  }
}
function heart(c,x,y,full) {
  c.save();c.translate(x,y);c.rotate(-.12);c.scale(.8,.82)
  c.beginPath();c.moveTo(0,8);c.bezierCurveTo(-19,-3,-6,-12,0,-5)
  c.bezierCurveTo(8,-14,15,-1,0,8)
  c.fillStyle=full?W:'#121217';c.fill()
  c.lineWidth=1.15;c.strokeStyle=full?W:'#b3b1b4';c.stroke();c.restore()
}
function coat(c,w,h,g){
  const p=g.player,X=w/2
  wash(c,0,0,w,112,[[0,'#0a090eff'],[.3,'#0a090ee8'],[1,'#07080e00']])
  for(let i=0;i<5;i++)heart(c,23+i*19,49,i<p.hp)
  tag(c,names[p.slot],X-3,51,13,W,min(103,w-242),.7)
  const nib=X+min(55,w/2-118)
  line(c,W,1.4,nib-3,49,nib,52,nib+3,49)
  if(g.boss&&g.boss.life>0){
    const b=g.boss
    tag(c,['THE HEARSE','THE WIDOW','THE ECLIPSE'][b.kind-7],X,96,14,W,202,1)
    line(c,'#e5e4e352',2,X-75,111,X+75,111)
    stroke(c,W,X-75,111,X-75+150*b.life,111,1.6,1.2)
  }
  c.strokeStyle=W;c.lineWidth=1.5;c.beginPath();c.arc(w-88,49,8.4,0,6.3);c.stroke()
  line(c,W,1.1,w-92,48,w-84,48,w-91,52,w-88,44,w-85,52,w-92,48)
  tag(c,''+g.earned,w-63,50,15,W,29,.4)
  for(const x of [w-27,w-20])line(c,W,3,x,42,x,56)
  wash(c,0,h-117,w,117,[[0,'#0a090e00'],[.73,'#0a090ec6'],[1,'#09090bf9']])
  const space=min(12,172/(p.cap-1))
  for(let i=0;i<p.cap;i++){
    const x=X+(i-(p.cap-1)/2)*space
    stroke(c,i<p.shown?W:'#fff5',x-1.5,h-46,x+1.5,h-60,min(space*.32,1.85),min(space*.2,1.12))
  }
  if(p.spin>0){
    const span=max(45,space*p.cap*.52)
    line(c,'#fff4',1.75,X-span,h-35,X+span,h-35)
    stroke(c,W,X-span,h-35,X-span+p.spin*span*2,h-35,1.2,1.)
  }
}
function nightMask(c,w,h){
  // An uneven penumbra in field space. Vary the boundary, never the
  // character silhouettes. The lamps cut windows into its outer wash.
  const image=c.createImageData(w,h),px=image.data,r=seed(3711)
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
    const x=i-w/2,y=(j-h/2)*.85,u=Math.atan2(y,x)
    const d=hypot(x,y)+3.7*sin(5*u)+1.7*cos(13*u)+.8*sin(21*u)+2.8*r()
    const edge=clamp((d-123)/89)
    const a=clamp((d-174)/170)
    px[k]=9;px[k+1]=10;px[k+2]=14
    px[k+3]=Math.round((.05*clamp(d/142)+.83*edge*edge*(3-2*edge)+.105*a)*255)
  }
  c.putImageData(image,0,0)
  for(let i=0;i<166;i++){
    const u=r()*6.28,d=169+r()*33+5*cos(u*5)
    line(c,'#15162630',r()*1.6,w/2+cos(u)*d,h/2+sin(u)*d/.85,w/2+cos(u+.06)*d,h/2+sin(u+.06)*d/.85)
  }
}
export function fieldArt(w,h){
  const drawActor=painter(),cache=new Map(),veil=paper(w+76,h+88)
  let ride
  nightMask(veil,w+76,h+88)
  return function draw(c,g,reduced=false){
    const {time:t,player:p,cam}=g,left=cam.x-w/2,top=cam.y-h/2
    const visible=(x,y,pad=66)=>x>left-pad&&x<left+w+pad&&y>top-pad&&y<top+h+pad
    const dark=g.dark
    const layer=[],posts=[]
    c.save()
    const feeding=g.boss?.prey===-1||g.eaten
    if(!reduced){
      c.translate(g.shakeX,g.shakeY)
      const zoom=1.022+.14*Math.pow(p.hit/.4,1.7)+(feeding?.46*clamp(p.down*1.8):0)
      c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-w/2,-h/2)
    }
    c.translate(-left,-top)
    if(ride!==g.serial){cache.clear();ride=g.serial}
    for(const patch of cache.values())patch.visible=false
    const api=g.cast.api
    for(let i=Math.floor(left/192);i<=(left+w)/192;i++)
      for(let j=Math.floor(top/192);j<=(top+h)/192;j++){
        const tile=surface(cache,'d'+i+','+j,384,384,api,0,()=>api.dirt_tile(i,j))
        c.drawImage(tile,i*192,j*192,192.45,192.45)
      }
    const x0=Math.floor(left/XSTEP),y0=Math.floor(top/YSTEP)
    for(let i=x0-1;i<=x0+2;i++)for(let j=y0-1;j<=y0+5;j++){
      const a=pole(i,j)
      if(visible(a.x,a.y,440)){
        posts.push([a,pole(i,j+1)])
        if(visible(a.x,a.y,211)){
          fill(c,'#1718215c',a.x-5,a.y+1,a.x+1,a.y-3,a.x+90,a.y+35,a.x+88,a.y+39)
          for(let k=-2;k<3;k++)line(c,'#1b1a234d',1,a.x+k*3,a.y,a.x+93+k*3,a.y+37)
          line(c,'#16172169',2.2,a.x+58,a.y+32,a.x+94,a.y+23)
          layer.push([a.y,()=>{
            if(abs(p.x-a.x)<24&&a.y>p.y&&a.y-p.y<200)c.globalAlpha=.35
            lamppost(c,a,g,!g.flew.has(i+','+j),cache);c.globalAlpha=1
          }])
        }
      }
      const seedNum=(i+3122)*8275+(j+101)*3105,r=seed(seedNum)
      const bx=i*XSTEP+114+sin(j*2.2+i*1.7)*75,by=j*YSTEP-215+cos(j*4+i)*24
      const rows=6+Math.floor(r()*4)
      if(visible(bx+60,by+87,241)){
        for(let k=0;k<rows;k++){
          const x=bx+sin(k)*6+r()*10,y=by+25*k+r()*8
          if(r()<.062||!visible(x+60,y,117))continue
          const near=hypot(p.x-x-60,p.y-y+18)
          const n=(seedNum+k*4099)>>>0,rPhase=k*.43
          layer.push([y,()=>{
            const frame=Math.floor(t*(near<113?30:12)+rPhase)
            const strip=surface(cache,'c'+i+','+j+','+k,392,208,api,frame,()=>api.corn(x,y,n))
            c.globalAlpha=(.98-.69*clamp((75-near)/39))*(1-dark*.11)
            c.drawImage(strip,x-39.2,y-89.5,196,104)
            c.globalAlpha=1
          }])
        }
      }
      for(let k=0;k<14;k++){
        const x=i*XSTEP+r()*XSTEP,y=j*YSTEP+r()*YSTEP
        const bend=seed(k+seedNum+535)
        if(!visible(x,y,21))continue
        const d=sin(t*2.1+x*.029+y*.013)*3.2
        for(let j=0;j<3+k%4;j++)stroke(c,'#343239ac',x+j*2,y,x+j*3+sin(k)*4+d,y-bend()*12,.7,.04)
      }
    }
    for(const f of g.prints){
      c.globalAlpha=clamp(1-f.t/4.6);oval(c,'#181a207e',f.x,f.y,4.5,1.6,f.a)
    }
    for(const f of g.stains){
      c.globalAlpha=clamp((8.2-f.t)*.26)*.85
      const v=f.k*(1.18-.38*Math.exp(-f.t*6)),ink='#651723'
      oval(c,ink,f.x,f.y,v,v*.44,f.a)
      if(v>8)for(let j=0;j<26;j++){
        const u=j*3.48+f.a,l=v*(.67+.66*sin(j*13+f.a*15)),k=v*(.12+.08*cos(j*46))
        const x=f.x+cos(u)*l,y=f.y+sin(u)*l*.49
        oval(c,ink,x,y,k*1.7,k,(u+f.a)*.5)
        const m=v*(1.18+.48*cos(j*63.3+f.a*33))
        const X=f.x+cos(u)*m,Y=f.y+sin(u)*m*.53
        if(j%3===1)stroke(c,ink,f.x,f.y,X,Y,k,.17)
        oval(c,ink,X+1.7,Y-1,.31+k*.35,.36+k*.11,u)
      }
    }
    c.globalAlpha=dark
    c.drawImage(veil.canvas,left-38+(p.x-cam.x)*.79,top-44+(p.y-cam.y-8)*.79)
    c.globalAlpha=1
    for(const [a] of posts)if(visible(a.x,a.y,130)){
      mist(c,a.x+20,a.y+2,74,[[0,'#fffef56f'],[.38,'#fffef52b'],[1,'#ffffff00']])
    }
    for(const e of g.runners){
      if(e.hidden||!visible(e.x,e.y,90))continue
      const distance=hypot(e.x-p.x,e.y-p.y)
      const alpha=(1-clamp((distance-157)/102)*dark*.94)*(feeding?1-.56*clamp(p.down*3):1)
      layer.push([e.y,()=>{
        c.globalAlpha=alpha*clamp((3.1-e.dead)/.72)
        drawActor(c,g.cast.api,e.id,e.x,e.y,e.dead)
        c.globalAlpha=1
      }])
    }
    const boss=g.boss
    if(boss){
      const d=hypot(boss.x-p.x,boss.y-p.y)
      layer.push([boss.y+(boss.prey!==-3?42:0),()=>{
        c.globalAlpha=clamp((3.1-boss.dead)/.75)*(1-.52*clamp((d-178)/89))
        drawActor(c,api,-2,boss.x,boss.y,boss.dead)
        c.globalAlpha=1
      }])
    }
    if(!g.eaten&&!(feeding&&boss?.age>=.15))
      layer.push([p.y+(p.down?90:0),()=>drawActor(c,api,-1,p.x,p.y,feeding?0:p.down,1+.09*p.hit/.4)])
    layer.sort((a,b)=>a[0]-b[0]);for(const item of layer)item[1]()
    for(const [a,b] of posts)wire(c,g,a,b)
    for(const [key,patch] of cache)if(!patch.visible)cache.delete(key)
    for(const b of g.birds)crow(c,b.x,b.y,.67+b.z*.1,b.z*14+1)
    for(let b of g.traces){
      // Follow the same hand and saddle offset as the in-engine muzzle.
      const u=clamp(b.t*b.speed/b.range)
      const x=b.x+b.mx*(1-u),y=b.y+b.my*(1-u)-28*u
      if(b.hot){
        mist(c,x,y,12+25*b.t,[[0,'#ffffffec'],[.4,'#fff9'],[1,'#ffffff00']])
        for(let k=-1;k<=1;k++)stroke(c,'#ffffffb1',x,y,x-b.dx*21+b.dy*k*5,y-b.dy*21-b.dx*k*5,2.4,.17)
        continue
      }
      const len=min(25,b.t*b.speed*.46)
      stroke(c,'#ffffff7e',x,y,x-b.dx*len*1.6,y-b.dy*len*1.6,2,.1)
      stroke(c,'#fff',x,y,x-b.dx*len,y-b.dy*len,1.65,.18)
      oval(c,W,x,y,2)
    }
    for(let d of g.drops)stroke(c,'#781221',d.x,d.y-d.z,d.x-d.dx*.038,d.y-d.z+(d.dz-d.dy)*.038,d.k*.65,.28)
    c.restore()
    if(p.hit>.015){c.fillStyle='rgba(110,8,20,'+p.hit*.7+')';c.fillRect(0,0,w,h)}
    if(!p.down)coat(c,w,h,g)
    else{
      const fade=clamp((p.down-(feeding?2.34:1.05))/.42)
      c.fillStyle='rgba(9,9,11,'+fade+')';c.fillRect(0,0,w,h)
    }
  }
}
