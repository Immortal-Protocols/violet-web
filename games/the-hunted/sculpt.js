// Model coordinates are right, forward and up. A part carries its own grain
// and a local frame. All instances of a bone reuse one carved surface.
import {seed} from './common.js'
export const {sin,cos,PI,hypot,min,max,abs,sqrt}=Math
export const tau=2*PI, add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],sub=(a,b)=>add(a,mul(b,-1))
export const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
export const unit=a=>mul(a,1/(hypot(...a)||1)),lerp=(a,b,t)=>add(a,mul(sub(b,a),t))
export const Z=[0,0,1],X=[1,0,0],Y=[0,1,0]
export const frame=(a=0,p=0,b=0,s=1)=>{
 const f=[cos(a)*cos(p),sin(a)*cos(p),sin(p)],r=[sin(a),-cos(a),0],u=cross(r,f)
 return [mul(add(mul(r,cos(b)),mul(u,sin(b))),s),mul(f,s),mul(sub(mul(u,cos(b)),mul(r,sin(b))),s)]
}
export const orient=([r,f,u],[x,y,z])=>[0,1,2].map(i=>r[i]*x+f[i]*y+u[i]*z)
export const project=([x,y,z])=>[x,y-z*.91]
export function chisel(id){
 const r=seed(id),data=[]
 function tri(a,b,c,ink){
   const n=unit(cross(sub(b,a),sub(c,a)))
   for(const p of [a,b,c])data.push(...p,...n,ink)
 }
 function quad(a,b,c,d,ink){tri(a,b,c,ink);tri(a,c,d,ink)}
 function link(A,B,n,ink){
   for(let i=0;i<n;i++){
     const j=(i+1)%n
     quad(A[i],A[j],B[j],B[i],ink<0?ink:ink*(.71+r()*.55))
   }
 }
 // Rough rings with a parallel-transport frame along each taper.
 function tube(nodes,radii,ink=.1,n=6,rag=.09){
   let prev,u
   const ang=Array.from({length:n},(_,i)=>tau*(i+r()*.1)/n)
   for(let i=0;i<nodes.length;i++){
     const a=nodes[i],axis=unit(sub(nodes[min(i+1,nodes.length-1)],nodes[max(0,i-1)]))
     u??=abs(axis[0])<.86?X:Y
     const v=unit(cross(axis,u));u=unit(cross(v,axis))
     const ring=ang.map(t=>{
       const rad=(1+(r()-.5)*rag*2)*radii[i]
       return add(a,add(mul(u,cos(t)*rad),mul(v,sin(t)*rad)))
     })
     if(prev)link(prev,ring,n,ink)
     if(i===0||i===nodes.length-1)for(let k=0;k<n;k++)tri(a,ring[(k+(i?0:1))%n],ring[(k+(i?1:0))%n],ink)
     prev=ring
   }
 }
 function pole(a,b,w,v=.02,ink=.085,n=5){tube([a,b],[w,v],ink,n)}
 function nick(a,b,w,ink=.08){
   const p=unit(cross(sub(b,a),[r(),r(),r()]))
   tri(add(a,mul(p,w)),sub(a,mul(p,w)),b,ink)
 }
 function globe(p,scale,ink=.2,n=12,m=8,rough=.04){
   let prev
   for(let j=0;j<=m;j++){
     const f=PI*(j/m-.5),row=[]
     for(let k=0;k<n;k++){
       const t=tau*k/n
       row.push(add(p,[cos(f)*cos(t),cos(f)*sin(t),sin(f)].map((v,i)=>v*scale[i]*(1+rough*(r()-.5)*2))))
     }
     if(prev)link(prev,row,n,ink);prev=row
   }
 }
 function box(x,y,z,w,d,h,ink){
   const q=(x0,y0,z0)=>[x+x0*w,y+y0*d,z+z0*h]
   const a=[q(0,0,0),q(1,0,0),q(1,1,0),q(0,1,0)],b=a.map(p=>add(p,[0,0,h]))
   link(a,b,4,ink);quad(...b,ink);quad(...a.reverse(),ink)
 }
 return {r,tri,quad,tube,pole,nick,globe,box,finish:()=>new Float32Array(data)}
}

// Canvas fallback uses the same geometry, perspective and articulated pose.
export function software(c,model,at,axes){
 const faces=[]
 for(let i=0;i<model.length;i+=21){
   const p=[]
   for(let k=i;k<i+21;k+=7)p.push(add(at,orient(axes,model.subarray(k,k+3))))
   const tone=model[i+6],shade=tone<0?-tone:.055+tone*(.46+abs(model[i+4])*.88)
   const v=min(255,Math.round(shade*240))
   faces.push([p.reduce((d,a)=>d+a[1]+a[2]*.91,0),v,...p.map(project)])
 }
 faces.sort((a,b)=>a[0]-b[0])
 for(const [,v,a,b,d] of faces){
   c.fillStyle=c.strokeStyle='rgb('+v+','+v+','+min(255,v+2)+')'
   c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...d);c.closePath();c.lineWidth=.43;c.fill();c.stroke()
 }
}
