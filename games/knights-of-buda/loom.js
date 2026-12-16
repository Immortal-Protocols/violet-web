/*
  Violet • Knights of Buda
  The loom stores a dye number at each crossing. No imported pictures, fonts,
  models or sound files. The display canvas only receives finished thread pixels.
*/
'use strict';
const canvas=document.querySelector('canvas'), screenCtx=canvas.getContext('2d',{alpha:false});
const PI=Math.PI, TAU=PI*2, {sin,cos,abs,min,max,floor,round,sqrt,exp,pow}=Math;
const sat=t=>min(1,max(0,t)), lerp=(a,b,t)=>a+(b-a)*t, smooth=t=>(t=sat(t),t*t*(3-2*t)),
 ease=(a,b,t)=>smooth((t-a)/(b-a)), mod=(v,m)=>(v%m+m)%m;
function rng(s){return ()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296}
const dye=[0];
function wool(hex){dye.push(parseInt(hex,16));return dye.length-1}
function skein(s){return s.split(' ').map(wool)}
const [ink,jet,night,sea,sky,sky2,mist,cld,ivory,light,flax,cream,ash,grey,shade,rock,slate,
 darkwood,wood,oak,cedar,tan,honey,path,sand,earth,ox,rust,wine,red,rose,pink,blush,
 pine,leaf,moss,grass,lime,reed,olive,straw,gold,shine,amber,bronze,coffee,
 violet,lilac,blue,denim,milk,snow,steel,mirror,iron,metal,black,smoke] =
 skein('181723 151f25 202039 354766 7d9bbe 90afca b8c8d6 dbddda fff5d8 fffbec e2ceb0 eee5d6 c6bfc0 aca8ae 837c85 544d5b 373448 2d1d23 5a2c25 893e2a b45b34 d2854c e7ad68 e9c499 e4b884 b47a52 471e2b 643035 871931 b8263b e34b49 e79295 e5b9be 233d30 395231 5e752f 7b9138 9da646 b8b45a 838733 d4c175 eeba54 ffe7a1 c88731 955328 543635 674965 ae7a91 28488c 5676a4 e4ebef fffff4 b3c4d4 f0f4f1 67708b 8c9bb5 171722 353142');
let W,H,C,B,portrait,cloth,bg,old,S,output,pixels,variants,patterns,local=[1,0,0,1,0,0],stack=[];
/* Work in stitch counts. Each course is sewn as one or more runs. */
function push(x=0,y=0,sx=1,sy=1,angle=0){
 const [a,b,c,d,e,f]=local, u=cos(angle),v=sin(angle);stack.push(local);
 local=[(a*u+c*v)*sx,(b*u+d*v)*sx,(c*u-a*v)*sy,(d*u-b*v)*sy,a*x+c*y+e,b*x+d*y+f];
}
function pop(){local=stack.pop()}
function point(x,y){let [a,b,c,d,e,f]=local;return [x*a+y*c+e,x*b+y*d+f]}
let cloudLayer=false,threadPhase=0;
function yarnOrigin(x,y){
 let [u,v]=point(x,y);
 threadPhase=((round(u)&15)+(round(v)&15)*16)<<8
}
function knot(x,y,k){x=round(x);y=round(y);if(x>=0&&x<W&&y>=0&&y<H&&(!cloudLayer||cloth[x+y*W]===sky))cloth[x+y*W]=k|threadPhase}
function dot(k,x,y){let l=local;knot(l[0]*x+l[2]*y+l[4],l[1]*x+l[3]*y+l[5],k)}
function run(k,y,x,z){if(y<0||y>=H||x>=W||z<0)return;let i=y*W;if(cloudLayer){
  for(let j=i+max(0,x),end=i+min(W,z+1);j<end;j++)if(cloth[j]===sky||cloth[j]===cld||cloth[j]===mist)cloth[j]=k;
 }else cloth.fill(k|threadPhase,i+max(0,x),i+min(W,z+1))}
