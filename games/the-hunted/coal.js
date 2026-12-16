import {paper,clamp,seed,fill,path,stroke,oval,line,sin,cos,PI,wash,mist} from './common.js'

// Build a field of crushed charcoal in the fibres. The wide patches and the
// tiny dry skips belong to the drawing, so they stay still when the camera moves.
export function bite(ctx,amount=1){
 const w=ctx.canvas.width,h=ctx.canvas.height
 const img=ctx.getImageData(0,0,w,h),d=img.data,r=seed(632198)
 const tooth=new Float32Array(w*h)
 for(const [sx,sy,a] of [[55,85,.32],[16,17,.28],[4,7,.33],[2,2,.37],[1,7,.27]]){
   const stride=2+Math.ceil(w/sx),coat=Float32Array.from({length:stride*(2+Math.ceil(h/sy))},()=>r()-.5)
   for(let y=0;y<h;y++){
     const k=(y/sy|0)*stride,v=y/sy%1
     for(let x=0;x<w;x++){
       const n=k+(x/sx|0),u=x/sx%1
       tooth[y*w+x]+=a*((coat[n]*(1-u)+coat[n+1]*u)*(1-v)+(coat[n+stride]*(1-u)+coat[n+stride+1]*u)*v)
     }
   }
 }
 for(let i=0;i<tooth.length;i++){
   const j=i*4,l=d[j+1]/255,q=tooth[i]+(r()-.5)*.59
   const wash=clamp(.55-Math.abs(l-.51))*.94+.075
   const p=(q*.54+Math.sign(q)*Math.max(0,Math.abs(q)-.22)**2*4.8)*amount*wash
   for(let k=0;k<3;k++)d[j+k]+=p*255
 }
 ctx.putImageData(img,0,0)
 return ctx.canvas
}
export function sentinel(){
 const c=paper(400,570,2),r=seed(26999),black='#09090a'
 wash(c,0,0,400,570,[[0,black],[.16,'#0e0e10'],[.34,'#bababa'],[.62,'#faf9f6'],[.86,'#c5c6c7'],[1,black]])
 // Moon behind the limbs. Drybrush light in the centre, cloud breaks
 // and faint razor cuts around a deckled edge.
 mist(c,212,329,205,[[0,'#fffef9'],[.76,'#f8f8f8'],[1,'#eee0']])
 oval(c,'#fffef9',209,326,142,141)
 for(let i=0;i<490;i++){
   const a=r()*2*PI,x=209+141*cos(a),y=326+141*sin(a)
   stroke(c,'#fffdf4a8',x,y,x+(r()-.47)*33,y+r()*2,.4+r()*.86,.09)
 }
 // Far birches between the ribs of the silhouette.
 for(let j=0;j<183;j++){
   const x=r()*400,z=r()*142+114
   stroke(c,'#17171a17',x,490,x+17*r()-8,z,r()*4,.03)
 }
 // Broken ranks, bleached away in the middle distance. Keep the clearing
 // behind the traveller empty of cross strokes.
 const dry=seed(661)
 for(let depth=0;depth<3;depth++){
   const tone=['#2723281f','#1c1c2252','#16151992'][depth]
   for(let s of [-1,1])for(let n=0;n<13;n++){
     const x=196+s*(65+dry()*160+15*depth)
     const top=266+dry()*157-35*depth,w=.36+depth*1.5+dry()*2.1
     const tip=x+dry()*19-9
     stroke(c,tone,x,532,tip,top,w,.06)
     for(let i=0;i<9;i++){
       const u=.1+i*.084,side=i%2?1:-1
       const X=x*u+tip*(1-u),y=top+(532-top)*u
       const span=(5+dry()*41)*side*(.32+u)
       const end=y+span*side*(dry()-.7)
       stroke(c,tone,X,y,X+span,end,w*.48,.1)
       for(let k=1;k<7;k++){
         const f=k*.14,b=X+f*span,a=y+(end-y)*f
         stroke(c,tone,b,a,b+side*(3+dry()*12),a+dry()*24-4,w*dry()*.6,.05)
       }
     }
   }
 }
 mist(c,193,487,86,[[0,'#fff'],[.45,'#e8e8e8af'],[1,'#eee0']])
 for(let j=0;j<480;j++){
    let x=r()*400,v=Math.abs(x-192)/200
    stroke(c,black,x,553,x+(r()-.48)*31,521-r()*v*v*120,r()*3.6,.05)
 }
 for(let side of [-1,1])for(let j=0;j<60;j++){
    const x=195+side*(42+dry()*170),length=(Math.abs(x-195)*.53+3)*dry(),a=x-dry()*21
    const b=534-length
    line(c,black,1.24,x,537,a,b)
    for(let k=0;k<5;k++){
      const start=b+length*(.04+dry()*.4)
      stroke(c,black,a,start,a+side*(6+dry()*11),start-6-dry()*20,1.4,.09)
    }
 }
 wash(c,0,491,400,79,[[0,'#09090a00'],[.43,black],[1,black]])
 wash(c,0,0,400,202,[[0,black],[.61,'#09090af7'],[1,'#09090a00']])
 return bite(c,1.54)
}
