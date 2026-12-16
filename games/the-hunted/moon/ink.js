// Shared charcoal, bone and the occasional dark red stain. All coordinates are logical pixels.
export const K='#09090b', W='#f5f4f0', TAU=2*Math.PI
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function paper(w,h,scale=1) {
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  const c=canvas.getContext('2d')
  c.scale(scale,scale);c.lineCap='round';c.lineJoin='round'
  return c
}
export function line(c,color,width,...pts){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
}
export function fill(c,color,...pts){
  c.fillStyle=color;c.beginPath();c.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fill()
}
export function oval(c,color,x,y,w,h=w,r=0){
  c.beginPath();c.ellipse(x,y,Math.abs(w),Math.abs(h),r,0,TAU);c.fillStyle=color;c.fill()
}
export function stroke(c,ink,x,y,X,Y,a,b) {
  const dx=X-x,dy=Y-y,h=Math.hypot(dx,dy)||1,p=dy/h,q=-dx/h
  fill(c,ink,x+p*a,y+q*a,X+p*b,Y+q*b,X-p*b,Y-q*b,x-p*a,y-q*a)
}
export function mist(c,x,y,r,colors){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  for(const [at,s] of colors)g.addColorStop(at,s)
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
export function wash(c,x,y,w,h,colors){
  const g=c.createLinearGradient(x,y,x,y+h)
  for(const [at,s] of colors)g.addColorStop(at,s)
  c.fillStyle=g;c.fillRect(x,y,w,h)
}
export function grain(){
  const c=paper(342,397),img=c.createImageData(342,397),d=img.data,r=seed(46)
  for(let i=0;i<d.length;i+=4){
    const v=r()<.49?0:255
    d[i]=d[i+1]=d[i+2]=v;d[i+3]=(r()**1.6)*44
  }
  c.putImageData(img,0,0)
  for(let i=0;i<130;i++){
    let x=r()*342,y=r()*397
    line(c,r()<.5?'#0002':'#fff2',.4+r(),x,y,x+r()*7,y+r()*3)
  }
  return c.canvas
}
export function texture(c,noise,w,h,t,alpha=.82,native=false){
  c.save();c.globalAlpha=alpha
  // On slower renderers sample the grain pixel-for-pixel, without
  // filtering the whole field a second time.
  if(native)c.resetTransform()
  else c.scale(.79,.79)
  const x=(t*9|0)*71%342,y=(t*9|0)*47%397
  c.translate(-x,-y)
  c.fillStyle=c.createPattern(noise,'repeat')
  c.fillRect(x,y,native?c.canvas.width:w/.79,native?c.canvas.height:h/.79);c.restore()
}
// A small alphabet drawn from individual pen paths. Each pass follows the same skeleton.
const letters={
 A:'1 19 5 0 10 19/3 12 8 11',B:'1 19 1 1 6 0 9 2 9 6 6 9 1 10 7 9 10 12 10 15 8 18 1 19',
 C:'10 2 7 0 3 1 1 5 1 14 3 18 7 19 10 17',D:'1 19 1 0 6 1 9 5 10 12 8 16 5 18 1 19',
 E:'10 0 1 1 1 19 10 18/0 10 8 9',F:'10 0 1 1 1 19/0 10 8 9',G:'10 4 8 1 5 0 2 2 0 8 1 15 4 19 8 18 10 15 10 10 6 10',
 H:'1 0 1 19/10 0 10 19/0 10 11 8',I:'0 1 7 0/3.5 1 3 19/0 19 7 18',J:'2 1 10 0 9 15 8 18 4 19 1 17 0 13',
 K:'1 0 1 19/10 0 1 11 10 19',L:'1 0 1 19 10 18',M:'0 19 1 0 6 13 12 0 13 19',N:'1 19 1 0 11 19 10 0',
 O:'5 0 2 2 0 8 .5 14 2 18 6 19 9 16 11 10 10 4 8 1 5 0',P:'1 19 1 1 6 0 10 2 10 6 7 9 1 10',
 Q:'5 0 1 3 0 12 2 18 6 19 10 16 11 7 9 2 5 0/6 14 12 21',R:'1 19 1 1 6 0 9 2 9 6 6 9 1 10 11 19',
 S:'10 3 7 0 3 1 1 4 2 7 9 11 10 15 8 18 4 19 0 16',T:'0 1 11 0/6 0 5 19',
 U:'1 0 1 14 3 18 6 19 9 17 10 12 10 0',V:'0 0 5 19 11 0',W:'0 0 3 19 7 6 10 19 14 0',
 X:'1 0 10 19/11 0 0 19',Y:'0 0 5 10 5 19/11 0 5 10',Z:'0 1 10 0 0 19 11 18',
 0:'5 0 2 2 1 6 1 15 3 19 7 18 9 14 9 4 8 1 5 0',1:'1 5 6 0 6 19/2 19 10 19',2:'0 4 4 0 8 1 10 4 9 8 0 19 10 18',
 3:'0 2 4 0 9 2 9 6 4 9 9 11 10 15 7 18 3 19 0 17',4:'8 19 8 0 0 13 11 12',5:'9 0 1 1 0 9 6 8 10 11 9 16 7 18 3 19 0 17',6:'9 1 6 0 2 3 0 13 2 18 6 19 10 16 9 11 6 9 1 11',7:'0 1 10 0 3 19',8:'5 9 1 6 1 2 5 0 9 2 9 6 1 12 1 16 5 19 9 17 9 12 5 9',9:'0 18 4 19 8 16 10 6 8 1 4 0 1 3 1 8 5 10 9 8',
 '/':'1 20 9 -1','+':'1 10 11 10/6 4 6 16','-':'1 10 9 10','?':'0 4 3 0 8 0 10 4 9 7 5 10 5 13/5 18 5 19'
}
for(const k in letters)letters[k]=letters[k].split('/').map(p=>p.split(' ').map(Number))
const width=l=>l===' '?7:l==='I'?7:l==='M'||l==='W'?14:11
export function pen(c,text,x,y,size,color=W,weight=1.55,spacing=4,max=1e4,rough=0){
  const r=seed(342+text.length),w=[...text].reduce((a,l)=>a+width(l)+spacing,-spacing)
  c.save();c.translate(x,y);c.scale(Math.min(size/19,max/w),size/19);c.translate(-w*.5,-9.5)
  for(const l of text){
    c.save();c.translate(0,(r()-.5)*(.56+rough*1.25));c.rotate((r()-.5)*(.055+rough*.072))
    c.transform(1,0,(r()-.7)*.072,1+(r()-.5)*(.045+.08*rough),0,0)
    for(const p of letters[l]||[]){
      line(c,color,weight,...p)
      if(rough){
        for(let i=0;i<p.length-2;i+=2){
          const x=p[i],y=p[i+1],dx=p[i+2]-x,dy=p[i+3]-y
          stroke(c,color,x,y,x+dx,y+dy,weight*(.36+r()*.48),weight*.3)
          for(let j=0;j<10;j++){
            let u=(r()-.5)*weight*1.72,v=(r()-.5)*weight*1.7
            const a=(r()-.25)*.34,b=.5+r()*.67
            c.globalAlpha=.24+r()*.58
            line(c,color,.04+r()*.16,x+dx*a+u,y+dy*a+v,x+dx*b+u*.85,y+dy*b+v)
          }
          c.globalAlpha=1
        }
      }
    }
    c.restore();c.translate(width(l)+spacing,0)
  }
  c.restore()
}
export function tag(c,text,x,y,size,color=W,max=600,space=1.7){
  c.save();c.fillStyle=color;c.font='bold '+size+'px "Courier New",monospace';c.textBaseline='middle';c.textAlign='center'
  const step=c.measureText('E').width+space
  c.translate(x,y);c.scale(Math.min(1,max/(text.length*step)),1)
  for(let i=0;i<text.length;i++)c.fillText(text[i],(i-(text.length-1)/2)*step,0)
  c.restore()
}
export function swatch(c,x,y,w,h,color){
  const r=seed(71);c.save();c.translate(x,y);c.rotate(-.021)
  c.fillStyle=color;c.fillRect(-w*.46,-h*.46,w*.92,h*.92)
  for(let i=0;i<h*2;i++){
    const yy=(r()-.5)*h
    line(c,color,.4+r()*2.3,-w*.45-r()*w*.071,yy,0,yy+1-r()*2,w*.45+r()*w*.061,yy-r()*3)
  }
  for(let i=0;i<48;i++){
    const k=(r()-.5)*w,x=r()*15,u=(r()-.5)*h
    line(c,'#07070943',r()*.68,k,u,k+x,u-.5)
  }
  c.restore()
}
export function star(c,x,y,s,color=W){fill(c,color,x,y-s,x+s*.2,y-s*.2,x+s*.72,y,x+s*.2,y+s*.2,x,y+s,x-s*.2,y+s*.2,x-s*.72,y,x-s*.2,y-s*.2)}
