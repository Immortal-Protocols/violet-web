import {paper,line,oval,fill,seed,mist,rand,sin,abs} from './common.js'
import {ink} from './tube.js'
export const floorY=352
const gap='#110b24',lilac='#8c77cb'
function smooth(c,x,y,w,h,a,b){
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b)
 c.fillStyle=g;c.fillRect(x,y,w,h)
}
function cathedral(){
 const c=paper(600,360),r=seed(1641)
 c.translate(60,70)
 smooth(c,-60,-70,600,360,'#090c29','#6462ad')
 function arch(x,y,w,h,center){
   c.save();c.translate(x,y)
   const gate=new Path2D('M'+(-w)+' '+h+'V'+w+' Q'+(-w)+' '+w*.4+' 0 0 Q'+w+' '+w*.4+' '+w+' '+w+' V'+h+'Z')
   c.strokeStyle='#201633';c.lineWidth=17;c.stroke(gate)
   c.lineWidth=11;c.strokeStyle='#554983';c.stroke(gate)
   c.lineWidth=8;c.strokeStyle='#282442';c.stroke(gate)
   c.save();c.clip(gate)
   smooth(c,-w,0,w*2,h,'#242a78','#e789ac')
   for(let j=0;j<125;j++)ink(c,(r()*2-1)*w,h*r(),1,1,'#f5dbed')
   for(let j=0;j<15;j++)ink(c,(r()*2-1)*w,h*r(),r()*20+10,2,'#929dfe5e')
   if(center){
      mist(c,0,70,62,[[0,'#aee6ffcb'],[1,'#4b4bff00']])
      oval(c,'#ffeada',0,70,24);oval(c,'#89c5f5',-2,71,22)
      for(let j=0;j<33;j++)ink(c,30*r()-15,54+r()*30,3*r(),1+r()*2,'#608aca55')
   }
   for(let j=0;j<22;j++){
     const X=r()*2*w-w,Y=h-4-r()*35
     ink(c,X,Y,12,46,'#383362')
     fill(c,'#383362',X-3,Y,X+3,Y-8-r()*15,X+10,Y)
   }
   for(let d of [-1,1]){
      line(c,'#251934',2,d*w*.59,h,d*w*.59,w*.92,d*w*.38,w*.52,0,w*.23)
      for(let j=0;j<h;j+=26)line(c,'#39295077',1,-w,j,w,j+9)
      if(!center)for(let j=0;j<h;j+=17)line(c,'#3024509b',1,-w,j,w,j+34*d)
   }
   if(!center)ink(c,-1,0,2,h,gap)
   c.restore()
   c.strokeStyle='#130f27';c.lineWidth=3;c.stroke(gate)
   for(let d of [-1,1]){
      const u=d*(w+10)
      ink(c,u-4,w,9,h-w,gap)
      ink(c,u-3,w,3,h-w,'#504574')
      for(let j=0;j<3;j++){
        ink(c,u-8,w-3*j,17,3,'#241734')
        ink(c,u-8,w-3*j,17,1,lilac)
      }
   }
   c.restore()
 }
 for(let k=-3;k<=3;k++)arch(240+k*92,k?3+abs(k)*6:-8,k?27:43,k?130-abs(k)*6:155,!k)
 for(let i=0;i<6;i++){
   const x=10+i*92
   ink(c,x-5,-70,11,235,gap);ink(c,x+3,-70,2,226,'#574876')
   for(let k=-40;k<160;k+=13){ink(c,x-3,k,4,1,'#574876');ink(c,x-4,k+7,2,5,'#292347')}
   for(let d of [-1,1])line(c,'#221934',6,x,51,x+12*d,18,x+39*d,-13)
 }
 for(let i=0;i<80;i++){
   const x=r()*590-53,y=124+r()*23
   ink(c,x,y,18,53,'#241a3d')
   if(i%4===0){ink(c,x+4,y-11,2,12,gap);ink(c,x,y-8,10,2,gap)}
 }
 // Ruined altar and the four steps down to the nave.
 ink(c,235,50,10,95,'#1e1834');ink(c,212,70,56,8,'#1e1834')
 ink(c,235,50,2,94,'#433364');ink(c,212,70,56,2,'#433364')
 for(let i=0;i<4;i++){
   const x=206-7*i
   ink(c,x,125+5*i,480-x*2,8,gap);ink(c,x,125+5*i,480-x*2,2,'#78669b')
 }
 for(let j=0;j<5;j++){
    ink(c,-60,147+5*j,600,6,'#211837');ink(c,-60,147+5*j,600,1,'#706593')
 }
 for(let x of [60,148,332,420,240]){
   fill(c,'#a9cfff17',x+14,39,x-11,39,x-113,176,x-43,176)
   fill(c,'#ddd8ff14',x-5,45,x+2,45,x-71,176,x-91,176)
 }
 smooth(c,-60,172,600,116,'#524274','#0c0a22')
 for(let y of [174,183,197,220,251]){ink(c,-60,y,600,2,'#1d132f');ink(c,-60,y+2,600,1,'#716196')}
 for(let i=-10;i<=10;i++)line(c,'#1c1737',1.25,240+i*35,172,240+i*98,285)
 for(let i=0;i<540;i++)ink(c,240+sin(i*198)*44+(i%5-2)*90,173+115*r(),r()*21,1,'#b79eee29')
 for(let i=0;i<5;i++){
    const x=[19,100,205,316,450][i]
    line(c,gap,1.4,x,-69,x,i%2?32:19)
    for(let j=-5;j<=5;j++)ink(c,x+Math.round(j*2.2),Math.round((i%2?32:19)-j*j*.25),2,3,gap)
 }
 return c.canvas
}
export function church(){
 const back=cathedral(),chips=[],pews=[]
 function reset(){chips.length=0;pews.length=0;for(let x of [36,164,796,924])pews.push({x,whole:true})}
 function chunk(x,y,vx,vy,w,h,type,color){chips.push({x,y,vx,vy,w,h,type,color,t:0})}
 function wreck(x,y,d,r){
   if(y<floorY-95)return
   for(const p of pews)if(p.whole&&abs(p.x-x)<60+r){
     p.whole=false
     for(let i=0;i<15;i++)chunk(p.x+rand(-45,45),floorY-32,rand(-94,249)*d,-rand(64,340),rand(7,32),rand(2,8),'wood',i%2?'#aa7081':'#553256')
   }
 }
 function update(dt){
   for(let i=chips.length-1;i>=0;i--){
    const q=chips[i];q.t+=dt;q.x+=q.vx*dt;q.vy+=dt*866;q.y+=q.vy*dt
    if(q.y>floorY){q.y=floorY;q.vx*=.66;q.vy*=-.39}
    if(q.t>(q.type==='wood'?2.5:.32))chips.splice(i,1)
   }
 }
 function draw(c,t){
   c.drawImage(back,-120,-140,1200,720)
   for(let k=0;k<54;k++)ink(c,(k*471.3+sin(k*8+t)*14)%970,(k*36.9+t*(3+k%6))%353,2,2,'#ffead2aa')
   for(const p of pews){
     const x=p.x
     for(let v of [-44,34]){
       ink(c,x+v, p.whole?288:329,12,p.whole?64:23,gap)
       ink(c,x+v,p.whole?289:329,3,p.whole?62:19,'#98697d')
     }
     if(p.whole){
       ink(c,x-43,294,83,37,'#341c3c');ink(c,x-41,293,82,4,'#996280')
       for(let j=1;j<4;j++)ink(c,x+j*21-45,298,3,27,gap)
       ink(c,x-54,323,107,14,gap);ink(c,x-54,323,107,5,'#83486c')
     }
   }
   // Wicks share the warm reflection and cast light on the brass arms.
   for(let x of [84,262,698,876]){
     const y=285-(x%7)*4
     ink(c,x-3,y,7,337-y,gap);ink(c,x-18,333,38,6,gap)
     for(let d of [-1,0,1]){
       const u=x+d*17,v=y-14+11*abs(d),f=sin(u+t*13)*.14+1
       line(c,'#43203b',4,x,y+12,u,v+5,u,v)
       line(c,'#b2706c',2,x,y+9,u-2,v+4)
       ink(c,u-4,v-20,8,22,'#ad7372');ink(c,u-3,v-20,4,17,'#ffce91')
       ink(c,u-2,v-20,2,5,'#fffddc')
       mist(c,u,v-24,37*f,[[0,'#ffae48ad'],[1,'#f8341700']])
       fill(c,'#ff8c2c',u-5,v-23,u+2*sin(t*7+x),v-23-13*f,u+5,v-23,u,v-19)
       ink(c,u-2,v-28,4,7,'#fffbb8')
       for(let j=0;j<4;j++)ink(c,u+sin(j*74+x)*14-12,351+j*6,24-4*j,2,'#ee996947')
     }
   }
 }
 function front(c){
   for(const q of chips){
     c.save();c.translate(q.x,q.y);c.rotate(q.t*(q.vx*.048));ink(c,-q.w/2,0,q.w,q.h,q.color);c.restore()
   }
 }
 reset()
 return {draw,update,wreck,chunk,front,reset,pews,chips,get broken(){return pews.filter(p=>!p.whole).length}}
}
