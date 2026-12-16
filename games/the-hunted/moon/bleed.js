import {seed,clamp,stroke,oval,paper} from './ink.js'
const {sin,cos,abs}=Math

// Ink follows the original impact. One translucent ragged edge plus thin
// filaments share the same centreline as the airborne fan. Reuse the dry prints.
function print(index){
  const p=paper(162,104,1.25),r=seed(51984+index*451)
  p.translate(62,52)
  const contour=[]
  for(let j=0;j<128;j++){
    const a=j*Math.PI/64
    const u=14+3.1*sin(5*a+index)+2*sin(a*9)+1.6*cos(a*13)+r()*3
    contour.push([(u+6)*cos(a)+5*sin(a*3),u*.68*sin(a)])
  }
  for(let i=0;i<25;i++){
    const a=(r()-.48)*(i<16?1.52:6.28),l=16+55*r()**2
    const x=l*cos(a),y=l*.6*sin(a)
    const size=.23+r()*1.39,tip=.04+r()*.45
    const bend=r()*5-2.5
    const tx=x*.48,ty=y*.48+bend
    stroke(p,'#65132688',0,0,tx,ty,2.3*size,size)
    stroke(p,'#601124ad',tx,ty,x,y,size,tip)
    for(let k=0;k<5;k++){
      const s=1+r()*.36
      oval(p,'#67112aba',x*s+r()*3,y*s+r()*4-2,.32+r()*size,.2+r()*.68,a)
    }
  }
  for(let i=0;i<5;i++){
    const spread=1.17-i*.12
    p.fillStyle=['#59132a20','#81152a49','#75152786','#57122490','#3c0a1e86'][i]
    p.beginPath()
    for(const [x,y] of contour)p.lineTo(x*spread+r()*1.9,y*spread+r()*1.7)
    p.closePath();p.fill()
  }
  for(let i=0;i<290;i++){
    const [x,y]=contour[i%128],u=.43+r()*.84
    oval(p,i%3===0?'#d6aeab23':'#32091951',x*u,y*u,r()*.93,r()*.49)
  }
  return p.canvas
}
export function bleeds(){
  const stamps=[]
  return (c,g,visible)=>{
    for(const m of g.stains){
      if(!visible(m.x,m.y,123))continue
      const u=clamp((32-m.t)*.12)
      const k=m.k*(.7+.35*(1-Math.exp(-m.t*4.8))+.085*clamp(m.t/4))
      if(m.k<3.3){
        c.globalAlpha=u*.83
        oval(c,'#651226',m.x,m.y,k*.67,k*.39,m.a)
        if(m.k>1.6)stroke(c,'#671125dc',m.x,m.y,m.x+cos(m.a)*k*2,m.y+sin(m.a)*k,k*.36,.05)
        continue
      }
      c.save();c.globalAlpha=u*(m.k>15?.92:.67)
      c.translate(m.x,m.y);c.rotate(m.a*.68)
      const id=abs(Math.round(m.x*11+m.y*23))%9,scale=k/21
      c.drawImage(stamps[id]??=print(id),-62*scale,-52*scale,162*scale,104*scale)
      c.restore()
    }
    c.globalAlpha=1
  }
}
export function spray(c,g){
  for(const d of g.drops){
    const x=d.x,y=d.y-d.z
    const speed=d.dz-d.dy,dt=.022+.004*d.k
    const tailX=x-d.dx*dt,tailY=y+speed*dt+420*dt*dt
    const a=d.k
    stroke(c,'#651125ea',x,y,tailX,tailY,a*.53,.08)
    if(a>1.15){
      stroke(c,'#530c1b8e',tailX,tailY,tailX-d.dx*dt*.81,tailY+speed*dt*.79,a*.18,.05)
      oval(c,'#781728df',x,y,a*.64,a*.39,Math.atan2(-speed,d.dx))
      oval(c,'#551020c0',tailX+1.22*a,tailY+1.7,a*.29,a*.2)
    }
  }
}