const crossings=new Float64Array(256),coords=new Float64Array(512);
function field(k,...p){
 const [a,b,c,d,e,f]=local,n=p.length;
 let hi=-1,lo=H;
 for(let j=0;j<n;j+=2){let x=p[j],y=p[j+1];coords[j]=x*a+y*c+e;const v=coords[j+1]=x*b+y*d+f;lo=min(lo,v);hi=max(hi,v)}
 for(let y=max(0,Math.ceil(lo));y<=hi&&y<H;y++){
  let m=0;
  for(let i=0,j=n-2;i<n;j=i,i+=2){
   let yi=coords[i+1],yj=coords[j+1];if((yi>y)===(yj>y))continue;
   let t=coords[i]+(y-yi)*(coords[j]-coords[i])/(yj-yi);
   let r=m++;while(r>0&&crossings[r-1]>t){crossings[r]=crossings[r-1];r--}crossings[r]=t;
  }
  for(let i=0;i<m;i+=2)run(k,y,round(crossings[i]),round(crossings[i+1]))
 }
}
function box(k,x,y,w,h){
 let [a,b,c,d,e,f]=local;if(b||c){field(k,x-.45,y-.45,x+w-.55,y-.45,x+w-.55,y+h-.55,x-.45,y+h-.55);return}
 let q=round(x*a+e),r=round((x+w-1)*a+e),t=round(y*d+f),z=round((y+h-1)*d+f);
 for(let j=min(t,z);j<=max(t,z);j++)run(k,j,min(q,r),max(q,r));
}
function seed(k,x,y,rx,ry=rx){
 let [a,b,c,d,e,f]=local,X=a*x+c*y+e,Y=b*x+d*y+f;
 let A=a*rx,D=d*ry,F=c*ry,G=b*rx,s=G*G+D*D,rad=sqrt(s),slope=(A*G+F*D)/s,r=abs(A*D-F*G)/s;
 if(rad<.7){knot(X,Y,k);return}
 for(let j=Math.ceil(Y-rad);j<=Y+rad;j++){let l=j-Y,dx=r*sqrt(max(0,s-l*l)),mid=X+l*slope;run(k,j,round(mid-dx),round(mid+dx))}
}
function cord(k,w,...p){
 let [a,b,c,d,e,f]=local,rad=w*.5*sqrt(abs(a*d-b*c)),x0,y0;
 for(let i=0;i<p.length;i+=2){
  let x=a*p[i]+c*p[i+1]+e,y=b*p[i]+d*p[i+1]+f;
  if(i){
   let dx=x-x0,dy=y-y0,n=max(1,Math.ceil(max(abs(dx),abs(dy))));
   if(rad<.84)for(let j=0;j<=n;j++)knot(x0+dx*j/n,y0+dy*j/n,k);
   else for(let j=0;j<=n;j++){
    let X=x0+dx*j/n,Y=y0+dy*j/n;
    for(let v=Math.ceil(Y-rad);v<=Y+rad;v++){let rr=sqrt(max(0,rad*rad-(Y-v)*(Y-v)));run(k,v,Math.ceil(X-rr),floor(X+rr))}
   }
  }x0=x;y0=y;
 }
}
function diamond(k,x,y,r,h=r){for(let j=-h;j<=h;j++){let d=round(r*(1-abs(j)/h));cord(k,1,x-d,y+j,x+d,y+j)}}
// Each colour run is sewn in small groups. A run can turn back on itself,
// split into individual knots, or carry over 2 warp or weft threads. The
// four samples of one long stitch share a single twist and yarn tension.
let tables,stitches,widths,dirty,selvedge,fringe;
const lots=48;
function filamentBook(n,spanX,spanY,lay){
 let rnd=rng(31071+lay),tiles=[];
 for(let v=0;v<lots;v++){
  let L=spanX*n,Ht=spanY*n;
  let sx=.188*(rnd()-.5),sy=.175*(rnd()-.5),spin=rnd()*TAU,fuzz=rnd()*16;
  let taper=.95+.16*rnd(),curve=.046*sin(spin),cast=(rnd()+rnd()-1)*16;
  let bundle=Array.from({length:spanX*spanY},()=>new Int8Array(n*n));
  for(let j=0;j<Ht;j++)for(let i=0;i<L;i++){
   let sum=0;
   for(let h=0;h<2;h++)for(let g=0;g<2;g++){
    let x=(i+g*.5+.25)/L-.5-sx,y=(j+h*.5+.25)/Ht-.5-sy;
    let horizontal=lay===2||lay===4,along=horizontal?x:y,across=horizontal?y:x;
    let a=lay===3?.46:lay===0?.39:lay===2?-.13:.14;
    let t=along-across*a*.71,r=(across+a*along)*.94+curve*sin(along*8+fuzz);
    let radius=(.495-.128*sat(abs(t)*2)**3)*taper;
    let p=r/radius,d=p*p+t*t*(lay===3?2.26:2.86);
    let z=sqrt(max(.01,1-d));
    let ang=spin+r*(lay===3?45:31)+t*9-z*2;
    let strand=sin(ang)*.55+sin(ang*2+fuzz)*.23+sin(ang*3.41+spin)*.24+sin(r*169+24*t+fuzz)*.27;
    let light=.89*z-(horizontal?.43:.57)*p-(horizontal?1.04:.77)*t;
    let hole=exp(-((.5-abs(x))**2+(.5-abs(y))**2)*43);
    let lower=7*sin(21*along-17*across+fuzz)+6*sin(42*along-31*across);
    let fl=d<1?(-25+44*light+strand*26+9*z*z):(-14+lower-12*exp(-5*(d-1)));
    sum+=fl-21*hole+(rnd()-.5)*19
   }
   let idx=floor(i/n)+floor(j/n)*spanX;
   bundle[idx][(j%n)*n+i%n]=round(sum*.25+cast+(rnd()-.5)*31+(lay===0?3:0))
  }
  tiles.push(bundle)
 }
 return tiles
}
function dress(){
 let n=S,rand=rng(17971);
 stitches=[[1,1,0],[1,2,1],[2,1,2],[2,2,3],[2,2,4]].map(g=>filamentBook(n,...g));
 variants=Uint8Array.from({length:256},()=>floor(rand()*lots));
 widths=new Uint8Array(256);
 function lay(form,colors){for(let k of colors)widths[k]=form}
 lay(1,[ash,grey,cream,ivory,slate,shade,oak,wood,bark,barkDark,barkLight,leaf,jet,farRed,brick,ox,coffee,...azure,...crimson,...purple,...malachite]);
 lay(2,[iron,plate,steel,metal,milk,mail,mirror,bladeShade,bladeLight,flax,farGreen,reed,olive,grass,moss,pine,earth,sand,path,farRose,farLight,rust,grape,farPurple,cld,mist,night,emerald]);
 lay(3,[sky]);lay(4,[sky2]);
 output=screenCtx.createImageData(W*n,H*n);pixels=new Uint32Array(output.data.buffer);
 old=new Uint16Array(cloth.length).fill(65535);
 dirty=new Uint8Array(cloth.length);
 selvedge=Int8Array.from(cloth,()=>floor(rand()*10)-5);
 // Loose fibres cross the seam at the edge of a knot. Their lengths
 // are determined by the adjacent coloured strands, never screen space.
 fringe=new Uint8Array(1024);
 for(let i=0;i<1024;i++)fringe[i]=round(18+rand()**2*105);

 tables=dye.map((c,k)=>{
  let t=new Uint32Array(256),r=c>>16,g=(c>>8)&255,b=c&255;
  let m=.48+min(1,(r+g+b)/395)*.65;
  for(let j=-128;j<128;j++){
   let l=j*m*(k===sky?.935:1),rr=min(255,max(0,r+l)),gg=min(255,max(0,g+l)),bb=min(255,max(0,b+l));
   t[j+128]=0xff000000|((bb|0)<<16)|((gg|0)<<8)|(rr|0)
  }return t
 })
}
function sew(){
 let n=S,stride=W*n,left=W,right=-1,top=H,bottom=-1;
 // Mark adjacent crossings as well. Splitting a stitch changes its neighbour.
 dirty.fill(0);
 for(let i=0;i<cloth.length;i++){
  if(cloth[i]===old[i])continue;
  old[i]=cloth[i];dirty[i-1]=dirty[i]=dirty[i+1]=1
 }
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  if(!dirty[i]&&!dirty[i-W]&&!dirty[i+W])continue;
  if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;bottom=y;
  let packed=cloth[i],k=packed&255,lay=widths[k];
  let u=x-((packed>>8)&15),v=y-(packed>>12);
  let dx=u&1,dy=v&1,gx=dx?-1:1,gy=dy?-W:W;
  if(lay>2){
   let across=cloth[i+gx]===packed,down=cloth[i+gy]===packed;
   if(!across||!down||cloth[i+gx+gy]!==packed)lay=down?1:across?2:0
  }
  if(lay===1){dy=(v+u)&1;if(cloth[i+(dy?-W:W)]!==packed)lay=0}
  if(lay===2){dx=(u+v)&1;if(cloth[i+(dx?-1:1)]!==packed)lay=0}
  let sub=lay>2?dx+dy*2:lay===1?dy:lay===2?dx:0;
  let xx=u-(lay>=2?dx:0),yy=v-(lay===1||lay>2?dy:0);
  let hsh=Math.imul((xx&15)+((yy&15)<<5)+(k<<11),0x165667b1);
  let id=(hsh^(hsh>>>14))&255;
  let yarn=stitches[lay][variants[id]][sub],tab=tables[k];
  let bias=128+selvedge[packed>255?(xx&15)+((yy&15)<<4):i];
  // A buried turn is in shadow. At the opposite edge the raised loop
  // catches light, so details are built into the fabric even in silhouette.
  let l=cloth[i-1]!==packed,r=cloth[i+1]!==packed,t=cloth[i-W]!==packed,b=cloth[i+W]!==packed;
  let relief=packed>255?13:8;
  let f1=cloth[i-1]&255,f2=cloth[i+1]&255,f3=cloth[i-W]&255,f4=cloth[i+W]&255;
  let loose=l||r||t||b;
  let at=y*n*stride+x*n,q=0;
  for(let j=0;j<n;j++,at+=stride){
   let shade=bias+(j===0&&t?relief:j===n-1&&b?-relief:0);
   for(let h=0;h<n;h++,q++){
    let z=shade+yarn[q]+(h===0&&l?relief:h===n-1&&r?-relief:0);
    let pix=tab[z];
    if(loose){
     let other=0;
     if(l&&h===0)other=f1;
     else if(r&&h===n-1)other=f2;
     else if(t&&j===0)other=f3;
     else if(b&&j===n-1)other=f4;
     if(other&&other!==k){
      let w=fringe[((id<<3)+q)&1023];
      if(y<48||y>B+20)w>>=2;
      let background=tables[other][z-5];
      pix=0xff000000|((((pix&16711935)*(256-w)+(background&16711935)*w)>>>8)&16711935)|((((pix&65280)*(256-w)+(background&65280)*w)>>>8)&65280)
     }
    }
    pixels[at+h]=pix
   }
  }
 }
 if(right>=left)screenCtx.putImageData(output,0,0,left*n,top*n,(right-left+1)*n,(bottom-top+1)*n)
}
