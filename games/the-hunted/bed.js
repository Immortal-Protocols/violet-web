import {seed,stroke,oval,sin,cos,paper,clamp} from './common.js'

// A layer of litter registered to the path. Dry ink collects in the hollows.
// Cache two-dimensional floor marks independently of the living canopy.
export function bed(lane){
 const tiles=new Map()
 function* draw(i){
   const p=paper(840,320,1.5),r=seed(i*3319+131)
   p.translate(420,-320*i)
   for(let j=0;j<104;j++){
     if(j&&j%8===0)yield
     const y=i*320+r()*320,[x,w]=lane(-y),side=r()<.5?1:-1
     const d=w*(.36+r()*1.55),u=x+side*d
     const weight=clamp((d/w-.35)*1.4)*.76
     p.globalAlpha=weight
     const tilt=-.78+r()*.69
     for(let n=0;n<21;n++){
       const dx=r()*39-18,b=y+dx*tilt+r()*14
       if(b<i*320+5||b>(i+1)*320-5)continue
       const z=r()**2*14
       stroke(p,'#1d1a242e',u+dx,b,u+dx+z,b+z*tilt,r()*.95,.04)
     }
     if(y<i*320+18||y>(i+1)*320-18)continue
     for(let n=0;n<3;n++){
       const a=r()*6.28,X=u+14*r(),Y=y+r()*11,h=1+r()*6
       oval(p,'#13121654',X,Y+1,h,1.3,a)
       stroke(p,'#27232a',X,Y,X+cos(a)*h,Y+sin(a)*h,h*.39,.11)
       stroke(p,'#f9f5dc',X-.5,Y,X+cos(a)*h*.7,Y+sin(a)*h*.7,.41,0)
     }
   }
   return p.canvas
 }
 // Prepare a narrow strip ahead and behind the camera in small batches.
 // A cold start or a teleport can request a complete tile immediately.
 function prepare(i,now){
   if(!tiles.has(i))tiles.set(i,{job:draw(i)})
   const entry=tiles.get(i)
   if(!entry.job)return false
   do {
     const {value,done}=entry.job.next()
     if(done){entry.canvas=value;entry.job=null;break}
   }while(now)
   return true
 }
 // Opening view. No textures allocated on the first step off the title.
 for(let i=-2;i<=1;i++)prepare(i,true)
 return (c,oy)=>{
   const start=Math.floor(-oy/320),end=Math.floor((800-oy)/320)
   for(let i=start;i<=end;i++){
     prepare(i,true)
     c.drawImage(tiles.get(i).canvas,-420,i*320,840,320)
   }
   if(!prepare(start-1,false))prepare(end+1,false)
   for(const k of tiles.keys())if(k<start-2||k>end+2)tiles.delete(k)
 }
}
