import {end,posts,lane,postX} from './woods.js'
import {clamp,hypot,min,max} from './common.js'

// One map for foot contact, line of sight, the charge and path planning.
// Hash the whole footprint including both ends of the fallen timber.
export function passage(world){
 const cells=new Map(),cell=x=>Math.floor(x/80),key=(x,y)=>y*128+x
 const barriers=world.logs.map(v=>v.tree?{...v,r:v.r*1.78}:
   {...v,x:v.x-v.ux*v.len*.14,y:v.y-v.uy*v.len*.14,len:v.len*1.14})
 const door=lane(end)[0]
 for(let i=0;i<3;i++)barriers.push({x:postX(i),y:-posts[i],r:12})
 // Match the church's fixed 0.414 radian bearing and actual foundation.
 for(let j=0;j<4;j++)barriers.push({x:door+7*j,y:-end-14-j*17,r:16,ux:Math.cos(.414),uy:Math.sin(.414),len:85})
 barriers.push({x:door-4,y:-end+1,r:19,ux:Math.cos(.414),uy:Math.sin(.414),len:19})
 for(const o of barriers){
   const u=(o.len||0)*(o.ux||0),v=(o.len||0)*(o.uy||0)
   o.ax=o.x-u;o.ay=o.y-v;o.bx=o.x+u;o.by=o.y+v
   for(let j=cell(o.y-Math.abs(v)-o.r);j<=cell(o.y+Math.abs(v)+o.r);j++)
   for(let i=cell(o.x-Math.abs(u)-o.r);i<=cell(o.x+Math.abs(u)+o.r);i++){
     const k=key(i,j)
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push(o)
   }
 }
 function range(x,y,u,v,r,check){
   for(let j=cell(min(y,v)-r);j<=cell(max(y,v)+r);j++)
   for(let i=cell(min(x,u)-r);i<=cell(max(x,u)+r);i++){
     const bucket=cells.get(key(i,j))
     if(bucket)for(const o of bucket)if(check(o))return true
   }
   return false
 }
 function dsq(x,y,a,b,u,v){
   const X=u-a,Y=v-b,t=clamp(((x-a)*X+(y-b)*Y)/(X*X+Y*Y||1))
   return (x-a-t*X)**2+(y-b-t*Y)**2
 }
 function clear(x,y,u,v,r){
   return !range(x,y,u,v,r,o=>{
     const s=(o.r+r)**2
     if(!o.len)return dsq(o.x,o.y,x,y,u,v)<s
     const {ax:a,ay:b,bx:f,by:g}=o
     if(min(dsq(a,b,x,y,u,v),dsq(f,g,x,y,u,v),dsq(x,y,a,b,f,g),dsq(u,v,a,b,f,g))<s)return true
     const cross=(u-x)*(g-b)-(v-y)*(f-a)
     if(!cross)return false
     const t=((a-x)*(g-b)-(b-y)*(f-a))/cross,k=((a-x)*(v-y)-(b-y)*(u-x))/cross
     return t>=0&&t<=1&&k>=0&&k<=1
   })
 }
 function slide(o,dx,dy,r,others=[]){
   let x=o.x+dx,y=o.y+dy,hit=false
   for(let i=0;i<6;i++){
     x=clamp(x,-565,565);y=clamp(y,-end-230,313)
     let moved=false
     function repel(X,Y,R){
       const d=hypot(x-X,y-Y)
       if(d>=R)return
       const ax=d?(x-X)/d:1,ay=d?(y-Y)/d:0
       x=X+ax*(R+.018);y=Y+ay*(R+.018)
       const into=min(0,ax*o.vx+ay*o.vy)
       o.vx-=ax*into;o.vy-=ay*into
       moved=true
     }
     for(const q of others)if(q!==o&&!q.dead)repel(q.x,q.y,r+q.radius)
     range(x,y,x,y,r,z=>{
       const t=z.len?clamp((x-z.x)*z.ux+(y-z.y)*z.uy,-z.len,z.len):0
       const X=t?z.x+t*z.ux:z.x,Y=t?z.y+t*z.uy:z.y
       if(hypot(x-X,y-Y)<r+z.r){hit=true;repel(X,Y,r+z.r)}
     })
     if(!moved)break
   }
   o.x=x;o.y=y
   return hit
 }
 // Local, bounded A*. Smooth each route with capsule casts so that feet
 // describe curves around the trunk rather than following a square lattice.
 function route(b,p){
   const open=[],visited=new Map(),r=b.radius-.1
   let best
   function add(i,j,cost,prev){
     const id=j*512+i
     if((visited.get(id)??Infinity)<=cost)return
     const x=b.x+i*19,y=b.y+j*19
     if(x< -565||x>565||y< -end-230||y>313)return
     if(prev&&!clear(prev.x,prev.y,x,y,r))return
     const d=hypot(x-p.x,y-p.y)
     visited.set(id,cost)
     open.push({i,j,id,cost,prev,x,y,d,score:d*1.15+cost})
   }
   add(0,0,0)
   for(let iter=0;iter<440&&open.length;iter++){
     let z=0
     for(let k=1;k<open.length;k++)if(open[k].score<open[z].score)z=k
     const n=open[z]
     open[z]=open[open.length-1];open.pop()
     if(visited.get(n.id)<n.cost)continue
     if(!best||best.d>n.d)best=n
     if(n.d<29||clear(n.x,n.y,p.x,p.y,r)){best=n;break}
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(i||j)add(n.i+i,n.j+j,n.cost+(i*j?26.87:19),n)
   }
   const points=[]
   while(best?.prev){points.push({x:best.x,y:best.y});best=best.prev}
   return points
 }
 function steer(b,p){
   if(b.age>=(b.planAt||0)){
     b.path=clear(b.x,b.y,p.x,p.y,b.radius-.1)?[]:route(b,p)
     b.planAt=b.age+(b.path.length?.38:.12)
   }
   const pts=b.path
   while(pts?.length&&hypot(b.x-pts.at(-1).x,b.y-pts.at(-1).y)<8)pts.pop()
   if(pts?.length)for(const q of pts)if(clear(b.x,b.y,q.x,q.y,b.radius-.1))return q
   return p
 }
 return {slide,clear,steer,barriers}
}
