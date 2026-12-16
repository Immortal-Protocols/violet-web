 function line(p,w=1,c=B,alpha=1,fuzz=.55) {
   g.fillStyle=c;
   const path=new Float64Array(p);
   state=nativeBrush(g.id,path.buffer,path.length,g._packMat(),g._fillColor,w,
                     Math.min(255,Math.max(0,Math.round(255*alpha*g.globalAlpha))),fuzz,state);
 }
